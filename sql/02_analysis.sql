-- Dipped: the analysis layer. Views live in their own schema, which the public API does not expose.
create schema if not exists analytics;
revoke all on schema analytics from anon, authenticated;

-- One row per player, from their first event.
create or replace view analytics.players as
select distinct on (anon_id)
  anon_id, first_source, variant, local_day as first_day, created_at as first_seen,
  coalesce((props->>'phone')::boolean, false) as phone
from public.events where name = 'visit'
order by anon_id, created_at;

-- One row per player and case: how far they got. Built from first finishes only.
create or replace view analytics.plays as
select anon_id, case_no,
  min(created_at) filter (where name = 'check')                            as started_at,
  count(*) filter (where name = 'check')                                   as checks,
  bool_or(name = 'call')                                                   as made_call,
  bool_or(name = 'finish')                                                 as finished,
  bool_or(name = 'finish' and (props->>'solved')::boolean)                 as solved,
  min((props->>'used')::int)    filter (where name = 'finish')             as used,
  min((props->>'par')::int)     filter (where name = 'finish')             as par,
  min((props->>'seconds')::int) filter (where name = 'finish')             as seconds,
  bool_or(name = 'share')                                                  as shared
from public.events where case_no is not null
group by anon_id, case_no;

-- Q1. Where do new players drop off on their first day?
-- "A case" means any case. New players start with the easier starters, so for a first session step by step, use starter_funnel.
create or replace view analytics.first_day_funnel as
with f as (
  select p.anon_id,
    bool_or(e.name = 'check') as checked, bool_or(e.name = 'call') as called,
    bool_or(e.name = 'finish') as finished, bool_or(e.name = 'share') as shared
  from analytics.players p join public.events e on e.anon_id = p.anon_id and e.local_day = p.first_day
  group by p.anon_id
), s as (
  select 1 as step, 'Visited' as stage, count(*) as players from f
  union all select 2, 'Opened a check',   count(*) filter (where checked)  from f
  union all select 3, 'Made a call',      count(*) filter (where called)   from f
  union all select 4, 'Finished a case',  count(*) filter (where finished) from f
  union all select 5, 'Shared a result',  count(*) filter (where shared)   from f
)
select step, stage, players,
  round(100.0 * players / nullif(first_value(players) over (order by step), 0), 1) as pct_of_visitors,
  round(100.0 * players / nullif(lag(players) over (order by step), 0), 1)         as pct_of_previous
from s;

-- Q2. Do they come back? Only counts players whose day N is already over, so new players don't drag it down.
create or replace view analytics.retention as
with base as (
  select p.anon_id, p.first_source, p.first_day,
    exists (select 1 from public.events e where e.anon_id = p.anon_id and e.name = 'finish' and e.local_day = p.first_day) as finished_day0
  from analytics.players p
), days(n) as (values (1),(3),(7),(14))
select d.n as day, b.finished_day0, count(*) as eligible,
  count(*) filter (where exists (select 1 from public.events e where e.anon_id = b.anon_id and e.local_day = b.first_day + d.n)) as came_back,
  round(100.0 * avg((exists (select 1 from public.events e where e.anon_id = b.anon_id and e.local_day = b.first_day + d.n))::int), 1) as pct
from days d join base b on b.first_day + d.n < current_date
group by d.n, b.finished_day0;

-- Q3. Which subreddit sends players who stay, not just players who click?
create or replace view analytics.source_quality as
select p.first_source, count(*) as visitors,
  round(100.0 * avg((exists (select 1 from public.events e where e.anon_id = p.anon_id and e.name = 'finish'))::int), 1) as finished_pct,
  round(100.0 * avg((exists (select 1 from public.events e where e.anon_id = p.anon_id and e.local_day > p.first_day))::int), 1) as returned_pct,
  round(100.0 * avg((exists (select 1 from public.events e where e.anon_id = p.anon_id and e.name = 'share'))::int), 1) as shared_pct
from analytics.players p group by p.first_source;

-- Q4. Which cases are too easy, too hard or unfair?
create or replace view analytics.case_quality as
select pl.case_no, count(*) filter (where pl.checks > 0) as started, count(*) filter (where pl.finished) as finished,
  round(100.0 * count(*) filter (where pl.finished) / nullif(count(*) filter (where pl.checks > 0), 0), 1) as finish_pct,
  round(100.0 * count(*) filter (where pl.solved)   / nullif(count(*) filter (where pl.finished), 0), 1)   as solve_pct,
  round(avg(pl.used - pl.par) filter (where pl.solved), 2) as avg_over_par,
  percentile_cont(0.5) within group (order by pl.seconds) filter (where pl.finished) as median_seconds,
  (select count(*) from public.events e where e.name = 'rate' and e.case_no = pl.case_no and e.props->>'rating' = 'Too hard') as too_hard_votes
from analytics.plays pl group by pl.case_no;

-- Which wrong answers fool people? One that beats the right answer usually means an unclear case.
create or replace view analytics.wrong_calls as
select case_no, props->>'cause' as cause, count(distinct anon_id) as players
from public.events where name = 'call' and props->>'correct' = 'false'
group by 1, 2;

-- Q5. Experiment how_to_v1. Does showing the rules on arrival get more first-time visitors to finish a case?
-- "A case" is any case on day one, which for most new visitors means starter 1. Both groups get the starters, so the comparison is fair.
-- Two-sided z-test. srm_p below 0.001 means the split itself is broken: fix that before reading the result.
create or replace view analytics.experiment_how_to as
with a as (
  select p.variant, count(*)::float as n,
    count(*) filter (where exists (select 1 from public.events e where e.anon_id = p.anon_id and e.name = 'finish' and e.local_day = p.first_day))::float as x
  from analytics.players p group by p.variant
), w as (
  select max(n) filter (where variant='plain') n1, max(x) filter (where variant='plain') x1,
         max(n) filter (where variant='guide') n2, max(x) filter (where variant='guide') x2 from a
), z as (
  select *, x1/n1 as r1, x2/n2 as r2, (x1+x2)/(n1+n2) as r,
    abs(n1-n2)/sqrt(n1+n2) as z_srm from w where n1 > 0 and n2 > 0
), t as (
  select *, sqrt(nullif(r*(1-r)*(1/n1+1/n2), 0)) as se0, sqrt(r1*(1-r1)/n1 + r2*(1-r2)/n2) as se from z
)
select n1 as plain_players, n2 as guide_players,
  round((100*r1)::numeric,1) as plain_finish_pct, round((100*r2)::numeric,1) as guide_finish_pct,
  round((100*(r2-r1))::numeric,1) as lift_pts,
  round((100*(r2-r1-1.96*se))::numeric,1) as ci_low, round((100*(r2-r1+1.96*se))::numeric,1) as ci_high,
  round(erfc(abs(r2-r1)/se0/sqrt(2::float))::numeric,4) as p_value, round(erfc(z_srm/sqrt(2::float))::numeric,4) as srm_p
from t;

-- Q6. Does each experience level get the right challenge? One row per case and level, first finishes only.
create or replace view analytics.level_quality as
with f as (
  select distinct on (anon_id, case_no) anon_id, case_no, (props->>'level')::int as level,
    (props->>'solved')::boolean as solved, (props->>'follow_ok')::boolean as follow_ok,
    (props->>'used')::int - (props->>'par')::int as over_par
  from public.events where name = 'finish' order by anon_id, case_no, created_at
)
select case_no, (array['Fresher','1-2 years','3+ years'])[level + 1] as level, count(*) as finished,
  round(100.0 * avg(solved::int), 1) as solve_pct, round(100.0 * avg(follow_ok::int), 1) as follow_up_right_pct,
  round(avg(over_par) filter (where solved), 2) as avg_over_par
from f group by case_no, level;

-- Q7. Do the starters turn a visitor into a daily player? Each step needs every step before it, in any order of play.
-- The last step needs a daily case finished after the fifth starter. Starters are case numbers 4001 to 4005.
create or replace view analytics.starter_funnel as
with f as (
  select anon_id, case_no, min(created_at) as done_at
  from public.events where name = 'finish' group by anon_id, case_no
), p as (
  select s.anon_id,
    (select count(*) from generate_series(4001, 4005) n where not exists (
       select 1 from generate_series(4001, n) k where not exists (select 1 from f where f.anon_id = s.anon_id and f.case_no = k))) as streak,
    (select max(f.done_at) from f where f.anon_id = s.anon_id and f.case_no between 4001 and 4005) as last_starter_at
  from (select distinct anon_id from public.events where case_no = 4001) s
), t as (
  select 0 as step, 'Saw starter 1' as stage, count(*) as players from p
  union all select n, 'Finished starter ' || n, (select count(*) from p where streak >= n) from generate_series(1, 5) n
  union all select 6, 'Finished a daily case', count(*) from p
    where streak = 5 and exists (select 1 from f where f.anon_id = p.anon_id and f.case_no <= 4000 and f.done_at > p.last_starter_at)
)
select step, stage, players,
  round(100.0 * players / nullif(first_value(players) over (order by step), 0), 1) as pct_of_start,
  round(100.0 * players / nullif(lag(players) over (order by step), 0), 1)         as pct_of_previous
from t;

-- Q8. Do challenge links bring in new people? One row for all time.
-- A new player's first ever visit came through a challenge link (first_source is 'challenge').
-- links_sent counts a completed share or a copied link. We can't see whether a copied link was pasted anywhere.
-- link_ignored: new players whose link had been edited, or pointed at a case not yet out in their time zone. They saw the normal page.
-- new_per_100_finishers is the growth number: 20 means every 100 players who finish a case bring in 20 more.
create or replace view analytics.challenge_loop as
with sent as (
  select count(*) as links_sent, count(distinct anon_id) as senders from public.events where name = 'challenge_sent'
), fresh as (
  select count(*) as new_players,
    count(*) filter (where exists (select 1 from public.events e where e.anon_id = p.anon_id and e.name = 'challenge_finished')) as new_finished,
    count(*) filter (where not exists (select 1 from public.events e where e.anon_id = p.anon_id and e.name = 'challenge_opened')) as link_ignored
  from analytics.players p where p.first_source = 'challenge'
), fin as (
  select count(distinct anon_id) as finishers from public.events where name = 'finish'
)
select links_sent, senders, new_players, link_ignored, new_finished,
  round(100.0 * new_finished / nullif(new_players, 0), 1) as new_finished_pct,
  finishers, round(100.0 * new_players / nullif(finishers, 0), 1) as new_per_100_finishers
from sent, fresh, fin;

-- Q9. Do players who look at the skill report come back the next day?
-- CORRELATION, NOT PROOF. Keen players are more likely to open the report and to return anyway.
-- To prove that the report causes it, show the link to a random half of players and compare them.
-- Both groups finished 5 different cases. Day 0 is the day they finished the fifth, when the report unlocks.
-- "Viewed" means viewed on day 0. Counting later views would flatter the report, because you can only view it later if you come back.
-- margin_pts is the 95% margin on each rate. If the two ranges overlap a lot, don't read anything into the gap.
create or replace view analytics.report_effect as
with firsts as (
  select anon_id, case_no, min(created_at) as done_at, min(local_day) as done_day
  from public.events where name = 'finish' group by anon_id, case_no
), fifth as (
  select anon_id, done_day as day0 from (
    select *, row_number() over (partition by anon_id order by done_at, case_no) as n from firsts
  ) x where n = 5
), g as (
  select f.anon_id,
    exists (select 1 from public.events e where e.anon_id = f.anon_id and e.name = 'report_viewed' and e.local_day = f.day0) as viewed,
    exists (select 1 from public.events e where e.anon_id = f.anon_id and e.local_day = f.day0 + 1) as returned
  from fifth f where f.day0 + 1 < current_date   -- only players whose next day is over
)
select case when viewed then 'Viewed the report' else 'Did not view it' end as player_group,
  count(*) as players, count(*) filter (where returned) as came_back,
  round(100.0 * avg(returned::int), 1) as return_pct,
  round((196 * sqrt(avg(returned::int) * (1 - avg(returned::int)) / count(*)))::numeric, 1) as margin_pts
from g group by viewed;
