create table if not exists public.tailor_job_analysis_cache (
  cache_key text primary key check (cache_key ~ '^[0-9a-f]{64}$'),
  analysis jsonb not null check (jsonb_typeof(analysis) = 'object'),
  created_at timestamptz not null default now()
);

comment on table public.tailor_job_analysis_cache is
  'Cached Gemini job analysis keyed by SHA-256; source job text is not stored.';

alter table public.tailor_job_analysis_cache enable row level security;
revoke all on table public.tailor_job_analysis_cache from public, anon, authenticated;
grant all on table public.tailor_job_analysis_cache to service_role;
