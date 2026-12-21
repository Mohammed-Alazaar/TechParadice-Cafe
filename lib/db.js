/* Database access.
 * On Vercel with Neon this uses Neon's serverless driver over HTTPS.
 * For a local Postgres (tests, development) it uses the standard `pg` driver. */
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
const useNeon = process.env.DB_DRIVER ? process.env.DB_DRIVER === 'neon' : /neon\.tech/.test(url || '');

let neonSql = null;
let pgPool = null;

async function pool() {
  if (!pgPool) {
    const { default: pg } = await import('pg');
    pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v))); // numeric -> number
    pgPool = new pg.Pool({ connectionString: url, max: 5 });
  }
  return pgPool;
}

function fixNumbers(rows) {
  // Neon returns numeric columns as strings. Turn money columns into numbers.
  const money = ['price', 'value', 'sub', 'disc', 'del', 'tax', 'total', 'spent'];
  for (const r of rows) for (const k of money) if (typeof r[k] === 'string') r[k] = Number(r[k]);
  return rows;
}

export function configured() { return !!url; }

/** Run one query with $1, $2 … placeholders. Returns the rows. */
export async function q(text, params = []) {
  if (!url) throw Object.assign(new Error('Server setup: DATABASE_URL is not set. Add it in Vercel → Settings → Environment Variables, then redeploy.'), { status: 503, expose: true });
  if (useNeon) {
    neonSql ||= neon(url);
    return fixNumbers(await neonSql.query(text, params));
  }
  const p = await pool();
  return fixNumbers((await p.query(text, params)).rows);
}

/** Run several queries in one transaction. `list` is [[text, params], …]. */
export async function tx(list) {
  if (!list.length) return;
  if (useNeon) {
    neonSql ||= neon(url);
    await neonSql.transaction(list.map(([t, p]) => neonSql.query(t, p || [])));
    return;
  }
  const client = await (await pool()).connect();
  try {
    await client.query('begin');
    for (const [t, p] of list) await client.query(t, p || []);
    await client.query('commit');
  } catch (e) {
    await client.query('rollback'); throw e;
  } finally { client.release(); }
}

export async function close() { if (pgPool) await pgPool.end(); }
