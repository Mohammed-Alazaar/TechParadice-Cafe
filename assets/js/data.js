/* Cafe data layer.
 * The site and the staff dashboard read and write through `Cafe.store`.
 * Today it saves in the browser (localStorage) so everything works without a server.
 * To go live, replace the get/set functions below with calls to your API or database;
 * the pages do not need to change.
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
      deliveryEnabled: false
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
      { id: 'chai-latte', cat: 'Tea', name: 'Chai Latte', price: 5, desc: 'House-spiced chai with steamed milk.', tags: [], img: '', featured: false, available: true, options: 'milk,size' },
      { id: 'loose-leaf', cat: 'Tea', name: 'Loose-leaf Tea', price: 4, desc: 'Ask for this week’s green, black and herbal teas.', tags: ['Vegan'], img: '', featured: false, available: true, options: '' },
      { id: 'croissant', cat: 'Food', name: 'Butter Croissant', price: 3.5, desc: 'Laminated by hand and baked every morning.', tags: ['Baked today'], img: 'croissant', featured: true, available: true, options: '' },
      { id: 'avocado-toast', cat: 'Food', name: 'Avocado Toast', price: 9, desc: 'Sourdough, smashed avocado, chili and lemon.', tags: ['Vegan'], img: 'avocado-toast', featured: false, available: true, options: '' },
      { id: 'brunch-plate', cat: 'Food', name: 'Brunch Plate', price: 13, desc: 'Eggs your way, greens, toast and house jam.', tags: ['Until 2 PM'], img: '', featured: false, available: true, options: '' },
      { id: 'banana-bread', cat: 'Food', name: 'Banana Bread', price: 4, desc: 'A warm slice with salted butter.', tags: ['Contains nuts'], img: '', featured: false, available: true, options: '' },
      { id: 'cinnamon-roll', cat: 'Sweets', name: 'Cinnamon Roll', price: 4.5, desc: 'Soft and sticky, with cream cheese icing.', tags: ['Baked today'], img: 'cinnamon-roll', featured: false, available: true, options: '' },
      { id: 'basque-cheesecake', cat: 'Sweets', name: 'Basque Cheesecake', price: 6, desc: 'Burnt top, creamy centre.', tags: ['Gluten-free'], img: 'cheesecake', featured: false, available: true, options: '' },
      { id: 'cookie', cat: 'Sweets', name: 'Chocolate Cookie', price: 3, desc: 'Dark chocolate chunks and sea salt.', tags: [], img: '', featured: false, available: true, options: '' }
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
      { name: 'Owner', email: 'owner@example.com', role: 'Owner' },
      { name: 'Manager', email: 'manager@example.com', role: 'Manager' },
      { name: 'Barista', email: 'barista@example.com', role: 'Barista' }
    ]
  };

  const KEY = 'cafe-data-v1';
  function load() {
    try {
      const saved = JSON.parse(ls.getItem(KEY) || 'null');
      if (saved) return Object.assign(structuredClone(DEFAULTS), saved);
    } catch (e) { /* fall back to defaults */ }
    return structuredClone(DEFAULTS);
  }
  let data = load();

  const store = {
    get(key) { return data[key]; },
    set(key, value) { data[key] = value; ls.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new CustomEvent('cafe:change', { detail: key })); },
    reset() { ls.removeItem(KEY); data = load(); window.dispatchEvent(new CustomEvent('cafe:change', { detail: '*' })); },
    reload() { data = load(); }
  };
  // Keep tabs in sync (site in one tab, dashboard in another).
  window.addEventListener('storage', (e) => { if (e.key === KEY) { data = load(); window.dispatchEvent(new CustomEvent('cafe:change', { detail: '*' })); } });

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

  window.Cafe = { ls, ss, store, money, imgUrl, esc, todayHours, DEFAULTS };
})();
