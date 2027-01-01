// The skill report. Plain functions with no page code, so tests/check-skills.mjs can run them directly.
const UNLOCK = 5;
const SKILLS = [
  { id: 'funnel', name: 'Funnels', one: 'a funnel', tip: 'Say which step broke before you say why, and give that step’s rate, not only its count.' },
  { id: 'mix', name: 'Mix shift', one: 'a mix shift', tip: 'When a total moves, ask whether the groups changed or only their sizes did.' },
  { id: 'data-quality', name: 'Data quality', one: 'a data quality', tip: 'Before you explain a number, say how you’d check that it’s real. Name a second source.' },
  { id: 'experiments', name: 'Experiments', one: 'an experiment', tip: 'Ask how people were put into groups, and whether the gap lasts, before you quote a p-value.' },
  { id: 'cohorts', name: 'Cohorts', one: 'a cohort', tip: 'Compare groups at the same age, such as 30 days after joining, not on the same date.' },
  { id: 'segments', name: 'Segments', one: 'a segment', tip: 'Name your first split and why you chose it. Then split the group that looks wrong once more.' }
];
const parOf = c => c.checks.filter(k => k.key).length;
const usedIn = (p, c) => p.open.length + 2 * p.calls.filter(i => !c.causes[i].ok).length + (p.slip ? 1 : 0);
// 100 at par or better, 15 off for each step over, 0 if unsolved.
const caseScore = (p, c) => p.solved ? Math.max(0, Math.min(100, 100 - 15 * Math.max(0, usedIn(p, c) - parOf(c)))) : 0;
// One case is never enough to judge, so it only ever gets "First look".
const skillLabel = (score, n) => !n ? 'Not tried yet' : n === 1 ? 'First look' : score >= 75 ? 'Strong' : score >= 45 ? 'Getting there' : 'Needs practice';

// plays: S.plays. caseOf: case number -> case. open: case numbers we may suggest (never today's, so its skill isn't given away).
function skillReport(plays, caseOf, open) {
  const seen = new Map(); // by case, not by number: daily cases repeat after two weeks, and a repeat proves little
  Object.keys(plays).map(Number).sort((a, b) => a - b).forEach(n => { const c = caseOf(n), p = plays[n]; if (c && p.done && !seen.has(c.id)) seen.set(c.id, { c, p }); });
  const done = [...seen.values()], levels = {};
  done.forEach(({ p }) => { const l = p.level || 0; levels[l] = (levels[l] || 0) + 1; });
  const skills = SKILLS.map(s => {
    const own = done.filter(d => d.c.skillGroup === s.id), n = own.length;
    const score = n ? Math.round(own.reduce((t, d) => t + caseScore(d.p, d.c), 0) / n) : null;
    return { ...s, n, score, label: skillLabel(score, n) };
  });
  const top = list => { const m = Math.max(...list.map(s => s.score)); return list.filter(s => s.score === m); };
  const many = skills.filter(s => s.n > 1 && s.score >= 45), one = skills.filter(s => s.n === 1 && s.score > 0);
  const best = many.length ? { title: 'Strongest skill', skills: top(many) } : one.length ? { title: 'Best first look', skills: top(one) } : null;
  // What to practise: clear gaps first, then skills with no evidence, then thin evidence, then room to grow.
  const low = list => [...list].sort((a, b) => a.score - b.score)[0];
  const pick = [
    [low(skills.filter(s => s.n > 1 && s.score < 45)), 'This is your lowest score so far.'],
    [skills.find(s => !s.n), 'You haven’t tried this one yet.'],
    [low(skills.filter(s => s.n === 1)), 'You’ve played only one of these. Another will show more.'],
    [low(skills.filter(s => s.n > 1 && s.score < 75)), 'You’re close to strong here.']
  ].find(x => x[0]);
  const next = pick ? { skill: pick[0], why: pick[1], caseNo: open.find(n => { const c = caseOf(n); return c.skillGroup === pick[0].id && !seen.has(c.id); }) || null } : null;
  return { count: done.length, unlocked: done.length >= UNLOCK, skills, best, next, levels, solved: done.filter(d => d.p.solved).length };
}
