-- Phase 8: rate limits, shared by every server instance.
--
-- Fixed windows: a key (e.g. "login:ip:1.2.3.4") may be hit p_max times per
-- p_window_seconds. Emails are stored only as hashes.

create table public.rate_limits (
  key          text primary key check (char_length(key) <= 200),
  window_start timestamptz not null default now(),
  hits         int not null default 0
);
alter table public.rate_limits enable row level security;   -- no policies: nobody reads it through the API
revoke all on public.rate_limits from anon, authenticated;

-- Count one hit; true = allowed. Server only (service role): login, sign-up and
-- password reset are limited per visitor address and per email.
create function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_hits int;
begin
  if p_key is null or p_max < 1 or p_window_seconds < 1 then
    raise exception 'invalid_input';
  end if;
  insert into public.rate_limits as r (key, window_start, hits)
  values (left(p_key, 200), now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start <= now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start <= now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;

  -- now and then, forget old windows
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_max;
end;
$$;

-- For logged-in students. The limits are fixed here, not chosen by the caller,
-- and the key is always the caller's own account.
create function public.rate_limit_me(p_action text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_max  int;
  v_win  int;
begin
  if v_user is null then
    raise exception 'not_authenticated';
  end if;
  case p_action
    when 'save'   then v_max := 240; v_win := 60;     -- autosave sends at most ~100 a minute
    when 'submit' then v_max := 30;  v_win := 60;
    when 'start'  then v_max := 30;  v_win := 600;    -- new tests / practice
    when 'account' then v_max := 10; v_win := 900;    -- password change, account deletion
    else raise exception 'invalid_input';
  end case;
  return public.rate_limit_hit(p_action || ':user:' || v_user::text, v_max, v_win);
end;
$$;

revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;
revoke all on function public.rate_limit_me(text) from public, anon;
grant execute on function public.rate_limit_me(text) to authenticated;
