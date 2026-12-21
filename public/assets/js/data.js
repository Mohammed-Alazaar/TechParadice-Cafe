/* Cafe data layer.
 * Live mode: when the site runs on Vercel with the /api routes and a database, all data
 * comes from and goes to the server (Cafe.api). Demo mode: when there is no API (for
 * example a static preview), everything is kept in this browser so the site still works.
 * Pages wait for `Cafe.ready` before they render.
 */
(function () {
  // Browser storage, with an in-memory fallback where storage is blocked (private mode, embedded previews).
  function safe(kind) {
    try { const st = window[kind]; st.setItem('__t', '1'); st.removeItem('__t'); return st; }
    catch (e) { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
  }
  const ls = safe('localStorage');
  const ss = safe('sessionStorage');
  const DEFAULTS = {
    settings: {
      name: 'Paradice Café',
      tagline: 'Specialty coffee, fresh bakes and a warm place to land.',
      currency: '$',
      taxRate: 0,
      phone: '[PHONE]',
      email: '[EMAIL]',
      address: '[STREET ADDRESS]',
      city: '[CITY]',
      instagram: '#',
      pickupMinutes: 10,
      orderingOpen: true,
      announcement: 'Order ahead and skip the line',
      deliveryFee: 3,
      deliveryEnabled: false,
      timeZone: 'Europe/Istanbul'
    },
    hours: [
      { day: 'Monday', open: '07:00', close: '19:00', closed: false },
      { day: 'Tuesday', open: '07:00', close: '19:00', closed: false },
      { day: 'Wednesday', open: '07:00', close: '19:00', closed: false },
      { day: 'Thursday', open: '07:00', close: '19:00', closed: false },
      { day: 'Friday', open: '07:00', close: '21:00', closed: false },
      { day: 'Saturday', open: '08:00', close: '21:00', closed: false },
      { day: 'Sunday', open: '08:00', close: '18:00', closed: false }
    ],
    categories: ['Coffee', 'Tea', 'Food', 'Sweets'],
    menu: [
      { id: 'signature-latte', cat: 'Coffee', name: 'Signature Latte', price: 5.5, desc: 'Double espresso, steamed milk and house caramel.', tags: ['Best seller'], img: 'latte', featured: true, available: true, options: 'milk,size,shot' },
      { id: 'flat-white', cat: 'Coffee', name: 'Flat White', price: 4.5, desc: 'Ristretto shots with a thin, velvety layer of milk.', tags: [], img: 'flat-white', featured: true, available: true, options: 'milk,shot' },
      { id: 'espresso', cat: 'Coffee', name: 'Espresso', price: 3, desc: 'Our house blend: cocoa, dark cherry, a long sweet finish.', tags: ['Vegan'], img: 'espresso', featured: false, available: true, options: 'shot' },
      { id: 'cappuccino', cat: 'Coffee', name: 'Cappuccino', price: 4.5, desc: 'Equal parts espresso, milk and soft foam.', tags: [], img: 'cappuccino', featured: false, available: true, options: 'milk,size,shot' },
      { id: 'pour-over', cat: 'Coffee', name: 'Pour-over', price: 5, desc: 'Single-origin beans, brewed by hand to order.', tags: ['Rotating origin'], img: 'pour-over', featured: false, available: true, options: '' },
      { id: 'cold-brew', cat: 'Coffee', name: 'Cold Brew', price: 5, desc: 'Steeped for 18 hours. Smooth, low in acid.', tags: ['Vegan'], img: 'cold-brew', featured: true, available: true, options: 'milk,size' },
      { id: 'matcha-latte', cat: 'Tea', name: 'Matcha Latte', price: 5.5, desc: 'Ceremonial matcha whisked with milk.', tags: [], img: 'matcha', featured: false, available: true, options: 'milk,size' },
      { id: 'chai-latte', cat: 'Tea', name: 'Chai Latte', price: 5, desc: 'House-spiced chai with steamed milk.', tags: [], img: 'chai-latte', featured: false, available: true, options: 'milk,size' },
      { id: 'loose-leaf', cat: 'Tea', name: 'Loose-leaf Tea', price: 4, desc: 'Ask for this week’s green, black and herbal teas.', tags: ['Vegan'], img: 'loose-leaf', featured: false, available: true, options: '' },
      { id: 'croissant', cat: 'Food', name: 'Butter Croissant', price: 3.5, desc: 'Laminated by hand and baked every morning.', tags: ['Baked today'], img: 'croissant', featured: true, available: true, options: '' },
      { id: 'avocado-toast', cat: 'Food', name: 'Avocado Toast', price: 9, desc: 'Sourdough, smashed avocado, chili and lemon.', tags: ['Vegan'], img: 'avocado-toast', featured: false, available: true, options: '' },
      { id: 'brunch-plate', cat: 'Food', name: 'Brunch Plate', price: 13, desc: 'Eggs your way, greens, toast and house jam.', tags: ['Until 2 PM'], img: 'brunch-plate', featured: false, available: true, options: '' },
      { id: 'banana-bread', cat: 'Food', name: 'Banana Bread', price: 4, desc: 'A warm slice with salted butter.', tags: ['Contains nuts'], img: 'banana-bread', featured: false, available: true, options: '' },
      { id: 'cinnamon-roll', cat: 'Sweets', name: 'Cinnamon Roll', price: 4.5, desc: 'Soft and sticky, with cream cheese icing.', tags: ['Baked today'], img: 'cinnamon-roll', featured: false, available: true, options: '' },
      { id: 'basque-cheesecake', cat: 'Sweets', name: 'Basque Cheesecake', price: 6, desc: 'Burnt top, creamy centre.', tags: ['Gluten-free'], img: 'cheesecake', featured: false, available: true, options: '' },
      { id: 'cookie', cat: 'Sweets', name: 'Chocolate Cookie', price: 3, desc: 'Dark chocolate chunks and sea salt.', tags: [], img: 'cookie', featured: false, available: true, options: '' }
    ],
    options: {
      milk: { label: 'Milk', choices: [['Whole', 0], ['Oat', 0.6], ['Almond', 0.6], ['Lactose-free', 0.4]] },
      size: { label: 'Size', choices: [['Regular', 0], ['Large', 0.8]] },
      shot: { label: 'Extra shot', choices: [['No', 0], ['Yes', 0.9]] }
    },
    promos: [
      { code: 'WELCOME10', type: 'percent', value: 10, active: true, note: 'First order' }
    ],
    events: [
      { id: 'cupping', title: 'Coffee cupping evening', date: '[DATE]', time: '18:30', desc: 'Taste four single origins side by side with our roaster.', seats: 12 },
      { id: 'latte-art', title: 'Latte art for beginners', date: '[DATE]', time: '10:00', desc: 'A hands-on class at the bar. Milk, cups and pastries included.', seats: 6 }
    ],
    orders: [],
    bookings: [],
    messages: [],
    customers: [],
    staff: [
      { id: 1, name: 'Owner', email: 'owner@example.com', role: 'Owner', active: true },
      { id: 2, name: 'Manager', email: 'manager@example.com', role: 'Manager', active: true },
      { id: 3, name: 'Barista', email: 'barista@example.com', role: 'Barista', active: true }
    ]
  };

  const KEY = 'cafe-data-v2';
  let live = false;
  function load() {
    if (live) return structuredClone(DEFAULTS);
    try {
      const saved = JSON.parse(ls.getItem(KEY) || 'null');
      if (saved) return Object.assign(structuredClone(DEFAULTS), saved);
    } catch (e) { /* fall back to defaults */ }
    return structuredClone(DEFAULTS);
  }
  let data = load();
  const emit = (key) => window.dispatchEvent(new CustomEvent('cafe:change', { detail: key }));

  /* In live mode the store is an in-memory copy of what the server sent; saving goes through Cafe.api. */
  const store = {
    get(key) { return data[key]; },
    set(key, value) { data[key] = value; if (!live) ls.setItem(KEY, JSON.stringify(data)); emit(key); },
    merge(obj) { Object.assign(data, obj); emit('*'); },
    reset() { ls.removeItem(KEY); data = load(); emit('*'); },
    reload() { if (!live) data = load(); }
  };
  window.addEventListener('storage', (e) => { if (!live && e.key === KEY) { data = load(); emit('*'); } });

  /* ---------- Server calls ---------- */
  async function call(method, path, body) {
    const res = await fetch('/api/' + path, {
      method, credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    let json = {};
    try { json = await res.json(); } catch (e) { /* empty reply */ }
    if (!res.ok) { const err = new Error(json.error || 'Something went wrong. Please try again.'); err.status = res.status; err.data = json; throw err; }
    return json;
  }

  const round = (n) => Math.round(n * 100) / 100;
  const demoId = () => 'A' + String(Date.now()).slice(-5);

  /* Each function works against the server in live mode and against this browser in demo mode. */
  const api = {
    async checkPromo(code) {
      code = String(code || '').trim().toUpperCase();
      if (live) return call('POST', 'public?r=promo', { code });
      const p = store.get('promos').find((x) => x.active && x.code === code);
      if (!p) throw new Error('That code isn’t valid');
      return p;
    },
    async placeOrder(o) {
      if (live) return call('POST', 'orders', o);
      const s = store.get('settings');
      const items = o.items.map((l) => ({ ...l }));
      const sub = round(items.reduce((a, l) => a + l.unit * l.qty, 0));
      const promo = o.promo ? store.get('promos').find((p) => p.active && p.code === o.promo) : null;
      const disc = promo ? round(promo.type === 'percent' ? sub * promo.value / 100 : Math.min(sub, promo.value)) : 0;
      const del = o.type === 'Delivery' ? s.deliveryFee : 0;
      const tax = round((sub - disc) * (s.taxRate / 100));
      const order = { id: demoId(), token: 'demo', createdAt: new Date().toISOString(), status: 'New', type: o.type, time: o.time, table: o.table || '', address: o.address || '', customer: { name: o.name, phone: o.phone, email: (o.email || '').toLowerCase() }, notes: o.notes || '', items, sub, disc, del, tax, total: round(sub - disc + del + tax), promo: promo?.code || '' };
      store.set('orders', [order, ...store.get('orders')]);
      if (order.customer.email) {
        const cs = store.get('customers'); const c = cs.find((x) => x.email === order.customer.email);
        if (c) { c.orders += 1; c.spent += order.total; } else cs.push({ name: o.name, email: order.customer.email, phone: o.phone, orders: 1, spent: order.total, joined: order.createdAt });
        store.set('customers', cs);
      }
      return { id: order.id, token: 'demo' };
    },
    async trackOrder(id, token) {
      if (live) return call('GET', `orders?id=${encodeURIComponent(id)}&t=${encodeURIComponent(token)}`);
      store.reload();
      const o = store.get('orders').find((x) => x.id === id);
      if (!o) throw new Error('We couldn’t find that order');
      return o;
    },
    async submitForm(form, fields) {
      if (live) return call('POST', 'forms', { form, ...fields });
      store.set(form, [{ id: Date.now(), at: new Date().toISOString(), status: 'New', ...fields }, ...(store.get(form) || [])]);
      return { ok: true };
    },
    account: {
      async me() {
        if (live) { const r = await call('GET', 'account'); return r.customer ? r : null; }
        const email = ls.getItem('cafe-me'); if (!email) return null;
        const orders = store.get('orders').filter((o) => o.customer.email === email);
        return { customer: { email, name: '' }, orders, points: Math.floor(orders.filter((o) => o.status !== 'Cancelled').reduce((a, o) => a + o.total, 0) * 10) };
      },
      async login(body) { if (live) return call('POST', 'account?r=login', body); ls.setItem('cafe-me', String(body.email).trim().toLowerCase()); return api.account.me(); },
      async register(body) { if (live) return call('POST', 'account?r=register', body); return api.account.login(body); },
      async logout() { if (live) return call('POST', 'account?r=logout', {}); ls.removeItem('cafe-me'); }
    },
    admin: {
      async me() {
        if (live) return call('GET', 'admin?r=me');
        const s = ss.getItem('cafe-staff'); return { me: s ? JSON.parse(s) : null };
      },
      async login(body) {
        if (live) return call('POST', 'admin?r=login', body);
        const who = store.get('staff').find((s) => s.email.toLowerCase() === String(body.email).trim().toLowerCase());
        if (!who || body.password !== 'demo1234') throw new Error('That email and password don’t match');
        ss.setItem('cafe-staff', JSON.stringify(who)); return { me: who };
      },
      setup: (body) => call('POST', 'admin?r=setup', body),
      async logout() { if (live) return call('POST', 'admin?r=logout', {}); ss.removeItem('cafe-staff'); },
      async loadAll() { if (!live) return; const all = await call('GET', 'admin?r=all'); delete all.me; store.merge(all); },
      poll: (since) => call('GET', 'admin?r=poll&since=' + encodeURIComponent(since)),
      /* Save a whole list or object: menu, events, promos, hours, categories, settings. */
      async save(key, value) {
        store.set(key, value);
        if (live) { const r = await call('PUT', 'admin?r=' + key, { value }); if (r.settings) store.set('settings', r.settings); }
      },
      async setStatus(kind, id, status) {
        const key = { order: 'orders', booking: 'bookings', message: 'messages' }[kind];
        const list = store.get(key); const row = list.find((x) => String(x.id) === String(id)); if (row) row.status = status;
        store.set(key, list);
        if (live) await call('PATCH', 'admin?r=' + kind, { id, status });
      },
      async setOrdering(open) {
        store.set('settings', { ...store.get('settings'), orderingOpen: open });
        if (live) await call('PATCH', 'admin?r=ordering', { open });
      },
      async addStaff(body) {
        if (live) { const r = await call('POST', 'admin?r=staff', body); store.set('staff', [...store.get('staff'), r.staff]); return; }
        store.set('staff', [...store.get('staff'), { id: Date.now(), active: true, ...body }]);
      },
      async updateStaff(body) {
        let row = body;
        if (live) row = (await call('PATCH', 'admin?r=staff', body)).staff;
        store.set('staff', store.get('staff').map((s) => (s.id === body.id ? { ...s, ...row, password: undefined } : s)));
      },
      async removeStaff(id) {
        if (live) await call('DELETE', 'admin?r=staff&id=' + id);
        store.set('staff', store.get('staff').filter((s) => s.id !== id));
      },
      async changePassword(body) { if (live) return call('PATCH', 'admin?r=password', body); }
    }
  };

  /* Decide the mode: try the server once; without it, run as a demo in this browser. */
  const ready = (async () => {
    try {
      const res = await fetch('/api/public', { cache: 'no-cache', headers: { Accept: 'application/json' } });
      const type = res.headers.get('content-type') || '';
      if (res.ok && type.includes('json')) {
        const content = await res.json();
        live = true; data = load(); Object.assign(data, content);
        document.documentElement.dataset.mode = 'live';
        return;
      }
      if (res.status === 500 || res.status === 503) console.warn('Cafe API is reachable but the database is not ready. Running in demo mode.');
    } catch (e) { /* no server: demo mode */ }
    document.documentElement.dataset.mode = 'demo';
  })();

  const money = (n) => store.get('settings').currency + Number(n).toFixed(2);
  const imgUrl = (name, base) => name ? `${base || ''}assets/img/${name}.jpg` : '';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function todayHours() {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const now = new Date();
    const h = store.get('hours').find((x) => x.day === days[now.getDay()]);
    if (!h || h.closed) return { open: false, label: 'Closed today', h };
    const mins = now.getHours() * 60 + now.getMinutes();
    const toM = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
    const open = mins >= toM(h.open) && mins < toM(h.close);
    return { open, label: open ? `Open now · closes at ${h.close}` : `Closed now · opens at ${h.open}`, h };
  }

  window.Cafe = { ls, ss, store, api, ready, get live() { return live; }, money, imgUrl, esc, todayHours, DEFAULTS };
})();
