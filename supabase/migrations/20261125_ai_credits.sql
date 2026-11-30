-- AI credits live on profiles; only the server (service role) may change them.
alter table public.profiles add column if not exists ai_credits int not null default 3;

create or replace function public.consume_ai_credit(p_user uuid) returns int
language plpgsql security definer set search_path = public as $$
declare remaining int;
begin
  update profiles set ai_credits = ai_credits - 1
   where id = p_user and ai_credits > 0
   returning ai_credits into remaining;
  return remaining; -- NULL when the user had no credits
end $$;

create or replace function public.refund_ai_credit(p_user uuid) returns void
language sql security definer set search_path = public as $$
  update profiles set ai_credits = ai_credits + 1 where id = p_user;
$$;

revoke all on function public.consume_ai_credit(uuid), public.refund_ai_credit(uuid) from public, anon, authenticated;
grant execute on function public.consume_ai_credit(uuid), public.refund_ai_credit(uuid) to service_role;

-- If your RLS lets users update their own profile row, also block them from editing credits:
-- revoke update (ai_credits) on public.profiles from authenticated;  (needs column-level grants on the other columns)
