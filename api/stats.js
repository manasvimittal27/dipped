// GET /api/stats?c=<case>&l=<level>: how everyone did, once 20 people have finished. Cached for a minute to save database time.
import { ready, asPlayer } from './_db.js';
import { tooMany } from './_limit.js';
export default async function handler(req, res) {
  const c = Number(req.query.c), l = Number(req.query.l);
  if (!Number.isInteger(c) || c < 1 || c > 5000 || !Number.isInteger(l) || l < 0 || l > 2) return res.status(400).end();
  if (tooMany(req)) return res.status(429).end();
  if (!ready()) return res.status(503).end();
  try {
    const rows = await asPlayer(sql => sql`select players::int, solved_pct, avg_used::float from public.case_stats(${c}, ${l})`);
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(rows[0] || null);
  } catch (err) { console.error('stats failed', err.code, err.message); return res.status(500).end(); }
}
