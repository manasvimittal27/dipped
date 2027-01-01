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
  const query = new URLSearchParams(location.search), tag = (query.get('s') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  let host = ''; try { host = document.referrer ? new URL(document.referrer).hostname.slice(0, 32) : ''; } catch {}
  const source = tag || host || 'direct';
  if (!S.source) S.source = source;
  if (tag || query.has('c')) try { history.replaceState(null, '', location.pathname + location.hash); } catch {}
  Store.save();
  const session = uuid(), live = !!(C.SUPABASE_URL && C.SUPABASE_KEY), gpc = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const headers = { 'Content-Type': 'application/json', apikey: C.SUPABASE_KEY };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function event(name, caseNo = null, props = {}) {
    const e = { id: uuid(), anon_id: S.id, session_id: session, name, case_no: caseNo, variant: S.variant, source, first_source: S.source, local_day: day(), props };
    (window.dippedLog = window.dippedLog || []).push(e);
    if (!live || gpc || S.off) return;
    fetch(C.SUPABASE_URL + '/rest/v1/events', { method: 'POST', keepalive: true, headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify(e) }).catch(() => {});
  }
  async function caseStats(caseNo, level) {
    if (!live) return null;
    try { const r = await fetch(C.SUPABASE_URL + '/rest/v1/rpc/case_stats', { method: 'POST', headers, body: JSON.stringify({ p_case: caseNo, p_level: level }) }); return r.ok ? (await r.json())[0] || null : null; } catch { return null; }
  }
  return { event, caseStats, query, isNew, live, gpc, day, variant: S.variant };
})();
