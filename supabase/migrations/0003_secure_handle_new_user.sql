-- handle_new_user only runs as the on_auth_user_created trigger.
-- Revoke direct EXECUTE so it cannot be called via /rest/v1/rpc. Triggers still fire.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
