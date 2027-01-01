{
const C = window.DIPPED, SITE = C.SITE_URL || location.origin + location.pathname, S = Store.load(), $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const DAY = 864e5, at = s => { const [y, m, d] = s.split('-'); return Date.UTC(y, m - 1, d); };
// PREVIEW opens every case at once, for checking them before launch.
const todayNo = () => C.PREVIEW ? CASES.length : Math.max(1, Math.round((at(Track.day()) - at(C.LAUNCH)) / DAY) + 1);
// Starters use case numbers 4001-4005 and "On the job" cases 4101-4110, far above any daily case.
// starterOf(4003) is 3 and workOf(4103) is 3. Both are 0 for a daily case.
const FIRST = 4000, WFIRST = 4100, starterOf = n => n > FIRST && n <= FIRST + STARTERS.length ? n - FIRST : 0, workOf = n => n > WFIRST ? n - WFIRST : 0;
const caseOf = n => starterOf(n) ? STARTERS[n - FIRST - 1] : workOf(n) ? WORK[n - WFIRST - 1] : CASES[(n - 1) % CASES.length];
const hrefOf = n => starterOf(n) ? `#start-${starterOf(n)}` : workOf(n) ? `#work-${workOf(n)}` : `#case-${n}`;
const nextWork = () => { const i = WORK.findIndex((_, k) => !S.plays[WFIRST + k + 1]?.done); return i < 0 ? '' : `#work-${i + 1}`; };
let peek = new Set(), no, cs, ex, play, startedAt, callInView = false;

/* ---------- numbers ---------- */
const int = n => Math.round(n).toLocaleString('en-US');
const fmt = { count: int, pct: n => (n * 100).toFixed(1) + '%', inr: n => '₹' + int(n), inrL: n => '₹' + (n / 1e6).toFixed(1) + 'M' };
const ends = m => m.nb ? [m.nb / m.db, m.na / m.da] : [m.b, m.a];
function change(b, a, kind) {
  if (!b) return { t: a ? 'New' : 'None', v: 1, up: true };
  const pts = kind === 'pct' && Math.abs(a - b) >= .0005 ? `${a > b ? '+' : '−'}${Math.abs((a - b) * 100).toFixed(1)} pts` : '';
  const p = (a / b - 1) * 100, r = Math.abs(p) < .05 ? 0 : p;
  return { t: r ? (r > 0 ? '+' : '−') + (Math.abs(r) < 1 ? Math.abs(r).toFixed(1) : Math.round(Math.abs(r))) + '%' : 'Same', v: a / b - 1, up: r > 0, pts: r ? pts : '' };
}
function headline(m) {
  if (m.head) return m.head;
  const [b, a] = ends(m), up = a > b;
  if (m.kind === 'pct') return `${m.name} ${up ? 'rose' : 'fell'} to ${fmt.pct(a)}`;
  const p = Math.abs(a / b - 1) * 100;
  return `${m.name} ${up ? 'rose' : 'fell'} ${p >= 100 || p % 1 < .05 || p % 1 > .95 || p > 10 ? Math.round(p) : p.toFixed(1)}%`;
}
// Same shuffle for everyone, so players can compare notes without the order giving the answer away.
function shuffled(n, seed) { const o = [...Array(n).keys()]; let x = seed * 7919 + 17; for (let i = n - 1; i > 0; i--) { x = (x * 48271) % 2147483647; const j = x % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }

/* ---------- chart ---------- */
// On a phone the chart gives up a little height so the level buttons fit above the pinned button on the first screen.
function fitChart(el) {
  el.style.height = '';
  if (innerWidth < 900) el.style.height = Math.max(126, Math.min(150, document.documentElement.clientHeight * .87 - (el.getBoundingClientRect().top + scrollY) - 72)) + 'px';
}
function drawChart() {
  fitChart($('chart'));
  const m = cs.metric, el = $('chart'), W = el.clientWidth, H = el.clientHeight, [b, a] = ends(m), f = fmt[m.kind];
  // On a laptop the chart is the right half of the page, so its right edge lines up with the content below.
  const wide = innerWidth >= 900, edge = wide ? Math.max(20, (innerWidth - 1160) / 2 + 20) : 20, left = wide ? 28 : 20, k = H < 240 ? { t: 48, b: 66, u1: 26, u2: 10, d1: 32, d2: 50 } : { t: 76, b: 90, u1: 34, u2: 14, d1: 46, d2: 67 };
  const cols = m.cols || ['Last week', 'This week'], swim = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-30 9q7-6 14 0t14 0 14 0 14 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".85"/><circle r="10" fill="#f2b48c" cy="1"/><path d="M-10.5 0a10.5 10.5 0 0 1 21 0z" fill="#e2372b"/><path d="M-9 3h18" stroke="#052c39" stroke-width="3.5" stroke-linecap="round"/></g>`;
  let s;
  if (!m.hist) { // an experiment: two pools side by side
    // on a phone the water is always deep enough for the labels
    const low = H < 240, top = v => low ? H - 60 - (v / Math.max(a, b)) * (H - 88) : H - 40 - (v / Math.max(a, b)) * (H - 100), mid = W / 2;
    s = `<rect y="${top(b)}" width="${mid - 3}" height="${H}" fill="var(--water)"/><rect x="${mid + 3}" y="${top(a)}" width="${mid}" height="${H}" fill="var(--water)"/>` +
      [[b, left, cols[0]], [a, mid + 20, cols[1]]].map(([v, x, l]) => `<text class="big wet" x="${x}" y="${H - (low ? 32 : 48)}">${f(v)}</text><text class="wet" x="${x}" y="${H - (low ? 12 : 24)}">${l}</text>`).join('') + swim(W - edge - 20, top(a));
  } else {
    const h = m.hist.map(v => m.kind === 'pct' ? v / 100 : v), v = [...h, b, a], lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
    const y = n => k.t + (1 - (n - lo) / r) * (H - k.t - k.b), x = i => left + i * (W - left - edge - 34) / 7;
    const pts = v.map((n, i) => [x(i), y(n)]), d = 'M0 ' + pts[0][1] + pts.map(p => `L${p[0]} ${p[1]}`).join('') + `L${W} ${pts[7][1]}`;
    const down = a < b, [px, py] = pts[6], [lx, ly] = pts[7];
    s = `<path d="${d}V${H}H0Z" fill="var(--water)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>` +
      `<circle cx="${px}" cy="${py}" r="5" fill="#fff"/>` +
      (down ? `<text class="big" x="${px}" y="${py - k.u1}" text-anchor="middle">${f(b)}</text><text x="${px}" y="${py - k.u2}" text-anchor="middle">${cols[0]}</text>`
            : `<text class="big wet" x="${px}" y="${py + k.d1 - 6}" text-anchor="end">${f(b)}</text><text class="wet" x="${px}" y="${py + k.d2 - 6}" text-anchor="end">${cols[0]}</text>`) +
      `<text class="big wet" x="${W - edge}" y="${ly + k.d1}" text-anchor="end">${f(a)}</text><text class="wet" x="${W - edge}" y="${ly + k.d2}" text-anchor="end">${cols[1]}</text>` + swim(lx, ly - 2);
  }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
  el.setAttribute('aria-label', `${m.name}: ${cols[0]} ${f(b)}, ${cols[1]} ${f(a)}`);
}

/* ---------- checks ---------- */
// Change for facts written as text, such as "14 min" or "₹62.0". Empty when the two values can't be compared.
function factChange(b, a) {
  const n = s => /\d/.test(s) ? parseFloat(s.replace(/[^\d.]/g, '')) : NaN, x = n(b), y = n(a), pct = /%$/.test(b);
  if (isNaN(x) || isNaN(y) || !x) return '';
  const c = change(pct ? x / 100 : x, pct ? y / 100 : y, pct ? 'pct' : 'count');
  return `<b>${c.t}</b>${c.pts ? `<small>${c.pts}</small>` : ''}`;
}
function evidence(k) {
  const m = cs.metric, cols = k.cols || m.cols || ['Last week', 'This week'], lv = play.done ? 0 : lvl(), note = k.note && !lv ? `<p>${esc(k.note)}</p>` : '';
  if (k.t === 'log') return `<div class="ev"><dl>${k.rows.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl></div>`;
  if (k.t === 'facts') {
    const two = k.rows.some(r => r[1]);
    return `<div class="ev"><table><tr><th></th>${two ? `<th>${cols[0]}</th>` : ''}<th>${two || k.cols ? cols[1] : ''}</th>${two ? '<th>Change</th>' : ''}</tr>${k.rows.map(r => `<tr><td>${esc(r[0])}</td>${two ? `<td>${esc(r[1])}</td>` : ''}<td>${esc(r[2])}</td>${two ? `<td class="d">${factChange(r[1], r[2])}</td>` : ''}</tr>`).join('')}</table>${note}</div>`;
  }
  const rate = k.t === 'rate', kind = rate ? (m.kind === 'inr' ? 'inr' : 'pct') : k.money ? 'inrL' : 'count', f = fmt[kind], unit = k.unit || m.of;
  const rows = k.rows.map(r => {
    const b = rate ? r[1] / r[2] : r[1], a = rate ? (r[4] ? r[3] / r[4] : null) : r[2];
    const c = a === null ? { t: 'No replies', v: -1, up: false } : change(b, a, kind);
    const vol = n => rate ? `<small>${n ? int(n) : 'no'} ${esc(unit)}</small>` : '';
    return { l: r[0], b: (b || rate ? f(b) : '0') + vol(r[2]), a: (a === null ? 'None' : f(a)) + vol(r[4]), c };
  }), max = Math.max(...rows.map(r => Math.min(1, Math.abs(r.c.v))), .1);
  return `<div class="ev"><table><tr><th></th><th>${cols[0]}</th><th>${cols[1]}</th><th>Change</th></tr>${rows.map(r =>
    `<tr><td>${esc(r.l)}</td><td>${r.b}</td><td>${r.a}</td><td class="d${r.c.up ? ' up' : ''}${Math.abs(r.c.v) > .03 ? ' big' : ''}"><b>${r.c.t}</b>${r.c.pts ? `<small>${r.c.pts}</small>` : ''}<i style="width:${Math.min(1, Math.abs(r.c.v)) / max * 100}%"></i></td></tr>`).join('')}</table>${note}</div>`;
}
const lvl = () => play.level || 0;
const log = (name, props = {}) => { if (!play.again) Track.event(name, no, { ...props, level: lvl() }); };
const keep = () => { if (!play.again) { S.plays[no] = play; Store.save(); } }; // replays are practice: never saved, never counted
const wrong = () => play.calls.filter(i => !cs.causes[i].ok).length;
const strokes = () => usedIn(play, cs);
// A friend's challenge on this case: { b: their score, l: their level }. Kept per case, so it survives a reload.
const rival = () => (S.rivals || {})[no];
const par = () => parOf(cs);

// The level can always be changed. Before the cause is found it changes the help on screen, and opened checks still count.
// After a case is finished it starts a practice replay, which never changes the first score.
function renderLevels() {
  const box = $('levels'), fixed = !!rival() || play.found && !play.done, n = play.open.length;
  box.dataset.level = lvl(); box.className = fixed ? 'fixed' : ''; $('levelBar').className = play.done || fixed ? 'long' : '';
  box.innerHTML = fixed ? LEVELS[lvl()].name : LEVELS.map((l, i) => `<button data-l="${i}" ${play.done ? '' : `aria-pressed="${i === lvl()}"`}>${l.name}</button>`).join('');
  $('levelLabel').textContent = fixed ? 'Level' : play.done ? `You played at ${LEVELS[lvl()].name}. Play this case again at:` : 'Your level';
  $('job').innerHTML = rival() ? 'Challenges are played at your friend’s level.' : play.done ? 'Replays are for practice. Your first score still counts.' : (play.again ? 'Practice replay. ' : '') + LEVELS[lvl()].job + (n && !fixed ? ' If you switch, opened checks still count.' : '') + (play.again ? ' <button class="link" id="back">Back to my first result</button>' : '');
  if ($('back')) $('back').onclick = () => load(no);
}
function renderFollow() {
  const size = lvl() === 1, f = size ? ex.size : ex.decide, opts = size ? f[1] : f[1].map(o => o[0]), order = size ? [0, 1, 2] : shuffled(3, no + 90);
  $('call').innerHTML = `<h3>You found it: ${esc(cs.causes.find(c => c.ok).t.replace(/^./, x => x.toLowerCase()))}</h3><p class="ask">${esc(f[0])}</p>` + order.map(i => `<label><input type="radio" name="c" value="${i}">${esc(opts[i])}</label>`).join('') + `<button class="go">${size ? 'Submit my number' : 'Send my answer'}</button><p class="hint" role="status">One try. A wrong answer costs 1.</p>`;
  nextButton();
}
// Lower is better, and an unsolved case loses whatever the score.
function verdict() {
  const r = rival(); if (!r || !play.done) return null;
  const d = r.b - strokes(), result = !play.solved || d < 0 ? 'lost' : d ? 'won' : 'tied';
  const other = lvl() === r.l ? '' : ` You played at ${LEVELS[lvl()].name}, and they played at ${LEVELS[r.l].name}.`;
  return { result, line: !play.solved ? 'Your friend won' : d > 0 ? `You won by ${d}` : d < 0 ? `Your friend won by ${-d}` : 'It’s a tie',
    detail: (play.solved ? `You used ${strokes()}, and your friend used ${r.b}.` : `They solved it in ${r.b}.`) + other };
}
function renderDare() {
  const r = rival(), v = verdict(); $('dare').hidden = !r; if (!r) return;
  $('dare').innerHTML = v ? `<b>${v.line}</b>You’ve played this case. ${esc(v.detail)}` : `<b>Your friend solved this in ${r.b}. Beat that.</b>${lvl() === r.l ? `Same case, same level: ${LEVELS[r.l].name}.` : `You started this at ${LEVELS[lvl()].name}. They played at ${LEVELS[r.l].name}.`}`;
}
function renderChecks() {
  // Once the case is over, unopened checks are free to look at. During the last question only opened ones are shown.
  $('checks').innerHTML = shuffled(cs.checks.length, no).filter(i => !play.found || play.done || play.open.includes(i)).map(i => {
    const c = cs.checks[i], used = play.open.includes(i), open = used || peek.has(i);
    return `<div class="check${used ? ' used' : play.done ? ' free' : ''}"><button data-i="${i}" aria-expanded="${open}" ${used ? 'disabled' : ''}>${esc(c.n)}<span>${used ? 'Opened' : !play.done ? 'Open' : open ? 'Hide' : 'See it'}</span></button>${open ? evidence(c) : ''}</div>`;
  }).join('');
}
function render() {
  renderLevels(); renderDare();
  const n = strokes(), p = par();
  $('rope').innerHTML = `<span>${n} used, par is ${p}</span><span class="beads" aria-hidden="true">${[...Array(Math.max(cs.checks.length, n))].map((_, i) => `<i class="${i < p ? 'par' : ''}${i < n ? (i < p ? ' on' : ' over') : ''}"></i>`).join('')}</span>`;
  renderChecks();
  $('checksH').textContent = play.done ? 'The evidence' : play.found ? 'What you found' : 'Open a check';
  $('call').hidden = play.done; $('result').hidden = !play.done;
  $('callH').textContent = play.found && !play.done ? (lvl() === 1 ? 'How big is it?' : 'What do you tell them?') : 'What happened?';
  if (play.done) return renderResult();
  if (play.found) return renderFollow();
  const picked = new FormData($('call')).get('c');
  $('call').innerHTML = shuffled(5, no + 50).map(i => {
    const c = cs.causes[i], out = play.calls.includes(i);
    return out ? `<label class="out"><span><b>${esc(c.t)}</b><small>Not this. ${esc(c.why)}</small></span></label>` : `<label><input type="radio" name="c" value="${i}" ${picked === String(i) ? 'checked' : ''}>${esc(c.t)}</label>`;
  }).join('') + `<button class="go">Make the call</button><p class="hint" role="status">${!play.open.length ? 'Open a check first, then pick the cause.' : play.calls.length ? 'That cost 2. You have one call left.' : 'You get two calls. A wrong one costs 2.'}</p>`;
  nextButton();
}
// Phones only: one button pinned to the bottom that always names the next step, and hides once that step is on screen.
let checksInView = false, levelsBelow = false;
function nextButton() {
  const j = $('jump'), first = !play.open.length;
  j.hidden = $('game').hidden || play.done || levelsBelow || (first ? checksInView || callInView : callInView);
  j.innerHTML = first ? 'Open your first check <small>to see the data</small>' : play.found ? 'One more question' : `Name the cause <small>${strokes()} used, par is ${par()}</small>`;
}

/* ---------- result ---------- */
function streak() { let n = 0, d = todayNo(); if (!S.plays[d]?.onTime) d--; while (S.plays[d]?.onTime && S.plays[d].done) { n++; d--; } return n; }
// After a starter: the next one not finished yet. After the last, or when all are done, today's case.
function nextStep() { const s = starterOf(no); for (let i = s + 1; i <= STARTERS.length; i++) if (!S.plays[FIRST + i]?.done) return [`#start-${i}`, 'Next starter case']; return ['#today', 'Play today’s case']; }
// After a challenge, someone new may not have seen today's case or the starters yet.
function nextCase() {
  const t = todayNo(), i = STARTERS.findIndex((_, k) => !S.plays[FIRST + k + 1]?.done), s = i < 0 ? '' : `#start-${i + 1}`, today = S.plays[t]?.done ? '' : '#today';
  return (starterOf(no) ? s || today : workOf(no) ? nextWork() || today : today || s || nextWork()) || '#past';
}
// The link carries the case, the score and the level. Nothing about the answer, and nothing about the sender.
const dareText = () => `I solved this Dipped case in ${strokes()}. Can you beat me?\n${SITE}?c=${no}&b=${strokes()}&l=${lvl()}&s=challenge`;
async function sendDare() {
  const sent = how => log('challenge_sent', { case: no, score: strokes(), how });
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ text: dareText() }); sent('share'); $('dareBtn').textContent = 'Sent'; return; }
    catch (e) { if (e.name === 'AbortError') return; } // closed the share sheet: nothing was sent
  }
  try { await navigator.clipboard.writeText(dareText()); sent('copy'); $('dareBtn').textContent = 'Link copied'; }
  catch { sent('shown'); $('nextUp').textContent = dareText(); }
}
function shareText() { return `Dipped ${starterOf(no) ? 'starter ' + starterOf(no) : workOf(no) ? 'on the job ' + workOf(no) : '#' + no} (${LEVELS[lvl()].name}): ${play.solved ? `solved in ${strokes()} (par ${par()})` : 'not solved'}\n${'🟦'.repeat(play.open.length)}${'🟥'.repeat(wrong())}${play.slip ? '🟨' : ''}${play.solved ? '✅' : ''}\n${SITE}?s=share`; }
function remindLink() {
  const t = new Date(Date.now() + DAY), d = Track.day(t).replace(/-/g, '');
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: 'Dipped: today’s case', details: SITE + '?s=calendar', dates: `${d}T090000/${d}T090500`, recur: 'RRULE:FREQ=DAILY' });
}
// An unfinished starter first, then the next On the job case, then the newest past case. Empty when everything is done.
function morePractice() {
  const i = STARTERS.findIndex((_, k) => !S.plays[FIRST + k + 1]?.done); if (i >= 0) return `#start-${i + 1}`;
  if (nextWork()) return nextWork();
  for (let n = todayNo() - 1; n > 0; n--) if (!S.plays[n]?.done) return `#case-${n}`; return '';
}
// One highlighted button: the best next step. The rest follow in order of use.
function buttons(v) {
  const s = starterOf(no), w = workOf(no), more = morePractice(), link = (href, t, main) => `<a class="btn${main ? ' main' : ''}" href="${href}">${t}</a>`, today = no === todayNo();
  if (play.again) return `<button class="btn main" id="back2">Back to my first result</button>${more ? link(more, 'Keep practising') : ''}`;
  const dare = play.solved && !v, step = s ? nextStep() : w ? nextWork() ? [nextWork(), 'Next on-the-job case'] : ['#past', 'More practice'] : null, next = step && !v ? `<a class="btn main" id="next" href="${step[0]}">${step[1]}</a>` : '';
  return next + (dare ? `<button class="btn${next ? '' : ' main'}" id="dareBtn">Challenge a friend</button>` : '') + '<button class="btn" id="share">Copy result</button>' +
    (s || w ? '' : `<a class="btn" id="remind" href="${esc(remindLink())}" target="_blank" rel="noopener">Remind me daily</a>`) +
    (s || v ? '' : !today && !S.plays[todayNo()]?.done ? link('#today', 'Play today’s case', !dare && !next) : w ? '' : more ? link(more, 'Keep practising', !dare) : '') +
    (C.DISCUSS_URL && today ? `<a class="btn" id="discuss" href="${esc(C.DISCUSS_URL)}" target="_blank" rel="noopener">Discuss on Reddit</a>` : '');
}
function renderResult() {
  const n = strokes(), p = par(), all = Object.values(S.plays).filter(x => x.done), key = cs.checks.filter(k => k.key), diff = n - p, v = verdict();
  const line = !play.solved ? 'Not this time' : `Solved in ${n}`;
  const sub = !play.solved ? 'Two wrong calls. Here is what happened.' : diff < 0 ? `Par is ${p}. You were ${-diff} under.` : diff === 0 ? 'Exactly par.' : `Par is ${p}. You were ${diff} over.`;
  $('result').innerHTML = `${resultScene(play.solved, play.solved && diff <= 0)}<p class="score">${line}</p><p>${sub} <span id="crowd"></span></p>
    ${play.again ? '<p class="hint">This was a practice replay. Your first score still counts.</p>' : ''}
    ${v ? `<div class="verdict"><b>${v.line}</b><p>${esc(v.detail)}</p><div class="row"><a class="btn main" id="next" href="${nextCase()}">Play the next case</a>${play.solved ? '<button class="btn" id="dareBtn">Challenge someone back</button>' : ''}</div></div>` : ''}
    <div class="row">${buttons(v)}</div>
    <p class="hint" id="nextUp" role="status"></p>
    <h3>${esc(cs.causes.find(c => c.ok).t)}</h3><p>${esc(cs.answer)}</p>
    <h3>The shortest route</h3><ol>${key.map(k => `<li>${esc(k.n)}${'. ' + esc(k.note || k.rows[k.hit || 0][1])}</li>`).join('')}</ol>
    ${play.follow == null ? '' : lvl() === 1 ? `<h3>The damage: ${esc(ex.size[1][ex.size[2]])}</h3><p>${play.slip ? `You said ${esc(ex.size[1][play.follow])}. ` : 'You got it. '}${esc(ex.size[3])}</p>` : `<h3>Your decision</h3><p>${play.slip ? `<b>You chose:</b> ${esc(ex.decide[1][play.follow][0])}. ${esc(ex.decide[1][play.follow][1])}</p><p><b>Stronger:</b> ` : '<b>Good call:</b> '}${esc(ex.decide[1][0][0])}. ${esc(ex.decide[1][0][1])}</p>`}
    <h3>What you’d do at work</h3><p>${esc(cs.next)}</p>
    ${cs.sql ? `<details id="sqlBox"><summary>SQL to check for this at work</summary><p>Change the table and column names to match yours. This one is written for Postgres.</p><button class="btn" id="copySql">Copy the SQL</button><pre><code>${esc(cs.sql)}</code></pre></details>` : ''}
    <div class="stats"><div><b>${streak()}</b><span>day streak</span></div><div><b>${all.length}</b><span>played</span></div><div><b>${all.length ? Math.round(all.filter(x => x.solved).length / all.length * 100) : 0}%</b><span>solved</span></div></div>
    ${skillNote()}
    <details><summary>Why not the others?</summary><ul>${cs.causes.filter(c => !c.ok).map(c => `<li><b>${esc(c.t)}.</b> ${esc(c.why)}</li>`).join('')}</ul></details>
    ${Track.live && !S.off && !Track.gpc && !play.again ? `<h3>How was this case?</h3><div id="rate" class="row">${play.rated ? 'Thanks, noted.' : ['Too easy', 'About right', 'Too hard'].map(r => `<button class="btn" data-r="${r}">${r}</button>`).join('')}</div><form id="fb"><input id="fbText" maxlength="400" aria-label="Found a mistake? Tell me" placeholder="Found a mistake? Tell me"><button class="btn">Send</button></form>` : ''}`;
  const t = todayNo(), h = Math.ceil((new Date().setHours(24, 0, 0, 0) - Date.now()) / 36e5);
  $('nextUp').textContent = no === t ? `The next case opens in ${h} hour${h === 1 ? '' : 's'}.` : '';
  if (fresh) playScene($('result').querySelector('.scene')); fresh = false;
  if ($('back2')) $('back2').onclick = () => { load(no); $('callBox').scrollIntoView({ block: 'start' }); };
  if ($('share')) $('share').onclick = async () => {
    log('share', { solved: play.solved });
    try { await navigator.clipboard.writeText(shareText()); $('share').textContent = 'Copied'; }
    catch { $('nextUp').textContent = shareText(); }
  };
  if ($('copySql')) $('copySql').onclick = async () => { try { await navigator.clipboard.writeText(cs.sql); $('copySql').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('sqlBox').querySelector('code')); $('copySql').textContent = 'Selected. Press copy'; } };
  if ($('dareBtn')) $('dareBtn').onclick = sendDare;
  if ($('remind')) $('remind').onclick = () => Track.event('remind', no);
  if ($('discuss')) $('discuss').onclick = () => Track.event('discuss', no);
  if ($('rate')) {
    $('rate').onclick = e => { const r = e.target.dataset.r; if (!r) return; play.rated = r; Store.save(); log('rate', { rating: r }); $('rate').textContent = 'Thanks, noted.'; };
    $('fb').onsubmit = e => { e.preventDefault(); const v = $('fbText').value.trim(); if (!v) return; log('feedback', { text: v }); $('fb').textContent = 'Sent. Thank you.'; };
  }
  $('jump').hidden = true;
  const mine = no; Track.caseStats(no, lvl()).then(s => { if (s && mine === no && $('crowd')) $('crowd').textContent = `${s.solved_pct}% of ${int(s.players)} players at your level solved it, using ${s.avg_used} on average.`; });
}
/* ---------- skill report ---------- */
// Today's case is never suggested by skill, because naming the skill would give away part of the answer.
const report = () => skillReport(S.plays, caseOf, [...STARTERS.map((_, i) => FIRST + i + 1), ...WORK.map((_, i) => WFIRST + i + 1), ...Array.from({ length: todayNo() - 1 }, (_, i) => i + 1)]);
function skillNote() {
  const r = report();
  return r.unlocked ? `<p id="toSkills">${r.count === UNLOCK ? 'That’s 5 cases. Your skill report is ready.<br>' : ''}<a class="btn" href="#skills">See your skill report</a></p>` : `<p class="hint" id="toSkills">${r.count} of ${UNLOCK} cases done. Finish ${UNLOCK} to unlock your <a href="#skills">skill report</a>.</p>`;
}
const cases = n => `${n} case${n === 1 ? '' : 's'}`;
const names = list => list.length > 2 ? `A tie between ${list.length} skills` : list.map(s => s.name).join(' and ');
function levelNote(r) {
  const l = Object.keys(r.levels).map(Number); if (l.length < 2) return '';
  const parts = l.map(i => `${r.levels[i]} at ${LEVELS[i].name}`);
  return `You played ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}. The harder levels give less help, so don’t compare these scores directly.`;
}
function reportText(r) {
  const l = Object.keys(r.levels).map(i => LEVELS[i].name);
  return [`My Dipped skill report, from ${cases(r.count)}:`, ...(r.best ? [`${r.best.title}: ${names(r.best.skills)}`] : []), ...r.skills.filter(s => s.n).map(s => `${s.name}: ${s.score}/100, ${s.label.toLowerCase()} (${cases(s.n)})`), `Played at: ${l.join(', ')}`, `${SITE}?s=skills`].join('\n');
}
function renderSkills() {
  const r = report(), t = todayNo();
  $('pageTitle').textContent = r.unlocked ? 'Your skill report' : `${r.count} of ${UNLOCK} cases done`;
  $('pageSub').textContent = r.unlocked ? `From ${cases(r.count)}, ${r.solved === r.count ? 'all' : r.solved || 'none'} solved. 100 means par or better.` : `Finish ${UNLOCK} cases to see which analyst skills you’re good at, and what to practise next.`;
  if (!r.unlocked) {
    const s = STARTERS.findIndex((_, i) => !S.plays[FIRST + i + 1]?.done);
    $('skills').innerHTML = `<div><p>The report covers ${SKILLS.slice(0, -1).map(s => s.name.toLowerCase()).join(', ')} and ${SKILLS.at(-1).name.toLowerCase()}.</p><a class="btn main" href="${s < 0 ? '#today' : '#start-' + (s + 1)}">${s < 0 ? 'Play today’s case' : 'Play a starter case'}</a></div>`;
    return;
  }
  const x = r.next, mixed = levelNote(r), link = hrefOf;
  const top = r.best ? `<h2>${r.best.title}</h2><p class="big">${names(r.best.skills)}</p><p>${r.best.skills[0].score} out of 100${r.best.skills.length > 1 ? ' each' : `, based on ${cases(r.best.skills[0].n)}`}.${r.best.title === 'Best first look' ? ' One case can’t prove a strength, so this will change.' : ''}</p>` : `<h2>No stand-out skill yet</h2><p>${r.solved ? 'Every skill still has room to grow.' : `You haven’t solved a case yet.${S.level ? ' Try the Fresher level, where a note explains most checks.' : ' The end screen of each case shows the shortest route.'}`}</p>`;
  const nextBox = x ? `<h2>Practise next</h2><p class="big">${x.skill.name}</p><p>${x.why}</p>${x.caseNo ? `<a class="btn main" href="${link(x.caseNo)}">Play ${x.skill.one} case</a>` : `<p>No past case is left for this skill. The daily cases cover all six.</p>${S.plays[t]?.done ? '' : '<a class="btn main" href="#today">Play today’s case</a>'}`}` : `<h2>Practise next</h2><p>Every skill is strong. Try a harder level on your next case.</p>`;
  $('skills').innerHTML = `<ul class="lanes">${r.skills.map(s => `<li><div><b>${s.name}</b><span>${s.label}</span></div><div class="track${s.n ? s.n === 1 ? ' thin' : '' : ' none'}" role="img" aria-label="${s.n ? `${s.score} out of 100` : 'No score yet'}">${s.n ? `<i style="width:${s.score}%"></i>` : ''}</div><p>${s.n ? `${s.score} out of 100, based on ${cases(s.n)}` : 'No cases played'}</p><p class="tip">Interview tip: ${s.tip}</p></li>`).join('')}</ul>
    <div class="side"><div class="gold">${top}</div><div>${nextBox}</div>${mixed ? `<div id="mixed"><h2>You played at different levels</h2><p>${mixed}</p></div>` : ''}<button class="btn" id="copyReport">Copy my report</button><pre id="reportOut" role="status"></pre></div>`;
  $('copyReport').onclick = async () => {
    Track.event('report_shared', null, { cases: r.count });
    try { await navigator.clipboard.writeText(reportText(r)); $('copyReport').textContent = 'Copied'; } catch { $('reportOut').textContent = reportText(r); }
  };
  Track.event('report_viewed', null, { cases: r.count });
}
let fresh = false; // true only for the moment a case ends, so the scene plays once
function finish(solved) {
  fresh = true;
  if (play.again) { Object.assign(play, { done: true, solved }); render(); $('result').focus({ preventScroll: true }); return $('callBox').scrollIntoView({ block: 'start' }); }
  Object.assign(play, { done: true, solved, day: Track.day(), onTime: no === todayNo() });
  Store.save();
  log('finish', { follow_ok: play.follow == null ? null : !play.slip, solved, used: strokes(), par: par(), checks: play.open.length, wrong: wrong(), seconds: Math.min(86400, Math.round((Date.now() - (play.t0 || startedAt)) / 1000)), on_time: play.onTime, switched: !!play.switched });
  if (rival()) log('challenge_finished', { case: no, friend_score: rival().b, result: verdict().result });
  render(); $('result').focus({ preventScroll: true }); $('callBox').scrollIntoView({ block: 'start' });
}

/* ---------- events ---------- */
$('checks').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const i = +b.dataset.i;
  if (play.done) { peek.has(i) ? peek.delete(i) : peek.add(i); renderChecks(); $('checks').querySelector(`[data-i="${i}"]`).focus({ preventScroll: true }); return; } // only the checks: redrawing the result would close what the reader has open
  if (!play.open.length) play.t0 = Date.now();
  play.open.push(i); keep();
  log('check', { check: cs.checks[i].n, key: !!cs.checks[i].key, order: play.open.length });
  render();
};
$('call').onsubmit = e => {
  e.preventDefault(); const v = new FormData(e.target).get('c');
  if (v !== null && play.found) { play.follow = +v; play.slip = +v !== (lvl() === 1 ? ex.size[2] : 0); log('followup', { kind: lvl() === 1 ? 'size' : 'decide', answer: +v, correct: !play.slip }); return finish(true); }
  const say = t => { const h = e.target.querySelector('.hint'); h.textContent = t; h.classList.add('ask-now'); };
  if (!play.open.length) { say('Open at least one check first.'); const c = $('checks').firstElementChild; c.classList.add('nudge'); c.scrollIntoView({ block: 'center' }); return; }
  if (v === null) return say('Pick an answer first.');
  play.calls.push(+v); keep(); const ok = !!cs.causes[v].ok;
  log('call', { cause: cs.causes[v].t, correct: ok, order: play.calls.length, checks: play.open.length });
  if (ok && lvl()) { play.found = true; keep(); render(); $('callBox').scrollIntoView({ block: 'start' }); }
  else if (ok || play.calls.length >= 2) finish(ok); else { keep(); render(); }
};
$('jump').onclick = e => { e.preventDefault(); (play.open.length ? $('callBox') : $('checksH')).scrollIntoView(); };
$('levels').onclick = e => {
  const l = e.target.dataset.l; if (l == null) return;
  S.level = +l; Store.save(); // also the level for the next case
  if (play.done) { log('level', { replay: +l }); play = { level: +l, open: [], calls: [], done: false, again: true }; peek.clear(); $('call').innerHTML = ''; return render(); }
  if (+l === lvl()) return;
  play.level = +l; if (play.open.length) { play.switched = true; keep(); }
  log('level'); render();
};
const RULES = `<ol><li><b>Open checks</b> to see the data. Each one you open counts.</li><li><b>Rule causes out</b> until one is left.</li><li><b>Make the call.</b> You get two tries, and a wrong one costs 2.</li></ol><p>Lower is better. Par is the fewest checks you need. Change your level at any time.</p>`;
document.querySelectorAll('.rules').forEach(r => r.innerHTML = RULES);
$('howBtn').onclick = () => { $('howBox').showModal(); Track.event('how_to', no); };
$('howBox').onclick = e => { if (e.target === $('howBox')) $('howBox').close(); }; // a tap outside closes it
$('howClose').onclick = () => { $('how').hidden = true; };
new IntersectionObserver(([x]) => { callInView = x.isIntersecting; if (play) nextButton(); }, { rootMargin: '0px 0px -40% 0px' }).observe($('callBox'));
new IntersectionObserver(([x]) => { checksInView = x.isIntersecting; if (play) nextButton(); }, { rootMargin: '0px 0px -130px 0px' }).observe($('checks'));
// The pinned button never covers the level buttons: it steps aside while they are in its strip at the bottom.
new IntersectionObserver(([x]) => { levelsBelow = x.isIntersecting; if (play) nextButton(); }, { rootMargin: '-87% 0px 0px 0px' }).observe($('levels'));
document.fonts?.ready.then(() => cs && !$('hero').hidden && drawChart());
new ResizeObserver(() => cs && !$('hero').hidden && drawChart()).observe($('chart'));

/* ---------- pages ---------- */
const row = (href, label, n) => { const q = S.plays[n]; return `<a href="${href}" class="${q?.done ? 'done' : ''}"><b>${esc(label)}</b><span>${q?.done ? (q.solved ? `Solved in ${usedIn(q, caseOf(n))}` : 'Not solved') : q ? 'Continue' : 'Play'}</span></a>`; };
function tab(name) { for (const t of ['Today', 'Past', 'Skills']) { const el = $('tab' + t); if (t === name) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current'); } }
function route() {
  let h = location.hash.slice(1); const t = todayNo(), past = h === 'past', skills = h === 'skills';
  // Someone who has never played starts with the starters. The hash keeps them there on a reload.
  if (!h && !Object.keys(S.plays).length) { h = 'start-1'; try { history.replaceState(null, '', '#start-1'); } catch {} }
  $('past').hidden = !past; $('skills').hidden = !skills; $('pageHead').hidden = !(past || skills); $('game').hidden = $('hero').hidden = past || skills;
  if (past || skills) { if (!cs) load(t); $('jump').hidden = true; }
  if (skills) { tab('Skills'); return renderSkills(); }
  if (past) {
    tab('Past');
    $('pageTitle').textContent = 'Practice'; $('pageSub').textContent = 'Play these any time. They don’t count towards your streak.';
    const list = C.PREVIEW ? CASES.map((_, i) => i + 1) : [...Array(Math.min(t - 1, 60))].map((_, i) => t - 1 - i);
    $('starterList').innerHTML = STARTERS.map((c, i) => row(`#start-${i + 1}`, `${i + 1}. ${c.title}`, FIRST + i + 1)).join('');
    $('workList').innerHTML = WORK.map((c, i) => row(`#work-${i + 1}`, `${i + 1}. ${c.title}`, WFIRST + i + 1)).join('');
    $('pastList').innerHTML = list.length ? list.map(i => row(`#case-${i}`, `${i}. ${caseOf(i).title}`, i)).join('') : '<p>Nothing here yet. Each daily case moves here the next day.</p>';
    return;
  }
  const st = /^start-([1-5])$/.exec(h); if (st) return load(FIRST + +st[1]);
  const w = /^work-(\d+)$/.exec(h); if (w && WORK[w[1] - 1]) return load(WFIRST + +w[1]);
  const m = /^case-(\d+)$/.exec(h); load(m ? Math.min(Math.max(1, +m[1]), t) : C.PREVIEW ? 1 : t);
  if (m && !rival()) Track.event('archive_open', no);
}
function load(k) {
  no = k; cs = caseOf(no); startedAt = Date.now();
  ex = cs.extra || EXTRA[cs.id]; peek.clear(); play = S.plays[no] || { level: rival() ? rival().l : S.level || 0, open: [], calls: [], done: false };
  const s = starterOf(no), w = workOf(no), today = !s && !w && (no === todayNo() || C.PREVIEW && !location.hash.startsWith('#case-'));
  tab(today ? 'Today' : 'Past'); $('starter').hidden = !s; $('daily').hidden = !!s;
  $('starterNo').textContent = `Starter ${s} of ${STARTERS.length}`; $('steps').innerHTML = STARTERS.map((_, i) => `<i class="${i + 1 === s ? 'now' : S.plays[FIRST + i + 1]?.done ? 'done' : ''}"></i>`).join('');
  $('caseNo').textContent = w ? `On the job ${w} of ${WORK.length}` : `Case ${no}`; $('caseWhen').textContent = w ? '' : today ? 'Today’s case' : 'Past case';
  $('headline').textContent = headline(cs.metric);
  $('story').textContent = cs.story; $('msg').innerHTML = `<b>${esc(ex.msg[0])}</b>${esc(ex.msg[1])}`; $('call').innerHTML = '';
  drawChart(); render();
}
function privacy() {
  $('privacy').innerHTML = !Track.live ? 'Preview: your plays stay in this browser.' : Track.gpc ? 'Your browser asks not to be tracked, so your plays are not counted.' :
    `Dipped keeps a random ID in this browser and counts plays, so I can improve the cases. No names, emails or ads. <button id="off">${S.off ? 'Count my plays again' : 'Don’t count my plays'}</button>`;
  if ($('off')) $('off').onclick = () => { S.off = !S.off; Store.save(); privacy(); render(); };
}
// A challenge link: ?c=<case>&b=<their score>&l=<their level>. Anything odd, or a case that isn't out yet, is ignored.
function readDare() {
  const q = k => { const v = Track.query.getAll(k); return v.length === 1 && /^\d{1,4}$/.test(v[0]) ? +v[0] : -1; }, c = q('c'), b = q('b'), l = q('l');
  const out = c >= 1 && c <= Math.min(todayNo(), FIRST) || starterOf(c) || workOf(c) && !!WORK[workOf(c) - 1];
  if (!out || l < 0 || l >= LEVELS.length || b < 1 || b > caseOf(c).checks.length + 2 + (l ? 1 : 0)) return null; // the highest score a solved case can have
  return { c, b, l };
}
const dare = readDare();
if (dare) {
  (S.rivals = S.rivals || {})[dare.c] = { b: dare.b, l: dare.l }; Store.save();
  const h = hrefOf(dare.c);
  try { history.replaceState(null, '', h); } catch { location.hash = h; }
}
$('how').hidden = !(Track.isNew && Track.variant === 'guide');
addEventListener('hashchange', () => { route(); scrollTo({ top: 0, behavior: 'instant' }); }); route(); privacy();
Track.event('visit', no, { is_new: Track.isNew, phone: innerWidth < 700 });
if (dare) log('challenge_opened', { case: no, friend_score: dare.b, already_played: !!play.done });
let shown = Track.day(); addEventListener('visibilitychange', () => { if (!document.hidden && Track.day() !== shown) { shown = Track.day(); if (!location.hash || location.hash === '#today') route(); } });
}
