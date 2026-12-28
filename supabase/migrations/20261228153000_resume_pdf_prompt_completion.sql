alter table public.profiles
  add column if not exists resume_pdf_prompt_dismissals integer not null default 0,
  add column if not exists resume_pdf_prompt_completed_at timestamptz;

-- Existing claims marked the prompt as shown immediately. Give those users one
-- additional opportunity unless they already submitted feedback.
update public.profiles
   set resume_pdf_prompt_completed_at = coalesce(resume_pdf_prompt_completed_at, now())
 where resume_pdf_feedback <> '{}'::jsonb;

update public.profiles
   set resume_pdf_prompt_dismissals = greatest(resume_pdf_prompt_dismissals, 1)
 where resume_pdf_first_export_at is not null
   and resume_pdf_prompt_completed_at is null;

create or replace function public.claim_resume_pdf_first_export(p_user uuid)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  should_show boolean := false;
begin
  if auth.uid() is distinct from p_user and auth.role() <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.profiles
     set resume_pdf_first_export_at = coalesce(resume_pdf_first_export_at, now())
   where id = p_user
     and resume_pdf_prompt_completed_at is null
     and resume_pdf_prompt_dismissals < 2
   returning true into should_show;

  return coalesce(should_show, false);
end $$;

create or replace function public.resolve_resume_pdf_first_export_prompt(
  p_user uuid,
  p_action text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is distinct from p_user and auth.role() <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_action not in ('complete', 'dismiss') then
    raise exception 'invalid resume PDF prompt action' using errcode = '22023';
  end if;

  if p_action = 'complete' then
    update public.profiles
       set resume_pdf_prompt_completed_at = coalesce(resume_pdf_prompt_completed_at, now())
     where id = p_user;
  else
    update public.profiles
       set resume_pdf_prompt_dismissals = case
         when resume_pdf_prompt_completed_at is null
           then least(resume_pdf_prompt_dismissals + 1, 2)
         else resume_pdf_prompt_dismissals
       end
     where id = p_user;
  end if;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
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
         ),
         resume_pdf_prompt_completed_at = coalesce(resume_pdf_prompt_completed_at, now())
   where id = p_user;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
end $$;

revoke all on function public.claim_resume_pdf_first_export(uuid),
  public.resolve_resume_pdf_first_export_prompt(uuid, text),
  public.save_resume_pdf_feedback(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.claim_resume_pdf_first_export(uuid),
  public.resolve_resume_pdf_first_export_prompt(uuid, text),
  public.save_resume_pdf_feedback(uuid, text, text, text, text)
  to authenticated, service_role;
