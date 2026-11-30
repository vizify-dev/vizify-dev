-- AI endpoints use the service role after validating project ownership in the server handler.
grant select, insert on table public.projects to service_role;
