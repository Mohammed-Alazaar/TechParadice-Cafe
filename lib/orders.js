/* Order rules shared by the API: prices are always worked out on the server. */
import crypto from 'node:crypto';
import { fail } from './http.js';

const round = (n) => Math.round(n * 100) / 100;

export function orderRow(r, full = true) {
  const o = {
    id: r.id, createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at, status: r.status, type: r.type,
    time: r.pickup_time, table: r.table_no, items: r.items, sub: r.sub, disc: r.disc, del: r.del, tax: r.tax, total: r.total, promo: r.promo
  };
  if (full) Object.assign(o, { address: r.address, notes: r.notes, customer: { name: r.name, phone: r.phone, email: r.email } });
  return o;
}

export function newOrderId() {
  const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let s = 'A';
  for (const b of crypto.randomBytes(5)) s += abc[b % abc.length];
  return s;
}

/** Local time in the cafe's time zone: { day: 'Monday', minutes: 545 }. */
export function cafeNow(timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: timeZone || 'UTC', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: parts.weekday, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}
const toMin = (t) => { const [a, b] = String(t).split(':').map(Number); return a * 60 + (b || 0); };

/** Checks the basket against the live menu and returns priced lines and totals. */
export function priceOrder({ lines, menu, options, settings, promo, type }) {
  if (!Array.isArray(lines) || !lines.length) fail(400, 'Your order is empty');
  if (lines.length > 40) fail(400, 'That order is too large. Please call us.');
  const items = lines.map((l) => {
    const m = menu.find((x) => x.id === l.id);
    if (!m) fail(400, 'An item in your order is no longer on the menu. Please refresh.');
    if (!m.available) fail(409, `${m.name} just sold out. Please remove it and try again.`);
    const qty = Math.trunc(Number(l.qty));
    if (!(qty >= 1 && qty <= 50)) fail(400, 'Please check the quantities');
    let unit = Number(m.price);
    const chosen = [];
    const allowed = (m.options || '').split(',').filter(Boolean);
    const sel = l.sel && typeof l.sel === 'object' ? l.sel : {};
    for (const g of allowed) {
      const group = options[g]; if (!group) continue;
      const i = Math.trunc(Number(sel[g] || 0));
      const c = group.choices[i] || group.choices[0];
      unit += Number(c[1]) || 0;
      if (i > 0 && group.choices[i]) chosen.push(g === 'shot' ? 'Extra shot' : c[0]);
    }
    return { id: m.id, name: m.name, img: m.img, qty, unit: round(unit), opts: chosen.join(', '), sel: Object.fromEntries(allowed.map((g) => [g, Math.trunc(Number(sel[g] || 0))])) };
  });
  const sub = round(items.reduce((a, l) => a + l.unit * l.qty, 0));
  const disc = promo ? round(promo.type === 'percent' ? (sub * Number(promo.value)) / 100 : Math.min(sub, Number(promo.value))) : 0;
  const del = type === 'Delivery' ? round(Number(settings.deliveryFee) || 0) : 0;
  const tax = round((sub - disc) * ((Number(settings.taxRate) || 0) / 100));
  const total = round(sub - disc + del + tax);
  return { items, sub, disc, del, tax, total };
}

/** Is the cafe open for an "as soon as possible" order right now? */
export function openNow(settings, hours) {
  const now = cafeNow(settings.timeZone);
  const h = hours.find((x) => x.day === now.day);
  if (!h || h.closed) return false;
  return now.minutes >= toMin(h.open) && now.minutes < toMin(h.close);
}
