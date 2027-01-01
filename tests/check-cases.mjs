// node tests/check-cases.mjs — fails if any split does not add up to its headline.
import { readFileSync } from 'node:fs';
const { CASES, STARTERS } = new Function(readFileSync(new URL('../docs/cases.js', import.meta.url), 'utf8').replace(/if \(typeof module[\s\S]*$/, '') + ';return { CASES, STARTERS }')();
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
const { WORK: JOB } = new Function(readFileSync(new URL('../docs/work.js', import.meta.url), 'utf8').replace(/if \(typeof module[\s\S]*$/, '') + ';return { WORK }')();
const ids = new Set();
const ALL = [...CASES, ...STARTERS, ...JOB];
if (JOB.length !== 10) fail('there should be 10 on-the-job cases');
if (STARTERS.length !== 5) fail('there should be 5 starters');
ALL.forEach((c, i) => {
  const w = `${i < CASES.length ? '#' + (i + 1) : i < CASES.length + STARTERS.length ? 'starter ' + (i - CASES.length + 1) : 'job ' + (i - CASES.length - STARTERS.length + 1)} ${c.id}`, m = c.metric;
  if (ids.has(c.id)) fail(w + ' duplicate id'); ids.add(c.id);
  if (c.causes.filter(x => x.ok).length !== 1) fail(w + ' needs exactly one right cause');
  if (c.causes.length !== 5) fail(w + ' needs 5 causes');
  c.causes.forEach(x => { if (!x.ok && !x.why) fail(w + ' cause without a reason: ' + x.t); });
  const par = c.checks.filter(k => k.key).length;
  if (par < 2 || par > 3) fail(w + ' par ' + par);
  if (m.hist && m.hist.length !== 6) fail(w + ' hist');
  const scale = { pct: 100, inr: 1 }[m.kind];
  const head = scale ? [m.nb / m.db * scale, m.na / m.da * scale] : [m.b, m.a];
  console.log(w.padEnd(24), 'par', par, '|', m.name, head.map(x => +x.toFixed(2)).join(' -> '), scale === 100 ? `(${(head[1] - head[0]).toFixed(1)} pts)` : `(${((head[1] / head[0] - 1) * 100).toFixed(1)}%)`);
  if (m.head) { const said = +m.head.match(/\d+/)[0], r = head[1] / head[0]; if (said !== Math.round(Math.abs(r - 1) * 100) && said !== Math.round(r)) fail(`${w} headline says ${said}`); }
  if (JOB.includes(c) && !(c.sql && c.extra)) fail(w + ' needs sql and extra');
  c.checks.forEach(k => {
    if (k.n === 'What changed' && k.t !== 'log') fail(w + ' log type');
    if (k.t === 'log' && k.rows.length < 3) fail(`${w} "${k.n}" needs red herrings`);
    const s = j => k.rows.reduce((t, r) => t + r[j], 0);
    if (k.t === 'split' && !k.own && (s(1) !== m.b || s(2) !== m.a)) fail(`${w} "${k.n}" sums ${s(1)},${s(2)} want ${m.b},${m.a}`);
    if (k.t === 'rate' && !k.own && [m.nb, m.db, m.na, m.da].some((v, j) => s(j + 1) !== v)) fail(`${w} "${k.n}" sums ${[1, 2, 3, 4].map(s)} want ${[m.nb, m.db, m.na, m.da]}`);
    if (k.t === 'rate') console.log('    ', k.n, k.rows.map(r => `${r[0]} ${(r[1] / r[2] * (scale || 100)).toFixed(2)}->${r[4] ? (r[3] / r[4] * (scale || 100)).toFixed(2) : 'none'}`).join('; '));
    if (k.t === 'split') console.log('    ', k.n, k.rows.map(r => `${r[0]} ${r[1] ? ((r[2] / r[1] - 1) * 100).toFixed(1) + '%' : 'new'}`).join('; '));
  });
});
const EXTRA = new Function(readFileSync(new URL('../docs/levels.js', import.meta.url), 'utf8') + ';return EXTRA')();
const WORK = { 'upi-picker': 15600*300/1e6, 'leaky-serum': 3782-.03*62000, 'mix-shift': 700000/669, thursday: 40100/4, 'evening-drivers': 48000*198*.2/1e6, 'silent-signups': 317000/9020, 'vanishing-variant': 16, 'offer-ended': 100*(14090-3100)/11200, 'small-baskets': (50-45.73)-21000*45/1e6, 'closed-store': 4250-.05*30400, 'bonus-farm': 24100*200*.96/1e6, 'happy-survey': 100*(2728+.35*1500)/4600, 'cheaper-plan': 3.4-14000*99/1e6, 'half-a-day': 7000/.7,
  'late-codes': 3000*12, 'village-routes': 100*(.8*78310/82000+.2*46980/58000), 'double-count': 100*((62000-11950)/50000-1), 'badge-fades': 10000*(3010-3000)/10000, 'skipped-step': .45*25000-9109,
  'two-reports': 9.1/.91-9.1, 'free-cod': 14000*120/1e6, 'lucky-city': 100*(1-.95**20), 'missing-sizes': (8400-5900+7600-5230)*800*3/1e6, 'young-trials': 18*3.7/3.6, 'brand-ads': 200000/20, 'noisy-city': `${Math.round(15-2*15**.5)} to ${Math.round(15+2*15**.5)}`, 'closed-tickets': 7500*20/4550, wishlist: 100*(1406/1400-1), 'bulk-order': (20400000-4060000)/20395 };
const SKILLS = new Function(readFileSync(new URL('../docs/skills.js', import.meta.url), 'utf8') + ';return SKILLS')();
ALL.forEach(c => { if (!SKILLS.some(s => s.id === c.skillGroup)) fail(c.id + ' has no valid skillGroup'); });
console.log('Cases per skill:', SKILLS.map(s => `${s.name} ${ALL.filter(c => c.skillGroup === s.id).length}`).join(', '));
ALL.forEach(c => { const x = c.extra || EXTRA[c.id]; if (!x) return fail(c.id + ' has no levels');
  const said = +x.size[1][x.size[2]].replace(/[^0-9.]/g, ''), real = WORK[c.id];
  if (typeof real === 'string' ? x.size[1][x.size[2]] !== real : !(Math.abs(said - real) <= Math.max(.051, said > 20 ? .6 : 0))) fail(`${c.id} size says ${said}, works out as ${real}`);
  if (x.size[1].length !== 3 || x.decide[1].length !== 3 || x.decide[1].some(o => o.length !== 2)) fail(c.id + ' options'); });
console.log(bad ? `${bad} problem(s)` : `OK: ${CASES.length} daily cases, ${STARTERS.length} starters and ${JOB.length} on-the-job cases, all splits add up`); process.exit(bad ? 1 : 0);
