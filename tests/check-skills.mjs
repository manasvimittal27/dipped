// node tests/check-skills.mjs — the skill report's scoring, labels and advice.
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8');
const { CASES, STARTERS } = new Function(read('cases.js').replace(/if \(typeof module[\s\S]*$/, '') + ';return { CASES, STARTERS }')();
const { skillReport, caseScore, skillLabel, parOf } = new Function(read('skills.js') + ';return { skillReport, caseScore, skillLabel, parOf }')();
let bad = 0; const is = (got, want, m) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { bad++; console.log('FAIL', m, '\n  got ', g, '\n  want', w); } else console.log('ok  ', m); };
const caseOf = n => n > 4000 ? STARTERS[n - 4001] : CASES[(n - 1) % 14], ST = [4001, 4002, 4003, 4004, 4005];
// over: steps over par, or null for unsolved
const make = (n, over = 0, level = 0) => { const c = caseOf(n), good = c.causes.findIndex(x => x.ok), wrong = c.causes.map((_, i) => i).filter(i => i !== good); return over === null ? { open: [0], calls: wrong.slice(0, 2), done: true, solved: false, level } : { open: [...Array(parOf(c) + over).keys()], calls: [good], done: true, solved: true, level }; };
const plays = (list, over, level) => Object.fromEntries(list.map((n, i) => [n, make(n, typeof over === 'function' ? over(n, i) : over, typeof level === 'function' ? level(n, i) : level)]));
const run = (p, open = [...ST, ...Array(13).keys()].map((n, i) => i < 5 ? n : n + 1)) => skillReport(p, caseOf, open), by = (r, k) => Object.fromEntries(r.skills.map(s => [s.id, s[k]]));
const days = [...Array(14).keys()].map(i => i + 1);

const c = caseOf(1);
is([0, 1, 2, 3, 4].map(o => caseScore(make(1, o), c)), [100, 85, 70, 55, 40], 'par 100, then 15 off per step');
is(caseScore({ open: [0], calls: [0], solved: true }, c), 100, 'under par never goes above 100');
is(caseScore({ open: [0, 1, 2, 3, 4, 5, 6], calls: [1, 2], slip: true, solved: true }, c), 0, 'far over par never goes below 0');
is(caseScore(make(1, null), c), 0, 'unsolved is 0');
is([[75, 2], [74, 2], [45, 2], [44, 2], [0, 1], [100, 1], [null, 0]].map(x => skillLabel(...x)), ['Strong', 'Getting there', 'Getting there', 'Needs practice', 'First look', 'First look', 'Not tried yet'], 'labels at each boundary');
is([run({}).count, run({}).unlocked], [0, false], '0 cases: locked');
is([run(plays(ST.slice(0, 4))).count, run(plays(ST.slice(0, 4))).unlocked], [4, false], '4 cases: locked');
is(run({ ...plays(ST.slice(0, 4)), 4005: { open: [0], calls: [], done: false } }).unlocked, false, 'a half-finished fifth case does not unlock');
let r = run(plays(ST, (n, i) => i));
is([r.unlocked, by(r, 'label')], [true, { funnel: 'First look', mix: 'First look', 'data-quality': 'First look', experiments: 'First look', cohorts: 'First look', segments: 'Not tried yet' }], '5 starters: unlocked, every skill is a first look');
is([r.best.title, r.best.skills.map(s => s.id), r.next.skill.id, r.next.caseNo], ['Best first look', ['funnel'], 'segments', 2], '5 starters: best first look, then try segments (case 2)');
is(run(plays(ST), ST).next.caseNo, null, 'no segments case is out yet: no link');
r = run(plays(ST, 0)); is([r.best.title, r.best.skills.length], ['Best first look', 5], '5 perfect starters: a five-way tie');
r = run(plays(ST, null)); is([r.best, r.solved, by(r, 'label').funnel], [null, 0, 'First look'], '5 unsolved: no best skill, and still not called weak');
r = run(plays(days, (n) => ({ 1: 0, 5: 1, 3: 4, 9: 4, 13: null, 6: 2, 12: 2, 14: 2, 7: 0, 8: 3, 11: 3, 2: 0, 4: 0, 10: 0 })[n]));
is(by(r, 'n'), { funnel: 2, mix: 3, 'data-quality': 3, experiments: 1, cohorts: 2, segments: 3 }, '14 daily cases: counts per skill');
is(by(r, 'score'), { funnel: 93, mix: 27, 'data-quality': 70, experiments: 100, cohorts: 55, segments: 100 }, '14 cases: averages worked out by hand');
is([r.best.title, r.best.skills.map(s => s.id), r.next.skill.id, r.next.caseNo], ['Strongest skill', ['segments'], 'mix', 4002], '14 cases: one perfect experiment does not beat three perfect segments; practise mix, starter 2');
r = run(plays(days, null)); is([r.best, r.next.skill.id, by(r, 'label').experiments, by(r, 'label').mix], [null, 'funnel', 'First look', 'Needs practice'], '14 unsolved: no best skill, experiments still a first look');
r = run(plays(ST, 0, (n, i) => i % 3)); is(r.levels, { 0: 2, 1: 2, 2: 1 }, 'mixed levels are counted');
is(run(Object.fromEntries(Object.entries(plays(ST)).map(([k, { level, ...p }]) => [k, p]))).levels, { 0: 5 }, 'plays saved before levels existed count as Fresher');
r = run(plays([1, 15, 29, 2, 3], 0)); is([r.count, by(r, 'n').funnel], [3, 1], 'a daily case that comes round again is not counted twice');
r = run(plays([...days, ...ST], 0)); is([r.next, r.best.skills.length], [null, 6], 'everything perfect: nothing to practise');
console.log(bad ? `${bad} problem(s)` : 'OK: skill report'); process.exit(bad ? 1 : 0);
