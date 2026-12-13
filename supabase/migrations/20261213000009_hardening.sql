-- Phase 8 security review: two small tightenings.

-- 1. Profile photos are not built yet, so students may only change their name.
--    (Grant update on avatar_path again when photo upload is added.)
revoke update (avatar_path) on public.profiles from authenticated;

-- 2. Admins stopped writing the audit log directly in Phase 7 (the insert
--    permission was revoked; the audited admin_* functions write it).
--    Remove the policy that used to allow it, so the rules say what happens.
drop policy if exists "audit: admin appends own" on public.admin_audit_log;
