// DATABASE_URL is set in Vercel's project settings. It never reaches the browser and never goes in this repo.
import { neon } from '@neondatabase/serverless';
export const ready = () => !!process.env.DATABASE_URL;
// Every query runs as "anon", the locked-down player role from sql/01_setup.sql: it can add events and nothing else.
export async function asPlayer(build) {
  const sql = neon(process.env.DATABASE_URL);
  const out = await sql.transaction([sql`set local role anon`, build(sql)]);
  return out[1];
}
