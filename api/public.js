/* GET  /api/public            -> settings, hours, menu, options and events for the website
 * POST /api/public?r=promo     -> checks a promo code { code } */
import { route, send, fail, text } from '../lib/http.js';
import { publicContent } from '../lib/content.js';
import { q } from '../lib/db.js';
import seed from '../lib/seed.js';

export default route(async (req, res) => {
  if (req.method === 'GET') {
    let data;
    try { data = await publicContent(); } catch (e) {
      if (e.code !== '42P01') throw e;
      // Tables not created yet (setup not done): show the starting menu with ordering paused.
      const { promos, ...rest } = seed;
      data = { ...rest, settings: { ...seed.settings, orderingOpen: false, announcement: 'Opening soon' } };
    }
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=30');
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify(data));
  }
  if (req.method === 'POST' && req.query.r === 'promo') {
    const code = text(req.body.code, 30).toUpperCase();
    const rows = await q('select code, type, value from promos where code = $1 and active', [code]);
    if (!rows.length) fail(404, 'That code isn’t valid');
    return send(res, 200, rows[0]);
  }
  fail(405, 'Method not allowed');
});
