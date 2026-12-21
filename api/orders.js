/* POST /api/orders              -> places an order (pay at pickup). Prices are checked on the server.
 * GET  /api/orders?id=…&t=…     -> order status for the tracking page */
import { route, send, fail, text, email, randomToken, readSession } from '../lib/http.js';
import { getKV, getMenu } from '../lib/content.js';
import { priceOrder, newOrderId, orderRow, openNow } from '../lib/orders.js';
import { q } from '../lib/db.js';

export default route(async (req, res) => {
  if (req.method === 'GET') {
    const id = text(req.query.id, 12); const token = text(req.query.t, 80);
    const rows = await q('select * from orders where id = $1 and token = $2', [id, token]);
    if (!rows.length) fail(404, 'We couldn’t find that order');
    return send(res, 200, orderRow(rows[0], false));
  }
  if (req.method !== 'POST') fail(405, 'Method not allowed');

  const b = req.body || {};
  if (b.website) return send(res, 200, { id: 'A0', token: '' }); // honeypot: bots fill hidden fields
  const [{ settings, hours, options }, menu] = await Promise.all([getKV(), getMenu()]);
  if (!settings.orderingOpen) fail(409, 'Online ordering is paused right now. Please order at the counter.');

  const types = ['Pickup', 'Dine-in', ...(settings.deliveryEnabled ? ['Delivery'] : [])];
  const type = types.includes(b.type) ? b.type : fail(400, 'Please choose pickup or dine-in');
  const time = text(b.time, 30) || 'As soon as possible';
  if (!/^(As soon as possible|\d{2}:\d{2})$/.test(time)) fail(400, 'Please choose a time');
  if (!openNow(settings, hours) && time === 'As soon as possible') fail(409, 'We’re closed right now. Please choose a later time or visit us during opening hours.');

  const name = text(b.name, 80, true, 'Name');
  const phone = text(b.phone, 40, true, 'Phone');
  let mail = email(b.email, false);
  const address = type === 'Delivery' ? text(b.address, 240, true, 'Delivery address') : '';
  const table = type === 'Dine-in' ? text(b.table, 10) : '';
  const notes = text(b.notes, 500);

  let promo = null;
  if (b.promo) {
    const rows = await q('select code, type, value from promos where code = $1 and active', [text(b.promo, 30).toUpperCase()]);
    promo = rows[0] || null;
  }
  const priced = priceOrder({ lines: b.items, menu, options, settings, promo, type });

  const me = await readSession(req, 'cafe_customer');
  if (me && !mail) mail = (await q('select email from customers where id = $1', [me.cid]))[0]?.email || '';
  const token = randomToken(16);
  for (let attempt = 0; attempt < 5; attempt++) {
    const id = newOrderId();
    try {
      await q(
        `insert into orders (id, token, type, pickup_time, table_no, address, customer_id, name, phone, email, notes, items, sub, disc, del, tax, total, promo)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
        [id, token, type, time, table, address, me?.cid || null, name, phone, mail, notes, JSON.stringify(priced.items), priced.sub, priced.disc, priced.del, priced.tax, priced.total, promo?.code || '']
      );
      return send(res, 201, { id, token, total: priced.total });
    } catch (e) {
      if (e.code !== '23505') throw e; // try a new id if this one is taken
    }
  }
  fail(500, 'Could not save the order');
});
