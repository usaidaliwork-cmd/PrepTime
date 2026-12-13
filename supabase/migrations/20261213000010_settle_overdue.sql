-- Phase 8: "check on the next request" for overdue tests.
-- The history, dashboard, progress and test-list pages call this first, so a
-- test whose time ran out while the tab was closed shows as finished and
-- graded. (The scheduled job planned for Phase 9 does the same for everyone.)
-- Only ever touches the caller's own attempts.
create function public.expire_my_overdue_attempts()
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  return public._expire_overdue(auth.uid());
end;
$$;

revoke all on function public.expire_my_overdue_attempts() from public, anon;
grant execute on function public.expire_my_overdue_attempts() to authenticated;
