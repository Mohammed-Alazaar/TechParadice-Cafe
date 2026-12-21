/* Customer accounts and rewards.
 * GET  /api/account                 -> the signed-in customer, their orders and points
 * POST /api/account?r=register      { name, email, phone?, password }
 * POST /api/account?r=login         { email, password }
 * POST /api/account?r=logout */
import { route, send, fail, text, email, password, hash, checkHash, startSession, endSession, readSession, guardAttempts, noteFailure, clearFailures } from '../lib/http.js';
import { orderRow } from '../lib/orders.js';
import { q } from '../lib/db.js';

const COOKIE = 'cafe_customer';

async function profile(cid) {
  const [c] = await q('select id, email, name, phone from customers where id = $1', [cid]);
  if (!c) return null;
  const orders = (await q(`select * from orders where customer_id = $1 order by created_at desc limit 50`, [cid])).map((r) => orderRow(r, false));
  const [{ spent }] = await q(`select coalesce(sum(total), 0) as spent from orders where customer_id = $1 and status <> 'Cancelled'`, [cid]);
  return { customer: { email: c.email, name: c.name, phone: c.phone }, orders, points: Math.floor(Number(spent) * 10) };
}

export default route(async (req, res) => {
  const r = req.query.r;
  if (req.method === 'GET') {
    const s = await readSession(req, COOKIE);
    const p = s && (await profile(s.cid));
    if (!p) return send(res, 200, { customer: null });
    return send(res, 200, p);
  }
  if (req.method !== 'POST') fail(405, 'Method not allowed');
  const b = req.body || {};

  if (r === 'logout') { endSession(res, COOKIE); return send(res, 200, { ok: true }); }

  if (r === 'register') {
    const mail = email(b.email);
    const pw = password(b.password);
    const name = text(b.name, 80, true, 'Name');
    const exists = await q('select 1 from customers where email = $1', [mail]);
    if (exists.length) fail(409, 'There is already an account with this email. Please sign in.');
    const [c] = await q('insert into customers (email, name, phone, password_hash) values ($1,$2,$3,$4) returning id', [mail, name, text(b.phone, 40), await hash(pw)]);
    await startSession(res, COOKIE, { cid: Number(c.id) }, 60);
    return send(res, 201, await profile(c.id));
  }

  if (r === 'login') {
    const mail = email(b.email);
    const key = 'customer:' + mail;
    await guardAttempts(key);
    const [c] = await q('select id, password_hash from customers where email = $1', [mail]);
    if (!(await checkHash(b.password, c?.password_hash)) || !c) { await noteFailure(key); fail(401, 'That email and password don’t match'); }
    await clearFailures(key);
    await startSession(res, COOKIE, { cid: Number(c.id) }, 60);
    return send(res, 200, await profile(c.id));
  }
  fail(404, 'Not found');
});
