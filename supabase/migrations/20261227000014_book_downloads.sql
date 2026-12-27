-- Counts clicks on "Download PDF" and "Open" on the Books page: one number per
-- book per day (Pakistan time). Nothing about the visitor is stored.

create table public.book_downloads (
  day    date not null,
  book   text not null check (book in ('practice-mcqs', 'worked-solutions')),
  clicks int  not null default 0 check (clicks >= 0),
  primary key (day, book)
);
alter table public.book_downloads enable row level security;
revoke all on public.book_downloads from anon, authenticated;
grant select on public.book_downloads to authenticated;
create policy "admins read book downloads" on public.book_downloads
  for select to authenticated using ((select public.is_admin()));

-- Add one. Server only. A site-wide cap (500 an hour) keeps a script from
-- running the numbers up without having to remember who clicked.
create function public.count_book_download(p_book text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.rate_limit_hit('book-download:all', 500, 3600) then
    return;
  end if;
  insert into public.book_downloads as b (day, book, clicks)
  values ((now() at time zone 'Asia/Karachi')::date, p_book, 1)
  on conflict (day, book) do update set clicks = b.clicks + 1;
end;
$$;
revoke all on function public.count_book_download(text) from public, anon, authenticated;
grant execute on function public.count_book_download(text) to service_role;

-- Totals for the admin overview. Runs as the caller, so the policy above
-- applies: anyone who is not an admin gets no rows.
create function public.book_download_totals()
returns table (book text, total bigint, last_7_days bigint, today bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select b.book,
         sum(b.clicks),
         coalesce(sum(b.clicks) filter (where b.day > t.d - 7), 0),
         coalesce(sum(b.clicks) filter (where b.day = t.d), 0)
  from public.book_downloads b, (select (now() at time zone 'Asia/Karachi')::date as d) t
  group by b.book;
$$;
revoke all on function public.book_download_totals() from public, anon;
grant execute on function public.book_download_totals() to authenticated;
