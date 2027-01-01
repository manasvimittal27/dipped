-- Run this first. It makes the two roles that 01_setup.sql expects. Supabase has them already; other Postgres hosts don't.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
grant anon to current_user;              -- lets the server function step down to the player role
grant usage on schema public to anon;
