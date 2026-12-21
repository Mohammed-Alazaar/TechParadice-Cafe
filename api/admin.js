/* Staff dashboard API. Every call checks the signed-in staff member and their role.
 *
 * GET    /api/admin?r=me                 -> who is signed in (or { setup: true } on a fresh database)
 * POST   /api/admin?r=setup              { token, name, email, password }  first-time setup: tables + owner account
 * POST   /api/admin?r=login              { email, password }
 * POST   /api/admin?r=logout
 * GET    /api/admin?r=all                -> everything the dashboard shows, filtered by role
 * GET    /api/admin?r=poll&since=ISO     -> new and today's orders, new messages and bookings
 * PUT    /api/admin?r=menu|events|promos|hours|categories|settings   { value }
 * PATCH  /api/admin?r=order|booking|message { id, status }
 * PATCH  /api/admin?r=ordering           { open }
 * POST   /api/admin?r=staff              { name, email, role, password }
 * PATCH  /api/admin?r=staff              { id, name?, role?, active?, password? }
 * DELETE /api/admin?r=staff&id=…
 * PATCH  /api/admin?r=password           { current, password }   change your own password */
import crypto from 'node:crypto';
import { route, send, fail, text, email, password, hash, checkSecret, checkHash, startSession, endSession, readSession, guardAttempts, noteFailure, clearFailures } from '../lib/http.js';
import { getKV, getMenu, getEvents, setKV, menuWrites, eventWrites, promoWrites, migrate } from '../lib/content.js';
import { orderRow } from '../lib/orders.js';
import { q, tx } from '../lib/db.js';

const COOKIE = 'cafe_staff';
const ROLES = ['Owner', 'Manager', 'Barista'];
const MANAGERS = ['Owner', 'Manager'];
const OWNER_SETTINGS = ['currency', 'taxRate', 'pickupMinutes', 'deliveryEnabled', 'deliveryFee', 'timeZone'];
const staffRow = (s) => ({ id: Number(s.id), name: s.name, email: s.email, role: s.role, active: s.active });

async function tablesExist() {
  const [{ t }] = await q(`select to_regclass('public.staff') is not null as t`);
  return t;
}

async function whoAmI(req) {
  const s = await readSession(req, COOKIE);
  if (!s) return null;
  const [me] = await q('select * from staff where id = $1 and active', [s.sid]);
  return me ? staffRow(me) : null;
}
function allow(me, roles) { if (!roles.includes(me.role)) fail(403, 'Your role can’t do this. Ask the owner.'); }

function safeEqual(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

async function customers() {
  return q(`
    select coalesce(c.email, o.email) as email, coalesce(nullif(c.name, ''), o.name, '') as name, coalesce(nullif(c.phone, ''), o.phone, '') as phone,
           coalesce(o.orders, 0)::int as orders, coalesce(o.spent, 0) as spent, least(c.created_at, o.first) as joined, (c.id is not null) as member
    from customers c
    full outer join (
      select lower(email) as email, max(name) as name, max(phone) as phone, count(*) as orders, sum(total) as spent, min(created_at) as first
      from orders where email <> '' and status <> 'Cancelled' group by lower(email)
    ) o on o.email = c.email
    order by spent desc nulls last limit 5000`);
}
const bookingRow = (b) => ({ ...b, id: Number(b.id), at: b.created_at });
const messageRow = (m) => ({ ...m, id: Number(m.id), at: m.created_at });

export default route(async (req, res) => {
  const r = req.query.r;

  /* ---------- Before sign-in ---------- */
  if (req.method === 'GET' && r === 'me') {
    if (!(await tablesExist()) || (await q('select count(*)::int as n from staff'))[0].n === 0) return send(res, 200, { setup: true });
    const me = await whoAmI(req);
    return send(res, 200, { me: me || null });
  }

  if (req.method === 'POST' && r === 'setup') {
    const expected = process.env.SETUP_TOKEN;
    if (!expected) fail(403, 'Add SETUP_TOKEN to your environment variables first');
    if (!safeEqual(text(req.body.token, 200), expected)) fail(403, 'The setup code is wrong');
    checkSecret();
    await migrate();
    const [{ n }] = await q('select count(*)::int as n from staff');
    if (n > 0) fail(409, 'Setup is already done. Please sign in.');
    const [s] = await q('insert into staff (name, email, role, password_hash) values ($1,$2,$3,$4) returning *',
      [text(req.body.name, 80, true, 'Name'), email(req.body.email), 'Owner', await hash(password(req.body.password))]);
    await startSession(res, COOKIE, { sid: Number(s.id) }, 14);
    return send(res, 201, { me: staffRow(s) });
  }

  if (req.method === 'POST' && r === 'login') {
    checkSecret();
    const mail = email(req.body.email);
    const key = 'staff:' + mail;
    await guardAttempts(key);
    const [s] = await q('select * from staff where email = $1 and active', [mail]);
    if (!s || !(await checkHash(req.body.password, s.password_hash))) { await noteFailure(key); fail(401, 'That email and password don’t match'); }
    await clearFailures(key);
    await startSession(res, COOKIE, { sid: Number(s.id) }, 14);
    return send(res, 200, { me: staffRow(s) });
  }

  if (req.method === 'POST' && r === 'logout') { endSession(res, COOKIE); return send(res, 200, { ok: true }); }

  /* ---------- Signed-in only ---------- */
  const me = await whoAmI(req);
  if (!me) fail(401, 'Please sign in again');
  const isManager = MANAGERS.includes(me.role);

  if (req.method === 'GET' && r === 'all') {
    const [kv, menu, events] = await Promise.all([getKV(), getMenu(), getEvents()]);
    const orders = (await q(`select * from orders where created_at > now() - interval '60 days' order by created_at desc limit 5000`)).map((o) => orderRow(o));
    const out = { me, ...kv, menu, events, orders, promos: [], bookings: [], messages: [], customers: [], staff: [] };
    if (isManager) {
      out.promos = await q('select code, type, value, active, note from promos order by code');
      out.bookings = (await q('select * from bookings order by created_at desc limit 1000')).map(bookingRow);
      out.messages = (await q('select * from messages order by created_at desc limit 1000')).map(messageRow);
      out.customers = await customers();
    }
    if (me.role === 'Owner') out.staff = (await q('select * from staff order by created_at')).map(staffRow);
    return send(res, 200, out);
  }

  if (req.method === 'GET' && r === 'poll') {
    const since = new Date(req.query.since || Date.now() - 86400000);
    if (isNaN(since)) fail(400, 'Bad date');
    const orders = (await q(`select * from orders where created_at > $1 or created_at > now() - interval '1 day' order by created_at desc limit 1000`, [since])).map((o) => orderRow(o));
    const out = { orders, bookings: [], messages: [], settings: (await getKV()).settings };
    if (isManager) {
      out.bookings = (await q('select * from bookings where created_at > $1 order by created_at desc', [since])).map(bookingRow);
      out.messages = (await q('select * from messages where created_at > $1 order by created_at desc', [since])).map(messageRow);
    }
    return send(res, 200, out);
  }

  if (req.method === 'PUT') {
    const value = req.body.value;
    if (r === 'menu') { allow(me, MANAGERS); if (!Array.isArray(value)) fail(400, 'Bad menu'); await tx(menuWrites(value)); }
    else if (r === 'events') { allow(me, MANAGERS); if (!Array.isArray(value)) fail(400, 'Bad events'); await tx(eventWrites(value)); }
    else if (r === 'promos') { allow(me, MANAGERS); if (!Array.isArray(value)) fail(400, 'Bad promos'); await tx(promoWrites(value)); }
    else if (r === 'categories') { allow(me, MANAGERS); await setKV('categories', (value || []).map((c) => text(c, 40)).filter(Boolean).slice(0, 30)); }
    else if (r === 'hours') {
      allow(me, MANAGERS);
      if (!Array.isArray(value) || value.length !== 7) fail(400, 'Bad hours');
      await setKV('hours', value.map((h) => ({ day: text(h.day, 12), open: text(h.open, 5), close: text(h.close, 5), closed: !!h.closed })));
    } else if (r === 'settings') {
      allow(me, MANAGERS);
      const cur = (await getKV()).settings;
      const next = { ...cur };
      for (const [k, v] of Object.entries(value || {})) {
        if (!(k in cur)) continue;
        if (OWNER_SETTINGS.includes(k) && me.role !== 'Owner') continue;
        next[k] = typeof cur[k] === 'number' ? Number(v) || 0 : typeof cur[k] === 'boolean' ? !!v : text(v, 300);
      }
      await setKV('settings', next);
      return send(res, 200, { settings: next });
    } else fail(404, 'Not found');
    return send(res, 200, { ok: true });
  }

  if (req.method === 'PATCH' && r === 'ordering') {
    const s = (await getKV()).settings;
    await setKV('settings', { ...s, orderingOpen: !!req.body.open });
    return send(res, 200, { ok: true });
  }
  if (req.method === 'PATCH' && r === 'order') {
    const status = req.body.status;
    if (!['New', 'Preparing', 'Ready', 'Collected', 'Cancelled'].includes(status)) fail(400, 'Bad status');
    const rows = await q('update orders set status = $2 where id = $1 returning id', [text(req.body.id, 12), status]);
    if (!rows.length) fail(404, 'Order not found');
    return send(res, 200, { ok: true });
  }
  if (req.method === 'PATCH' && (r === 'booking' || r === 'message')) {
    allow(me, MANAGERS);
    const table = r === 'booking' ? 'bookings' : 'messages';
    await q(`update ${table} set status = $2 where id = $1`, [Number(req.body.id), text(req.body.status, 20, true, 'Status')]);
    return send(res, 200, { ok: true });
  }

  if (req.method === 'PATCH' && r === 'password') {
    const [row] = await q('select password_hash from staff where id = $1', [me.id]);
    if (!(await checkHash(req.body.current, row.password_hash))) fail(401, 'Your current password is wrong');
    await q('update staff set password_hash = $2 where id = $1', [me.id, await hash(password(req.body.password))]);
    return send(res, 200, { ok: true });
  }

  if (r === 'staff') {
    allow(me, ['Owner']);
    if (req.method === 'POST') {
      const role = ROLES.includes(req.body.role) ? req.body.role : 'Barista';
      const mail = email(req.body.email);
      if ((await q('select 1 from staff where email = $1', [mail])).length) fail(409, 'Someone already uses this email');
      const [s] = await q('insert into staff (name, email, role, password_hash) values ($1,$2,$3,$4) returning *',
        [text(req.body.name, 80, true, 'Name'), mail, role, await hash(password(req.body.password))]);
      return send(res, 201, { staff: staffRow(s) });
    }
    if (req.method === 'PATCH') {
      const id = Number(req.body.id);
      const [s] = await q('select * from staff where id = $1', [id]);
      if (!s) fail(404, 'Not found');
      const role = req.body.role && ROLES.includes(req.body.role) ? req.body.role : s.role;
      const active = req.body.active === undefined ? s.active : !!req.body.active;
      if (id === me.id && (role !== 'Owner' || !active)) fail(400, 'You can’t remove your own owner access');
      const pw = req.body.password ? await hash(password(req.body.password)) : s.password_hash;
      const [u] = await q('update staff set name = $2, role = $3, active = $4, password_hash = $5 where id = $1 returning *',
        [id, text(req.body.name ?? s.name, 80, true, 'Name'), role, active, pw]);
      return send(res, 200, { staff: staffRow(u) });
    }
    if (req.method === 'DELETE') {
      const id = Number(req.query.id);
      if (id === me.id) fail(400, 'You can’t remove yourself');
      await q('delete from staff where id = $1', [id]);
      return send(res, 200, { ok: true });
    }
  }
  fail(404, 'Not found');
});
