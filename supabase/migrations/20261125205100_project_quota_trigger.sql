-- Attach the free-plan quota check (function defined in the previous migration),
-- and make sure every existing user has a profile (the signup trigger only covers new users).

drop trigger if exists projects_quota on public.projects;
create trigger projects_quota
before insert on public.projects
for each row execute function public.enforce_project_quota();

insert into public.profiles (id, plan)
select id, 'free' from auth.users
on conflict (id) do nothing;
