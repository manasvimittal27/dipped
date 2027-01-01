// Anonymous product analytics. One random ID per browser, no personal data, off when the browser asks not to be tracked.
const Store = {
  mem: null,
  load() { if (this.mem) return this.mem; let s = {}; try { s = JSON.parse(localStorage.getItem('dipped') || '{}'); } catch {} return this.mem = Object.assign({ plays: {} }, s); },
  save() { try { localStorage.setItem('dipped', JSON.stringify(this.mem)); } catch {} }
};
const Track = (() => {
  const C = window.DIPPED, S = Store.load();
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const isNew = !S.id;
  if (isNew) S.id = uuid();
  // Experiment how_to_v1: do first-time visitors play more when the rules are open on arrival?
  if (!S.variant) S.variant = Math.random() < .5 ? 'plain' : 'guide';
  // Reddit's apps often hide the referrer, so every posted link carries ?s=<where>.
  // query is kept for app.js, which reads challenge links (?c=&b=&l=) after the address bar has been cleaned.
  // People often add the tag after the #, as in /#start-1?s=test, so both places are read.
  const [hash, late = ''] = location.hash.split('?'), query = new URLSearchParams(location.search + (location.search ? '&' : '?') + late), tag = (query.get('s') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  let host = ''; try { host = document.referrer ? new URL(document.referrer).hostname.slice(0, 32) : ''; } catch {}
  const source = tag || host || 'direct';
  if (!S.source) S.source = source;
  if (tag || query.has('c') || late) try { history.replaceState(null, '', location.pathname + hash); } catch {}
  Store.save();
  const session = uuid(), live = !!C.API, gpc = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  // Link checkers and screenshot tools open the page too. They aren't players.
  const robot = navigator.webdriver === true || /bot\b|crawl|spider|headless|screenshot|lighthouse|preview/i.test(navigator.userAgent.replace(/cubot/gi, '')); // Cubot is a phone brand
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function event(name, caseNo = null, props = {}) {
    const e = { id: uuid(), anon_id: S.id, session_id: session, name, case_no: caseNo, variant: S.variant, source, first_source: S.source, local_day: day(), props };
    (window.dippedLog = window.dippedLog || []).push(e);
    if (!live || gpc || S.off || robot) return;
    fetch(C.API + '/event', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(e) }).catch(() => {});
  }
  async function caseStats(caseNo, level) {
    if (!live) return null;
    try { const r = await fetch(`${C.API}/stats?c=${caseNo}&l=${level}`); return r.ok ? await r.json() : null; } catch { return null; }
  }
  return { event, caseStats, query, isNew, live, gpc, day, variant: S.variant };
})();
