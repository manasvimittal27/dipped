# Dipped

Play: https://dipped-livid.vercel.app/

**A number moved. Find out why.** Dipped is a daily analytics puzzle: open checks, rule causes out, name what happened. Fewer checks is better.

![Dipped](docs/og.png)

## Why I built it
Finding out why a metric moved is a core analyst skill and a common interview question, but most practice is reading sample answers. Dipped lets you investigate. It is also a live product, so I can study its users with the same methods the cases teach.

## The questions I'm answering with real usage
| Question | Where |
|---|---|
| Where do new players drop off? | `analytics.first_day_funnel` |
| Do the five starters lead to a daily habit? | `analytics.starter_funnel` |
| Do they come back on day 1, 3, 7 and 14? | `analytics.retention` |
| Do challenge links bring in new players? | `analytics.challenge_loop` |
| Do players who see their skill report come back? (a correlation) | `analytics.report_effect` |
| Which community sends players who stay? | `analytics.source_quality` |
| Which cases are too hard or unclear? | `analytics.case_quality`, `analytics.wrong_calls` |
| Does each experience level get the right challenge? | `analytics.level_quality` |
| Does showing the rules on arrival get more people to finish? | `analytics.experiment_how_to` |

**Results:** not launched yet. Real numbers go here, including the ones that don't look good.

## One case, three jobs
Everyone gets the same case each day, so people can compare notes. The work changes with experience.
- **Fresher:** find the cause, with a note on each check.
- **1–2 years:** no notes. Find the cause, then size the damage.
- **3+ years:** no notes. Find the cause, then defend a decision to a pushy stakeholder.

## Five starters, then one a day
A new visitor plays up to five starter cases in a row, one each for funnels, mix shift, data quality, experiments and cohorts. Then it is one case a day. Starters use case numbers 4001 to 4005 and never count towards a streak.

## On the job
Ten practice cases built on problems analysts meet at work: a join that drops rows, free cash on delivery, hunting for a winning segment, stock that hides missing sizes, judging a cohort too early, ads that take credit for sales, normal noise in a small city, a target that gets gamed, correlation mistaken for cause, and one order that moves the average. They are open to everyone in Practice and use case numbers 4101 to 4110.

Each one ends with a Postgres query to check for the same problem on real tables. `npm run test:sql` runs all ten against a small copy of each problem and fails if a query misses it.

## Switching level
The level buttons work at any time. Before a case is finished, switching keeps the opened checks and they still count. After it is finished, picking a level starts a practice replay: it is never saved or counted, so the first score stands. In a challenge the level is fixed, so it shows as text instead of buttons.

## Challenge a friend
Anyone who solves a case can send a link with their score. The friend gets the same case at the same level, and sees who won. The link holds only the case number, score and level (`?c=6&b=3&l=1&s=challenge`), so it gives away nothing about the answer or the sender. Broken links and cases that aren't out yet open the normal page.

## Skill report
After 5 finished cases, `#skills` shows a score for funnels, mix shift, data quality, experiments, cohorts and segments. A case scores 100 at par or better, loses 15 for each step over, and scores 0 if unsolved. One case only earns a "First look", never a verdict. Everything is worked out in the browser.

## How it works
- `docs/`: the game. Plain HTML, CSS and JavaScript with no build step, hosted on Vercel.
- `docs/cases.js`: the daily cases and starters. `node tests/check-cases.mjs` fails if any breakdown doesn't add up to its headline.
- `docs/work.js`: the ten on-the-job cases, with their level questions and SQL.
- `docs/scene.js`: the short swimmer scene when a case ends. It plays once and stays still for people who turn motion off.
- `docs/levels.js`: what each experience level adds to a case.
- `docs/skills.js`: the skills, interview tips and scoring. `node tests/check-skills.mjs` tests it.
- `docs/track.js`: one anonymous event per action, sent to `api/event.js`.
- `api/`: two small server functions that save events to Postgres on Neon and read the summary per case.
- `sql/00_roles.sql`: the player role.
- `sql/01_setup.sql`: the events table and its access rules.
- `sql/03_limits.sql`: daily and storage limits, so fake plays can't fill the database.
- `sql/02_analysis.sql`: the analysis views.

## Design decisions
- **The page never touches the database.** The server function switches to a role that can only add events, so row-level security applies even there. The one public read is a summary per case, shown after 20 players finish.
- **No personal data.** A random ID per browser. Players can opt out, and Global Privacy Control and Do Not Track are respected.
- **Tagged links instead of referrers.** Reddit's apps often hide where a visitor came from, so each posted link carries `?s=`.
- **Robots aren't counted.** Link checkers and screenshot tools open the page within seconds of a post, so known ones are skipped.
- **Retention counts only finished days,** so new players don't drag the rate down.
- **The experiment checks its own split** (sample ratio mismatch) before the result is trusted.

## Known limits
- The event address is public, so someone could send fake events. The table rules limit their shape, and `sql/03_limits.sql` limits their number: 500 a day per browser, 50,000 a day in total, and a stop well before the free storage is full.
- A challenge score can be edited in the link. Impossible scores are rejected, but a believable false one isn't.
- A player on two devices counts as two players.
- Answers are in the page source. It's a practice game, so I accept that.

## Launch
1. Create a free Postgres database on Neon. Run `sql/00_roles.sql`, `01_setup.sql` and `02_analysis.sql` in that order.
2. Import this repo in Vercel and add the database's connection string as `DATABASE_URL`.
3. Set the launch date in `docs/config.js`.

Built with Claude, which wrote the code and first drafts of the cases. I chose the product and review every case.
