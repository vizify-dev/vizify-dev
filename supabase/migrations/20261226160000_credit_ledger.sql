-- Unified credit wallet for Tailor sessions and Ask Tru message bundles.
create table if not exists public.tailor_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  idempotency_key text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'refunded')),
  message_allowance integer not null default 10 check (message_allowance >= 0),
  messages_used integer not null default 0 check (messages_used >= 0),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists tailor_sessions_user_created_idx
  on public.tailor_sessions (user_id, created_at desc);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid references public.tailor_sessions (id) on delete set null,
  amount integer not null check (amount <> 0),
  reason text not null,
  idempotency_key text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists credit_ledger_user_created_idx
  on public.credit_ledger (user_id, created_at desc);

create table if not exists public.tailor_chat_requests (
  user_id uuid not null references public.profiles (id) on delete cascade,
  idempotency_key text not null,
  session_id uuid not null references public.tailor_sessions (id) on delete cascade,
  state text not null check (state in ('reserved', 'complete', 'refunded')),
  extra_credit_reserved boolean not null default false,
  new_session boolean not null default false,
  response jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, idempotency_key)
);

alter table public.profiles
  add column if not exists credit_balance integer not null default 3;

alter table public.profiles
  drop constraint if exists profiles_credit_balance_nonnegative;
alter table public.profiles
  add constraint profiles_credit_balance_nonnegative check (credit_balance >= 0);

-- Preserve the old one-time AI balance while moving it into the unified wallet.
update public.profiles p
   set credit_balance = greatest(coalesce(p.ai_credits, 3), 0)
 where not exists (
   select 1 from public.credit_ledger l
    where l.user_id = p.id and l.idempotency_key = 'legacy-initial-grant'
 );

insert into public.credit_ledger (user_id, amount, reason, idempotency_key, metadata)
select p.id, p.credit_balance, 'initial_grant', 'legacy-initial-grant', '{"source":"legacy_ai_credits"}'::jsonb
  from public.profiles p
 where p.credit_balance > 0
   and not exists (
     select 1 from public.credit_ledger l
      where l.user_id = p.id and l.idempotency_key = 'legacy-initial-grant'
   )
on conflict (user_id, idempotency_key) do nothing;

create or replace function public.seed_credit_ledger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.credit_balance > 0 then
    insert into public.credit_ledger (user_id, amount, reason, idempotency_key, metadata)
    values (new.id, new.credit_balance, 'initial_grant', 'signup-initial-grant', '{"source":"new_account"}'::jsonb)
    on conflict (user_id, idempotency_key) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_seed_credit_ledger on public.profiles;
create trigger profiles_seed_credit_ledger
after insert on public.profiles
for each row execute function public.seed_credit_ledger();

create or replace function public.reserve_tailor_credit_session(
  p_user uuid,
  p_idempotency_key text,
  p_uses_own_key boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_session public.tailor_sessions%rowtype;
  new_session public.tailor_sessions%rowtype;
  balance integer;
begin
  if p_idempotency_key is null or char_length(p_idempotency_key) < 8 or char_length(p_idempotency_key) > 160 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;

  select credit_balance into balance
    from public.profiles where id = p_user for update;
  if not found then
    return jsonb_build_object('allowed', false, 'code', 'NO_ACCOUNT', 'balance', 0);
  end if;

  select * into existing_session
    from public.tailor_sessions
   where user_id = p_user and idempotency_key = p_idempotency_key
   for update;
  if found then
    return jsonb_build_object(
      'allowed', existing_session.status <> 'refunded',
      'sessionId', existing_session.id,
      'balance', balance,
      'messagesRemaining', greatest(existing_session.message_allowance - existing_session.messages_used, 0),
      'created', false,
      'code', case when existing_session.status = 'refunded' then 'REQUEST_REFUNDED' else null end
    );
  end if;

  if not p_uses_own_key and balance < 1 then
    return jsonb_build_object('allowed', false, 'code', 'NO_CREDITS', 'balance', balance);
  end if;

  insert into public.tailor_sessions (user_id, idempotency_key, status)
  values (p_user, p_idempotency_key, 'pending')
  returning * into new_session;

  if not p_uses_own_key then
    update public.profiles
       set credit_balance = credit_balance - 1
     where id = p_user
     returning credit_balance into balance;
    insert into public.credit_ledger (user_id, session_id, amount, reason, idempotency_key)
    values (p_user, new_session.id, -1, 'tailor_session_reserve', 'session-reserve:' || p_idempotency_key);
  end if;

  return jsonb_build_object(
    'allowed', true,
    'sessionId', new_session.id,
    'balance', balance,
    'messagesRemaining', 10,
    'created', true
  );
end;
$$;

create or replace function public.finish_tailor_credit_session(
  p_user uuid,
  p_session uuid,
  p_succeeded boolean
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.tailor_sessions%rowtype;
  balance integer;
begin
  perform 1 from public.profiles where id = p_user for update;
  select * into s
    from public.tailor_sessions
   where id = p_session and user_id = p_user
   for update;
  if not found then
    select credit_balance into balance from public.profiles where id = p_user;
    return coalesce(balance, 0);
  end if;

  if p_succeeded and s.status = 'pending' then
    update public.tailor_sessions set status = 'active' where id = s.id;
    update public.profiles
       set total_tailors_used = total_tailors_used + 1
     where id = p_user;
  elsif not p_succeeded and s.status = 'pending' then
    update public.tailor_sessions set status = 'refunded' where id = s.id;
    if not exists (
      select 1 from public.credit_ledger
       where user_id = p_user and idempotency_key = 'session-refund:' || s.id::text
    ) and exists (
      select 1 from public.credit_ledger
       where user_id = p_user and session_id = s.id and reason = 'tailor_session_reserve'
    ) then
      update public.profiles set credit_balance = credit_balance + 1 where id = p_user;
      insert into public.credit_ledger (user_id, session_id, amount, reason, idempotency_key)
      values (p_user, s.id, 1, 'tailor_session_refund', 'session-refund:' || s.id::text)
      on conflict (user_id, idempotency_key) do nothing;
    end if;
  end if;

  select credit_balance into balance from public.profiles where id = p_user;
  return coalesce(balance, 0);
end;
$$;

create or replace function public.reserve_tailor_chat_message(
  p_user uuid,
  p_session uuid,
  p_idempotency_key text,
  p_confirm_extra_credit boolean default false,
  p_uses_own_key boolean default false,
  p_new_session boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.tailor_sessions%rowtype;
  existing_request public.tailor_chat_requests%rowtype;
  balance integer;
  extra_reserved boolean := false;
begin
  if p_idempotency_key is null or char_length(p_idempotency_key) < 8 or char_length(p_idempotency_key) > 160 then
    raise exception 'invalid idempotency key' using errcode = '22023';
  end if;

  select credit_balance into balance from public.profiles where id = p_user for update;
  if not found then
    return jsonb_build_object('allowed', false, 'code', 'NO_ACCOUNT', 'balance', 0);
  end if;

  select * into existing_request
    from public.tailor_chat_requests
   where user_id = p_user and idempotency_key = p_idempotency_key
   for update;
  if found then
    if existing_request.state = 'complete' then
      return jsonb_build_object('allowed', true, 'replay', true, 'response', existing_request.response, 'sessionId', existing_request.session_id, 'balance', balance);
    end if;
    return jsonb_build_object('allowed', false, 'code', case when existing_request.state = 'refunded' then 'REQUEST_REFUNDED' else 'REQUEST_IN_PROGRESS' end, 'balance', balance);
  end if;

  select * into s
    from public.tailor_sessions
   where id = p_session and user_id = p_user
   for update;
  if not found or s.status = 'refunded' or (s.status = 'pending' and not p_new_session) then
    return jsonb_build_object('allowed', false, 'code', 'SESSION_UNAVAILABLE', 'balance', balance);
  end if;

  if s.messages_used >= s.message_allowance then
    if not p_uses_own_key and not p_confirm_extra_credit then
      if balance < 1 then
        return jsonb_build_object('allowed', false, 'code', 'NO_CREDITS', 'balance', balance, 'messagesRemaining', 0);
      end if;
      return jsonb_build_object('allowed', false, 'code', 'NEED_MESSAGE_CREDIT', 'balance', balance, 'messagesRemaining', 0);
    end if;
    if not p_uses_own_key then
      update public.profiles
         set credit_balance = credit_balance - 1
       where id = p_user and credit_balance > 0
       returning credit_balance into balance;
      if not found then
        return jsonb_build_object('allowed', false, 'code', 'NO_CREDITS', 'balance', 0, 'messagesRemaining', 0);
      end if;
      insert into public.credit_ledger (user_id, session_id, amount, reason, idempotency_key)
      values (p_user, s.id, -1, 'chat_message_bundle', 'chat-bundle:' || p_idempotency_key);
      extra_reserved := true;
    end if;
    update public.tailor_sessions
       set message_allowance = message_allowance + 10
     where id = s.id;
    s.message_allowance := s.message_allowance + 10;
  end if;

  update public.tailor_sessions
     set messages_used = messages_used + 1
   where id = s.id;
  insert into public.tailor_chat_requests (
    user_id, idempotency_key, session_id, state, extra_credit_reserved, new_session
  ) values (
    p_user, p_idempotency_key, s.id, 'reserved', extra_reserved, p_new_session
  );

  select credit_balance into balance from public.profiles where id = p_user;
  return jsonb_build_object(
    'allowed', true,
    'sessionId', s.id,
    'balance', balance,
    'messagesRemaining', greatest(s.message_allowance - s.messages_used - 1, 0),
    'extraCreditReserved', extra_reserved,
    'created', p_new_session
  );
end;
$$;

create or replace function public.complete_tailor_chat_message(
  p_user uuid,
  p_idempotency_key text,
  p_response jsonb
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.tailor_chat_requests%rowtype;
begin
  perform 1 from public.profiles where id = p_user for update;
  select * into r
    from public.tailor_chat_requests
   where user_id = p_user and idempotency_key = p_idempotency_key
   for update;
  if not found or r.state <> 'reserved' then return; end if;
  update public.tailor_chat_requests
     set state = 'complete', response = p_response
   where user_id = p_user and idempotency_key = p_idempotency_key;
  if r.new_session then
    perform public.finish_tailor_credit_session(p_user, r.session_id, true);
  end if;
end;
$$;

create or replace function public.refund_tailor_chat_message(
  p_user uuid,
  p_idempotency_key text
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.tailor_chat_requests%rowtype;
  balance integer;
begin
  perform 1 from public.profiles where id = p_user for update;
  select * into r
    from public.tailor_chat_requests
   where user_id = p_user and idempotency_key = p_idempotency_key
   for update;
  if not found or r.state <> 'reserved' then
    select credit_balance into balance from public.profiles where id = p_user;
    return coalesce(balance, 0);
  end if;

  update public.tailor_sessions
     set messages_used = greatest(messages_used - 1, 0),
         message_allowance = case when r.extra_credit_reserved then greatest(message_allowance - 10, messages_used - 1) else message_allowance end
   where id = r.session_id and user_id = p_user;

  if r.extra_credit_reserved then
    if not exists (
      select 1 from public.credit_ledger
       where user_id = p_user and idempotency_key = 'chat-bundle-refund:' || p_idempotency_key
    ) then
      update public.profiles set credit_balance = credit_balance + 1 where id = p_user;
      insert into public.credit_ledger (user_id, session_id, amount, reason, idempotency_key)
      values (p_user, r.session_id, 1, 'chat_message_bundle_refund', 'chat-bundle-refund:' || p_idempotency_key)
      on conflict (user_id, idempotency_key) do nothing;
    end if;
  end if;

  update public.tailor_chat_requests set state = 'refunded' where user_id = p_user and idempotency_key = p_idempotency_key;
  if r.new_session then
    perform public.finish_tailor_credit_session(p_user, r.session_id, false);
  end if;
  select credit_balance into balance from public.profiles where id = p_user;
  return coalesce(balance, 0);
end;
$$;

alter table public.tailor_sessions enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.tailor_chat_requests enable row level security;
revoke all on public.tailor_sessions, public.credit_ledger, public.tailor_chat_requests from anon, authenticated;
grant all on public.tailor_sessions, public.credit_ledger, public.tailor_chat_requests to service_role;

revoke all on function public.seed_credit_ledger() from public, anon, authenticated;
revoke all on function public.reserve_tailor_credit_session(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.finish_tailor_credit_session(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.reserve_tailor_chat_message(uuid, uuid, text, boolean, boolean, boolean) from public, anon, authenticated;
revoke all on function public.complete_tailor_chat_message(uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.refund_tailor_chat_message(uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_tailor_credit_session(uuid, text, boolean) to service_role;
grant execute on function public.finish_tailor_credit_session(uuid, uuid, boolean) to service_role;
grant execute on function public.reserve_tailor_chat_message(uuid, uuid, text, boolean, boolean, boolean) to service_role;
grant execute on function public.complete_tailor_chat_message(uuid, text, jsonb) to service_role;
grant execute on function public.refund_tailor_chat_message(uuid, text) to service_role;
