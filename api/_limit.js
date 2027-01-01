// A first, cheap limit: 300 requests a minute from one address, which still leaves room for a whole office on one network.
// The address is only counted in memory for that minute. It is never saved. The firm limits are in sql/03_limits.sql.
let since = 0;
const seen = new Map();
export function tooMany(req, max = 300) {
  const now = Date.now(), ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (now - since > 60000) { since = now; seen.clear(); }
  if (!ip) return false;
  const n = (seen.get(ip) || 0) + 1;
  seen.set(ip, n);
  return n > max;
}
