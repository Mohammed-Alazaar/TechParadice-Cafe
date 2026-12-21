/* Reads and writes the cafe's public content (settings, hours, menu, events). */
import { q, tx } from './db.js';
import { SCHEMA } from './schema.js';
import seed from './seed.js';

const KV_KEYS = ['settings', 'hours', 'categories', 'options'];

const menuRow = (r) => ({ id: r.id, cat: r.cat, name: r.name, price: r.price, desc: r.descr, tags: r.tags || [], img: r.img, featured: r.featured, available: r.available, options: r.options });
const eventRow = (r) => ({ id: r.id, title: r.title, date: r.date, time: r.time, desc: r.descr, seats: r.seats });

export async function getKV() {
  const rows = await q('select key, value from kv where key = any($1)', [KV_KEYS]);
  const out = {};
  for (const k of KV_KEYS) out[k] = rows.find((r) => r.key === k)?.value ?? seed[k];
  out.settings = { ...seed.settings, ...out.settings };
  return out;
}
export async function getMenu() { return (await q('select * from menu_items order by sort, name')).map(menuRow); }
export async function getEvents() { return (await q('select * from events order by sort, title')).map(eventRow); }

export async function publicContent() {
  const [kv, menu, events] = await Promise.all([getKV(), getMenu(), getEvents()]);
  return { ...kv, menu, events };
}

export const setKV = (key, value) => q(
  'insert into kv (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()',
  [key, JSON.stringify(value)]
);

export function menuWrites(list) {
  const ids = list.map((m) => String(m.id));
  return [
    ['delete from menu_items where not (id = any($1))', [ids]],
    ...list.map((m, i) => [
      `insert into menu_items (id, cat, name, price, descr, tags, img, featured, available, options, sort, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now())
       on conflict (id) do update set cat=$2, name=$3, price=$4, descr=$5, tags=$6, img=$7, featured=$8, available=$9, options=$10, sort=$11, updated_at=now()`,
      [String(m.id).slice(0, 80), String(m.cat || '').slice(0, 60), String(m.name || 'Item').slice(0, 120), Math.max(0, Number(m.price) || 0), String(m.desc || '').slice(0, 500),
        JSON.stringify((m.tags || []).map((t) => String(t).slice(0, 40)).slice(0, 8)), String(m.img || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 80), !!m.featured, m.available !== false,
        String(m.options || '').replace(/[^a-z,]/g, '').slice(0, 60), i]
    ])
  ];
}
export function eventWrites(list) {
  const ids = list.map((e) => String(e.id));
  return [
    ['delete from events where not (id = any($1))', [ids]],
    ...list.map((e, i) => [
      `insert into events (id, title, date, time, descr, seats, sort) values ($1,$2,$3,$4,$5,$6,$7)
       on conflict (id) do update set title=$2, date=$3, time=$4, descr=$5, seats=$6, sort=$7`,
      [String(e.id).slice(0, 80), String(e.title || '').slice(0, 160), String(e.date || '').slice(0, 40), String(e.time || '').slice(0, 20), String(e.desc || '').slice(0, 800), parseInt(e.seats, 10) || 0, i]
    ])
  ];
}
export function promoWrites(list) {
  const codes = list.map((p) => String(p.code).toUpperCase());
  return [
    ['delete from promos where not (code = any($1))', [codes]],
    ...list.map((p) => [
      `insert into promos (code, type, value, active, note) values ($1,$2,$3,$4,$5)
       on conflict (code) do update set type=$2, value=$3, active=$4, note=$5`,
      [String(p.code).toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30), p.type === 'amount' ? 'amount' : 'percent', Math.max(0, Number(p.value) || 0), !!p.active, String(p.note || '').slice(0, 200)]
    ])
  ];
}

/** Creates the tables and, on an empty database, adds the starting menu and content. */
export async function migrate() {
  for (const stmt of SCHEMA) await q(stmt);
  const [{ n }] = await q('select count(*)::int as n from kv');
  if (n === 0) {
    await tx([
      ...KV_KEYS.map((k) => ['insert into kv (key, value) values ($1, $2) on conflict do nothing', [k, JSON.stringify(seed[k])]]),
      ...menuWrites(seed.menu),
      ...eventWrites(seed.events),
      ...promoWrites(seed.promos)
    ]);
    return { seeded: true };
  }
  return { seeded: false };
}
