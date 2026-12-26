alter table public.profiles
  add column if not exists tailor_month text,
  add column if not exists monthly_tailors_used integer not null default 0,
  add column if not exists total_tailors_used integer not null default 0;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.consume_monthly_tailor(
  p_user uuid,
  p_month text,
  p_limit integer
) returns integer
language plpgsql security definer set search_path = public as $$
declare
  remaining integer;
  user_plan text;
begin
  select plan into user_plan from profiles where id = p_user for update;
  if not found then return null; end if;

  if user_plan = 'pro' then
    update profiles set total_tailors_used = total_tailors_used + 1 where id = p_user;
    return p_limit;
  end if;

  update profiles
     set tailor_month = p_month,
         monthly_tailors_used = case
           when tailor_month = p_month then monthly_tailors_used + 1
           else 1
         end,
         total_tailors_used = total_tailors_used + 1
   where id = p_user
     and plan <> 'pro'
     and (case when tailor_month = p_month then monthly_tailors_used else 0 end) < p_limit
  returning greatest(p_limit - monthly_tailors_used, 0) into remaining;

  return remaining;
end $$;

create or replace function public.refund_monthly_tailor(p_user uuid, p_month text)
returns void
language sql security definer set search_path = public as $$
  update profiles
     set monthly_tailors_used = case
           when plan <> 'pro' and tailor_month = p_month then greatest(monthly_tailors_used - 1, 0)
           else monthly_tailors_used
         end,
         total_tailors_used = greatest(total_tailors_used - 1, 0)
   where id = p_user
     and total_tailors_used > 0;
$$;

revoke all on function public.consume_monthly_tailor(uuid, text, integer),
  public.refund_monthly_tailor(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_monthly_tailor(uuid, text, integer),
  public.refund_monthly_tailor(uuid, text) to service_role;

create table if not exists public.tracked_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  job_key text not null,
  role text not null,
  company text not null default '',
  job_url text,
  location text not null default '',
  job_description text not null,
  match_score integer not null check (match_score between 0 and 100),
  missing_skills jsonb not null default '[]'::jsonb,
  resume_project_id uuid references public.projects (id) on delete set null,
  resume_version text not null default '',
  status text not null default 'saved' check (status in ('saved', 'applied', 'interviewing', 'offer', 'rejected')),
  applied_on date,
  next_step text not null default 'Tailor & apply',
  interview_round text check (interview_round is null or interview_round in ('HR', 'Technical', 'Final')),
  interview_date date,
  rejection_reason text check (rejection_reason is null or rejection_reason in ('No reply', 'Skills gap', 'Experience', 'Unknown')),
  follow_up_sent integer not null default 0 check (follow_up_sent >= 0),
  last_follow_up_at date,
  next_follow_up_date date,
  contact_name text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_key)
);

create index if not exists tracked_jobs_user_updated_idx
  on public.tracked_jobs (user_id, updated_at desc);

alter table public.tracked_jobs enable row level security;

drop policy if exists "own tracked jobs select" on public.tracked_jobs;
create policy "own tracked jobs select" on public.tracked_jobs
  for select using (auth.uid() = user_id);

drop policy if exists "own tracked jobs update" on public.tracked_jobs;
create policy "own tracked jobs update" on public.tracked_jobs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists tracked_jobs_set_updated_at on public.tracked_jobs;
create trigger tracked_jobs_set_updated_at
before update on public.tracked_jobs
for each row execute function public.set_updated_at();

revoke insert on public.tracked_jobs from authenticated;
grant select, update on public.tracked_jobs to authenticated;
grant all on public.tracked_jobs to service_role;

create or replace function public.save_tracked_job(
  p_user uuid,
  p_job_key text,
  p_role text,
  p_company text,
  p_job_url text,
  p_location text,
  p_job_description text,
  p_match_score integer,
  p_missing_skills jsonb,
  p_resume_project_id uuid,
  p_resume_version text,
  p_status text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  user_plan text;
  saved_id uuid;
begin
  if auth.uid() is distinct from p_user and auth.role() <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if char_length(p_job_key) > 2000
     or char_length(p_role) > 160
     or char_length(p_company) > 160
     or char_length(coalesce(p_location, '')) > 160
     or char_length(p_job_description) < 20
     or char_length(p_job_description) > 12000
     or char_length(coalesce(p_resume_version, '')) > 100
     or jsonb_typeof(p_missing_skills) <> 'array'
     or jsonb_array_length(p_missing_skills) > 20 then
    raise exception 'invalid tracker job' using errcode = '22023';
  end if;
  if p_resume_project_id is not null and not exists (
    select 1 from projects
     where id = p_resume_project_id and user_id = p_user and view = 'resume' and deleted_at is null
  ) then
    raise exception 'invalid resume project' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_user::text));

  select plan into user_plan from profiles where id = p_user for update;
  if not found then user_plan := 'free'; end if;

  if coalesce(user_plan, 'free') <> 'pro'
     and not exists (select 1 from tracked_jobs where user_id = p_user and job_key = p_job_key)
     and (select count(*) from tracked_jobs where user_id = p_user) >= 5 then
    return null;
  end if;

  insert into tracked_jobs (
    user_id, job_key, role, company, job_url, location, job_description,
    match_score, missing_skills, resume_project_id, resume_version, status,
    applied_on, next_step, next_follow_up_date
  ) values (
    p_user, p_job_key, p_role, p_company, p_job_url, p_location, p_job_description,
    p_match_score, p_missing_skills, p_resume_project_id, p_resume_version,
    coalesce(p_status, 'saved'),
    case when p_status = 'applied' then (now() at time zone 'utc')::date else null end,
    case when p_status = 'applied' then 'Follow up in 7 days' else 'Tailor & apply' end,
    case when p_status = 'applied' then (now() at time zone 'utc')::date + 7 else null end
  )
  on conflict (user_id, job_key) do update set
    role = excluded.role,
    company = excluded.company,
    job_url = excluded.job_url,
    location = excluded.location,
    job_description = excluded.job_description,
    match_score = excluded.match_score,
    missing_skills = excluded.missing_skills,
    resume_project_id = excluded.resume_project_id,
    resume_version = excluded.resume_version,
    status = coalesce(p_status, tracked_jobs.status),
    applied_on = case when p_status = 'applied' then coalesce(tracked_jobs.applied_on, excluded.applied_on) else tracked_jobs.applied_on end,
    next_step = case when p_status = 'applied' then 'Follow up in 7 days' else tracked_jobs.next_step end,
    next_follow_up_date = case when p_status = 'applied' then coalesce(tracked_jobs.next_follow_up_date, excluded.next_follow_up_date) else tracked_jobs.next_follow_up_date end
  returning id into saved_id;

  return saved_id;
end $$;

revoke all on function public.save_tracked_job(uuid, text, text, text, text, text, text, integer, jsonb, uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.save_tracked_job(uuid, text, text, text, text, text, text, integer, jsonb, uuid, text, text)
  to authenticated, service_role;

create table if not exists public.tailor_feedback (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rating text not null check (rating in ('up', 'down')),
  note text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.tailor_feedback enable row level security;

drop policy if exists "own tailor feedback select" on public.tailor_feedback;
create policy "own tailor feedback select" on public.tailor_feedback
  for select using (auth.uid() = user_id);

drop policy if exists "own tailor feedback insert" on public.tailor_feedback;
create policy "own tailor feedback insert" on public.tailor_feedback
  for insert with check (auth.uid() = user_id);

drop policy if exists "own tailor feedback update" on public.tailor_feedback;
create policy "own tailor feedback update" on public.tailor_feedback
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists tailor_feedback_set_updated_at on public.tailor_feedback;
create trigger tailor_feedback_set_updated_at
before update on public.tailor_feedback
for each row execute function public.set_updated_at();

grant select, insert, update on public.tailor_feedback to authenticated;
grant all on public.tailor_feedback to service_role;
