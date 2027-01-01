-- Dipped: event storage. Run once, after 00_roles.sql, in your database's SQL editor.
-- Players can add events and nothing else. They can never read the table.

create table public.events (
  id           uuid primary key,                      -- made in the browser, so a retry can't count twice
  anon_id      uuid not null,
  session_id   uuid not null,
  name         text not null check (name in ('visit','check','call','finish','share','remind','discuss','rate','feedback','how_to','archive_open','level','followup','challenge_sent','challenge_opened','challenge_finished','report_viewed','report_shared')),
  case_no      int  check (case_no between 1 and 5000),
  variant      text not null check (variant in ('plain','guide')),
  source       text not null check (length(source) <= 32),
  first_source text not null check (length(first_source) <= 32),
  local_day    date not null,                         -- the player's own date, which decides their daily case
  props        jsonb not null default '{}' check (jsonb_typeof(props) = 'object' and pg_column_size(props) < 2000),
  created_at   timestamptz not null default now()
);
create index events_name_case on public.events (name, case_no);
create index events_anon_day  on public.events (anon_id, local_day);

alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
-- created_at is left out on purpose: the server sets it, so it can't be faked.
grant insert (id, anon_id, session_id, name, case_no, variant, source, first_source, local_day, props) on public.events to anon;

create policy "players can add events" on public.events for insert to anon
  with check (local_day between current_date - 1 and current_date + 1);

-- The one thing players can read: how everyone did on a case, once at least 20 people have finished it.
create function public.case_stats(p_case int, p_level int)
returns table (players bigint, solved_pct int, avg_used numeric)
language sql stable security definer set search_path = '' as $$
  with firsts as (
    select distinct on (anon_id) (props->>'solved')::boolean as solved, (props->>'used')::int as used
    from public.events
    where name = 'finish' and case_no = p_case and props->>'level' = p_level::text and props->>'solved' in ('true','false') and props->>'used' ~ '^\d{1,2}$'
    order by anon_id, created_at
  )
  select count(*), round(100.0 * avg(solved::int))::int, round(avg(used), 1) from firsts having count(*) >= 20
$$;
revoke all on function public.case_stats(int, int) from public;
grant execute on function public.case_stats(int, int) to anon;
