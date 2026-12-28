alter table public.profiles
  add column if not exists resume_pdf_first_export_at timestamptz,
  add column if not exists resume_pdf_feedback jsonb not null default '{}'::jsonb;

create or replace function public.claim_resume_pdf_first_export(p_user uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  claimed boolean := false;
begin
  if auth.uid() is distinct from p_user and auth.role() <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.profiles
     set resume_pdf_first_export_at = now()
   where id = p_user and resume_pdf_first_export_at is null
   returning true into claimed;

  return coalesce(claimed, false);
end $$;

create or replace function public.save_resume_pdf_feedback(
  p_user uuid,
  p_rating text,
  p_note text,
  p_theme text,
  p_browser text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from p_user and auth.role() <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_rating not in ('up', 'down')
     or char_length(coalesce(p_note, '')) > 500
     or char_length(coalesce(p_theme, '')) > 120
     or char_length(coalesce(p_browser, '')) > 500 then
    raise exception 'invalid resume PDF feedback' using errcode = '22023';
  end if;

  update public.profiles
     set resume_pdf_feedback = jsonb_build_object(
       'rating', p_rating,
       'note', coalesce(p_note, ''),
       'theme', coalesce(p_theme, ''),
       'browser', coalesce(p_browser, ''),
       'submitted_at', now()
     )
   where id = p_user;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
end $$;

revoke all on function public.claim_resume_pdf_first_export(uuid),
  public.save_resume_pdf_feedback(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.claim_resume_pdf_first_export(uuid),
  public.save_resume_pdf_feedback(uuid, text, text, text, text)
  to authenticated, service_role;
