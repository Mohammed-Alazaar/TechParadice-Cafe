/* POST /api/forms  { form: 'bookings' | 'messages', kind?, ...fields }
 * Saves table/event/catering requests, contact messages and job applications. */
import { route, send, fail, text, email } from '../lib/http.js';
import { q } from '../lib/db.js';

export default route(async (req, res) => {
  if (req.method !== 'POST') fail(405, 'Method not allowed');
  const b = req.body || {};
  if (b.website) return send(res, 200, { ok: true }); // honeypot

  if (b.form === 'bookings') {
    await q(
      'insert into bookings (what, date, time, people, name, email, phone, notes) values ($1,$2,$3,$4,$5,$6,$7,$8)',
      [text(b.what, 120, true, 'Request'), text(b.date, 20, true, 'Date'), text(b.time, 10, true, 'Time'), text(b.people, 6, true, 'People'),
        text(b.name, 80, true, 'Name'), email(b.email), text(b.phone, 40, true, 'Phone'), text(b.notes, 1000)]
    );
    return send(res, 201, { ok: true });
  }
  if (b.form === 'messages') {
    const kind = b.kind === 'Job application' ? 'Job application' : 'Message';
    await q(
      'insert into messages (kind, name, email, topic, message) values ($1,$2,$3,$4,$5)',
      [kind, text(b.name, 80, true, 'Name'), email(b.email), text(b.topic, 80), text(b.message, 4000, true, 'Message')]
    );
    return send(res, 201, { ok: true });
  }
  fail(400, 'Unknown form');
});
