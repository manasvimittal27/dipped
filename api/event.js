// POST /api/event: saves one play event. The database checks every value, so this stays small.
import { ready, asPlayer } from './_db.js';
import { tooMany } from './_limit.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const from = req.headers.origin; // other websites can't send events from their pages
  if (from && from !== 'null' && from.split('//')[1] !== req.headers.host) return res.status(403).end();
  if (tooMany(req)) return res.status(429).end();
  if (!ready()) return res.status(503).end();
  const e = req.body;
  if (!e || typeof e !== 'object' || JSON.stringify(e).length > 4000) return res.status(400).end();
  try {
    await asPlayer(sql => sql`insert into public.events (id, anon_id, session_id, name, case_no, variant, source, first_source, local_day, props)
      values (${e.id}, ${e.anon_id}, ${e.session_id}, ${e.name}, ${e.case_no ?? null}, ${e.variant}, ${e.source}, ${e.first_source}, ${e.local_day}, ${JSON.stringify(e.props ?? {})}::jsonb)`);
    return res.status(201).end();
  } catch (err) {
    if (err.code === '23505') return res.status(201).end(); // the same event sent twice: already saved
    if (err.code === '54000') { console.error('event not saved,', err.message); return res.status(429).end(); } // a limit from sql/03_limits.sql
    const refused = /^(22|23|42501)/.test(err.code || '');  // bad value, broken rule or blocked by the access policy
    if (!refused) console.error('event not saved', err.code, err.message);
    return res.status(refused ? 400 : 500).end();
  }
}
