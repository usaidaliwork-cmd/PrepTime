-- Phase 9: every minute, close and grade every test whose time (plus grace)
-- is over, for all students. (Pages also do this for the student viewing
-- them; this catches everyone else, so admin stats and percentiles are right.)
-- Uses the partial index attempts_overdue, so it is cheap when nothing is due.
--
-- pg_cron exists on Supabase but not in the local test database, so the job
-- is only created where the extension is available.
do $outer$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.unschedule(jobid) from cron.job where jobname = 'expire-overdue-attempts';
    perform cron.schedule('expire-overdue-attempts', '* * * * *', 'select public.expire_overdue_attempts()');
  end if;
end
$outer$;
