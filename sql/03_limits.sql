-- Dipped: limits, so fake plays can't fill a free database. Run once, after 01_setup.sql. Safe to run again.
-- Real use is far below these. A long session is about 100 events, and 50,000 events is roughly 2,000 players in a day.
create index if not exists events_created on public.events (created_at);

-- Runs as the table's owner, because players can't read the table to count it.
create or replace function public.limit_events() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.events where anon_id = new.anon_id and local_day = new.local_day offset 500) then
    raise exception 'limit: one browser, one day' using errcode = '54000';
  end if;
  if exists (select 1 from public.events where created_at >= date_trunc('day', now()) offset 50000) then
    raise exception 'limit: everyone, one day' using errcode = '54000';
  end if;
  if pg_catalog.pg_total_relation_size('public.events'::regclass) > 800 * 1024 * 1024 then
    raise exception 'limit: storage' using errcode = '54000'; -- the free plan stops at 1 GB
  end if;
  return new;
end $$;
revoke all on function public.limit_events() from public;

drop trigger if exists limit_events on public.events;
create trigger limit_events before insert on public.events for each row execute function public.limit_events();
