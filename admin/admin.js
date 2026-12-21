/* Staff dashboard. Demo sign-in: any staff email + PIN 1234.
 * Replace the sign-in with real accounts (for example Supabase Auth) before launch. */
(function () {
  const { store, money, esc } = window.Cafe;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main');
  const img = (n) => (n ? `../assets/img/${n}.jpg` : '');
  const toast = (m) => { const t = $('.toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2000); };
  const fmtTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const fmtDate = (iso) => new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });
  const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();

  /* ---------- Sign in ---------- */
  const SESSION = 'cafe-staff';
  function signedIn() { return Cafe.ss.getItem(SESSION); }
  $('#login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim().toLowerCase();
    const who = store.get('staff').find((s) => s.email.toLowerCase() === email);
    if (e.target.pin.value === '1234' && who) { Cafe.ss.setItem(SESSION, JSON.stringify(who)); boot(); }
    else $('#login-err').classList.add('show');
  });
  $('#logout').addEventListener('click', () => { Cafe.ss.removeItem(SESSION); location.reload(); });

  /* ---------- Shell ---------- */
  const views = {};
  let current = 'overview';
  function go(tab) {
    current = views[tab] ? tab : 'overview';
    $$('[data-tab]').forEach((a) => a.classList.toggle('on', a.dataset.tab === current));
    views[current]();
    main.focus?.();
  }
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  function boot() {
    $('#login').hidden = true; $('#app').hidden = false;
    $$('[data-set="name"]').forEach((e) => (e.textContent = store.get('settings').name));
    const tog = $('#open-toggle'); tog.checked = store.get('settings').orderingOpen;
    tog.onchange = () => { store.set('settings', { ...store.get('settings'), orderingOpen: tog.checked }); toast(tog.checked ? 'Online ordering is on' : 'Online ordering paused'); };
    badges(); go(location.hash.slice(1) || 'overview');
  }
  function badges() {
    const n = store.get('orders').filter((o) => o.status === 'New').length;
    $('#badge-new').textContent = n || '';
    const m = store.get('messages').filter((o) => o.status === 'New').length;
    $('#badge-msg').textContent = m || '';
  }
  let lastCount = store.get('orders').length;
  window.addEventListener('cafe:change', () => {
    const c = store.get('orders').length;
    if (c > lastCount) { beep(); toast('New order'); }
    lastCount = c; badges();
    if (['overview', 'orders', 'messages', 'bookings', 'customers'].includes(current)) views[current]();
  });
  function beep() {
    try { const a = new AudioContext(); const o = a.createOscillator(); const g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.15, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .4); o.start(); o.stop(a.currentTime + .4); } catch { /* sound blocked */ }
  }
  const top = (title, sub, actions = '') => `<div class="top"><div><p class="eyebrow">${sub}</p><h1 style="margin-top:8px">${title}</h1></div><div style="display:flex;gap:10px;flex-wrap:wrap">${actions}</div></div>`;

  /* ---------- Overview ---------- */
  views.overview = () => {
    const orders = store.get('orders');
    const today = orders.filter((o) => isToday(o.createdAt) && o.status !== 'Cancelled');
    const rev = today.reduce((a, o) => a + o.total, 0);
    const counts = {};
    today.forEach((o) => o.items.forEach((l) => (counts[l.name] = (counts[l.name] || 0) + l.qty)));
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const waiting = orders.filter((o) => ['New', 'Preparing'].includes(o.status));
    const t = window.Cafe.todayHours();
    main.innerHTML = top('Good ' + (new Date().getHours() < 12 ? 'morning' : 'afternoon'), new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + t.label,
      orders.length > 3 ? '' : '<button class="btn small" id="demo" type="button">Load sample orders</button>') + `
      <div class="kpis">
        <div class="kpi"><span class="eyebrow">Orders today</span><div class="n">${today.length}</div></div>
        <div class="kpi"><span class="eyebrow">Revenue today</span><div class="n">${money(rev)}</div></div>
        <div class="kpi"><span class="eyebrow">Average order</span><div class="n">${money(today.length ? rev / today.length : 0)}</div></div>
        <div class="kpi"><span class="eyebrow">Waiting now</span><div class="n">${waiting.length}</div></div>
      </div>
      <div class="panels">
        <div class="panel"><h3>Best sellers today</h3>${best.length ? `<table>${best.map(([n, q]) => `<tr><td>${esc(n)}</td><td style="text-align:right">${q}</td></tr>`).join('')}</table>` : '<p class="empty">No orders yet today.</p>'}</div>
        <div class="panel"><h3>Needs attention</h3>${waiting.length ? waiting.slice(0, 6).map((o) => `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)"><span>#${o.id} · ${esc(o.customer.name)}</span><span class="pill ${o.status}">${o.status}</span></div>`).join('') + '<a class="link" href="#orders" style="display:inline-block;margin-top:14px">Open live orders</a>' : '<p class="empty">All caught up.</p>'}</div>
        <div class="panel"><h3>Inbox</h3><p>${store.get('messages').filter((m) => m.status === 'New').length} new messages · ${store.get('bookings').filter((m) => m.status === 'New').length} new booking requests</p><div style="display:flex;gap:10px;margin-top:16px"><a class="btn small" href="#messages">Messages</a><a class="btn small" href="#bookings">Bookings</a></div></div>
      </div>`;
    $('#demo')?.addEventListener('click', seed);
  };

  function seed() {
    const menu = store.get('menu'); const names = ['Ayşe', 'Omar', 'Lina', 'Can', 'Sara', 'Mert', 'Noor', 'Deniz'];
    const statuses = ['New', 'Preparing', 'Ready', 'Collected', 'Collected', 'Collected', 'Collected', 'Collected'];
    const orders = [];
    for (let i = 0; i < 26; i++) {
      const items = Array.from({ length: 1 + (i % 3) }, (_, k) => { const m = menu[(i * 3 + k * 5) % menu.length]; return { id: m.id, name: m.name, img: m.img, unit: m.price, qty: 1 + ((i + k) % 2), opts: '' }; });
      const sub = items.reduce((a, l) => a + l.unit * l.qty, 0);
      const d = new Date(); d.setDate(d.getDate() - Math.floor(i / 4)); d.setHours(8 + (i * 3) % 10, (i * 17) % 60);
      orders.push({ id: 'A' + (10000 + i), createdAt: d.toISOString(), status: i < 8 ? statuses[i] : 'Collected', type: i % 4 ? 'Pickup' : 'Dine-in', time: 'As soon as possible', table: i % 4 ? '' : String(1 + i % 9), customer: { name: names[i % 8], phone: '[PHONE]', email: names[i % 8].toLowerCase() + '@example.com' }, notes: '', items, sub, disc: 0, del: 0, tax: 0, total: sub });
    }
    store.set('orders', orders);
    const cs = names.map((n) => { const mine = orders.filter((o) => o.customer.name === n); return { name: n, email: n.toLowerCase() + '@example.com', phone: '[PHONE]', orders: mine.length, spent: mine.reduce((a, o) => a + o.total, 0), joined: mine.at(-1).createdAt }; });
    store.set('customers', cs);
    store.set('messages', [{ id: 1, at: new Date().toISOString(), kind: 'messages', status: 'New', name: 'Lina', email: 'lina@example.com', topic: 'Events & catering', message: 'Can you cater coffee for 20 people next Friday morning?' }]);
    store.set('bookings', [{ id: 2, at: new Date().toISOString(), status: 'New', what: 'Table reservation', date: new Date().toISOString().slice(0, 10), time: '10:30', people: '4', name: 'Omar', email: 'omar@example.com', phone: '[PHONE]', notes: 'Window seat if possible' }]);
    lastCount = orders.length; toast('Sample data loaded'); go('overview');
  }

  /* ---------- Live orders ---------- */
  const NEXT = { New: 'Preparing', Preparing: 'Ready', Ready: 'Collected' };
  views.orders = () => {
    const orders = store.get('orders');
    const cols = ['New', 'Preparing', 'Ready', 'Collected'];
    main.innerHTML = top('Live orders', 'New orders ring a chime. Move each ticket along as you go.') + `<div class="kanban">${cols.map((c) => {
      const list = orders.filter((o) => o.status === c && (c !== 'Collected' || isToday(o.createdAt)));
      return `<div class="col"><h3><span>${c}</span><span>${list.length}</span></h3>${list.map((o) => `
        <div class="ticket ${c === 'New' ? 'new' : ''}">
          <div class="meta"><span>#${o.id} · ${fmtTime(o.createdAt)}</span><span>${esc(o.type)}${o.table ? ' · T' + esc(o.table) : ''}</span></div>
          <div style="font-weight:600;margin-top:6px">${esc(o.customer.name)} <span class="muted" style="font-weight:400">· ${esc(o.time)}</span></div>
          <ul>${o.items.map((l) => `<li>${l.qty} × ${esc(l.name)}${l.opts ? ` <span class="muted">(${esc(l.opts)})</span>` : ''}</li>`).join('')}</ul>
          ${o.notes ? `<p class="muted" style="font-size:13px;margin-bottom:8px">“${esc(o.notes)}”</p>` : ''}
          <div class="meta" style="margin-bottom:10px"><span>${money(o.total)}</span><span>${esc(o.customer.phone)}</span></div>
          <div class="acts">${NEXT[c] ? `<button class="btn small primary" data-move="${o.id}" data-to="${NEXT[c]}">${c === 'New' ? 'Start' : c === 'Preparing' ? 'Mark ready' : 'Collected'}</button>` : ''}${c === 'New' ? `<button class="btn small" data-move="${o.id}" data-to="Cancelled">Cancel</button>` : ''}<button class="btn small" data-print="${o.id}">Print</button></div>
        </div>`).join('') || '<p class="empty">Nothing here.</p>'}</div>`;
    }).join('')}</div>`;
  };
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-move]');
    if (b) { const orders = store.get('orders'); const o = orders.find((x) => x.id === b.dataset.move); o.status = b.dataset.to; store.set('orders', orders); toast(`#${o.id} → ${o.status}`); }
    const p = e.target.closest('[data-print]');
    if (p) { const o = store.get('orders').find((x) => x.id === p.dataset.print); const w = window.open('', '_blank', 'width=320,height=480'); w.document.write(`<pre style="font:14px monospace">#${o.id}  ${fmtTime(o.createdAt)}\n${o.type} ${o.table ? 'T' + o.table : ''}\n${o.customer.name}\n----------------\n${o.items.map((l) => `${l.qty} x ${l.name}${l.opts ? '\n   ' + l.opts : ''}`).join('\n')}\n----------------\n${o.notes || ''}</pre>`); w.print(); }
  });

  /* ---------- Menu manager ---------- */
  views.menu = () => {
    const menu = store.get('menu'); const cats = store.get('categories');
    main.innerHTML = top('Menu', 'Changes show on the website straight away.', '<button class="btn small" id="add-cat" type="button">Add category</button><button class="btn small primary" id="add-item" type="button">Add item</button>') + `
      <div class="panel tbl-wrap"><table>
        <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Description</th><th>Tags</th><th>Photo file</th><th>Options</th><th>Featured</th><th>In stock</th><th></th></tr></thead>
        <tbody>${menu.map((m, i) => `<tr data-i="${i}">
          <td><div class="thumb" style="${m.img ? `background-image:url('${img(m.img)}')` : ''}"></div></td>
          <td><input data-f="name" value="${esc(m.name)}" aria-label="Name" style="min-width:150px"></td>
          <td><select data-f="cat" aria-label="Category">${cats.map((c) => `<option ${c === m.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></td>
          <td><input data-f="price" type="number" step="0.1" min="0" value="${m.price}" aria-label="Price" style="width:90px"></td>
          <td><input data-f="desc" value="${esc(m.desc)}" aria-label="Description" style="min-width:240px"></td>
          <td><input data-f="tags" value="${esc((m.tags || []).join(', '))}" aria-label="Tags" style="min-width:130px"></td>
          <td><input data-f="img" value="${esc(m.img)}" aria-label="Photo file name" style="width:120px"></td>
          <td><input data-f="options" value="${esc(m.options)}" aria-label="Options: milk, size, shot" style="width:120px"></td>
          <td><input data-f="featured" type="checkbox" ${m.featured ? 'checked' : ''} aria-label="Featured on homepage" style="width:18px;min-height:0"></td>
          <td><input data-f="available" type="checkbox" ${m.available ? 'checked' : ''} aria-label="In stock" style="width:18px;min-height:0"></td>
          <td><button class="btn small" data-del="${i}" type="button" aria-label="Delete ${esc(m.name)}">Delete</button></td></tr>`).join('')}</tbody></table></div>
      <p class="muted" style="font-size:13px;margin-top:14px">Featured items (up to 3) appear on the homepage. Photo file = the name of a .jpg in assets/img. Options can be milk, size and shot.</p>`;
    main.querySelector('tbody').addEventListener('change', (e) => {
      const tr = e.target.closest('tr'); const i = +tr.dataset.i; const f = e.target.dataset.f; const list = store.get('menu');
      let v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (f === 'price') v = Number(v); if (f === 'tags') v = v.split(',').map((x) => x.trim()).filter(Boolean);
      list[i][f] = v; store.set('menu', list); toast('Saved');
      if (f === 'img') views.menu();
    });
    main.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { if (!confirm('Delete this item?')) return; const l = store.get('menu'); l.splice(+b.dataset.del, 1); store.set('menu', l); views.menu(); }));
    $('#add-item').addEventListener('click', () => { const l = store.get('menu'); l.unshift({ id: 'item-' + Date.now(), cat: cats[0], name: 'New item', price: 0, desc: '', tags: [], img: '', featured: false, available: true, options: '' }); store.set('menu', l); views.menu(); });
    $('#add-cat').addEventListener('click', () => { const n = prompt('Category name'); if (n) { store.set('categories', [...cats, n]); views.menu(); } });
  };

  /* ---------- Hours ---------- */
  views.hours = () => {
    const hours = store.get('hours');
    main.innerHTML = top('Hours', 'Shown on every page, and used for pickup times.') + `<div class="panel" style="max-width:640px"><table><tbody>${hours.map((h, i) => `<tr data-i="${i}"><td style="font-weight:500">${h.day}</td><td><input data-f="open" type="time" value="${h.open}" aria-label="${h.day} opens"></td><td><input data-f="close" type="time" value="${h.close}" aria-label="${h.day} closes"></td><td><label class="check"><input data-f="closed" type="checkbox" ${h.closed ? 'checked' : ''}> Closed</label></td></tr>`).join('')}</tbody></table></div>`;
    main.querySelector('tbody').addEventListener('change', (e) => { const i = +e.target.closest('tr').dataset.i; const l = store.get('hours'); l[i][e.target.dataset.f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; store.set('hours', l); toast('Hours saved'); });
  };

  /* ---------- Homepage & info ---------- */
  const settingsForm = (fields) => `<form class="panel form" id="sf" style="max-width:720px">${fields.map(([k, l, t]) => `<div><label for="sf-${k}">${l}</label>${t === 'check' ? `<label class="check"><input id="sf-${k}" name="${k}" type="checkbox" ${store.get('settings')[k] ? 'checked' : ''}> On</label>` : `<input id="sf-${k}" name="${k}" type="${t || 'text'}" value="${esc(store.get('settings')[k])}">`}</div>`).join('')}<button class="btn primary" type="submit">Save</button></form>`;
  const bindSettings = () => $('#sf').addEventListener('submit', (e) => {
    e.preventDefault(); const s = { ...store.get('settings') };
    $$('#sf [name]').forEach((el) => { s[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value; });
    store.set('settings', s); $$('[data-set="name"]').forEach((e) => (e.textContent = s.name)); toast('Saved');
  });
  views.content = () => {
    main.innerHTML = top('Homepage & info', 'The cafe name, contact details and the bar at the top of the site.') + settingsForm([['name', 'Cafe name'], ['tagline', 'Footer tagline'], ['announcement', 'Announcement bar'], ['address', 'Street address'], ['city', 'City'], ['phone', 'Phone'], ['email', 'Email'], ['instagram', 'Instagram link']]) + '<p class="muted" style="font-size:13px;margin-top:14px">To change the products on the homepage, mark them Featured in Menu.</p>';
    bindSettings();
  };

  /* ---------- Customers ---------- */
  views.customers = () => {
    const cs = [...store.get('customers')].sort((a, b) => b.spent - a.spent);
    main.innerHTML = top('Customers', `${cs.length} customers with an account or email`, '<button class="btn small" id="csv" type="button">Export CSV</button>') + `<div class="panel tbl-wrap">${cs.length ? `<table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Points</th><th>Since</th></tr></thead><tbody>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.email)}</td><td>${esc(c.phone)}</td><td>${c.orders}</td><td>${money(c.spent)}</td><td>${Math.floor(c.spent * 10)}</td><td>${fmtDate(c.joined)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">No customers yet. They appear when someone orders with an email.</p>'}</div>`;
    $('#csv').addEventListener('click', () => download('customers.csv', [['name', 'email', 'phone', 'orders', 'spent'], ...cs.map((c) => [c.name, c.email, c.phone, c.orders, c.spent.toFixed(2)])]));
  };
  function download(name, rows) {
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = name; a.click();
  }

  /* ---------- Promos ---------- */
  views.promos = () => {
    const ps = store.get('promos');
    main.innerHTML = top('Promos', 'Discount codes customers enter at checkout.', '<button class="btn small primary" id="add-promo" type="button">Add code</button>') + `<div class="panel tbl-wrap"><table><thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Note</th><th>Active</th><th></th></tr></thead><tbody>${ps.map((p, i) => `<tr data-i="${i}"><td><input data-f="code" value="${esc(p.code)}" aria-label="Code"></td><td><select data-f="type" aria-label="Type"><option value="percent" ${p.type === 'percent' ? 'selected' : ''}>% off</option><option value="amount" ${p.type === 'amount' ? 'selected' : ''}>Amount off</option></select></td><td><input data-f="value" type="number" value="${p.value}" aria-label="Value" style="width:90px"></td><td><input data-f="note" value="${esc(p.note)}" aria-label="Note"></td><td><input data-f="active" type="checkbox" ${p.active ? 'checked' : ''} aria-label="Active" style="width:18px;min-height:0"></td><td><button class="btn small" data-delp="${i}" type="button">Delete</button></td></tr>`).join('')}</tbody></table></div>
      <div class="panel" style="margin-top:16px;max-width:640px"><h3>Rewards</h3><p class="muted">Customers earn 10 points per ${store.get('settings').currency}1 and get a free drink every 500 points.</p></div>`;
    main.querySelector('tbody').addEventListener('change', (e) => { const i = +e.target.closest('tr').dataset.i; const l = store.get('promos'); const f = e.target.dataset.f; l[i][f] = e.target.type === 'checkbox' ? e.target.checked : f === 'value' ? Number(e.target.value) : f === 'code' ? e.target.value.toUpperCase() : e.target.value; store.set('promos', l); toast('Saved'); });
    $$('[data-delp]').forEach((b) => b.addEventListener('click', () => { const l = store.get('promos'); l.splice(+b.dataset.delp, 1); store.set('promos', l); views.promos(); }));
    $('#add-promo').addEventListener('click', () => { store.set('promos', [...ps, { code: 'NEWCODE', type: 'percent', value: 10, active: false, note: '' }]); views.promos(); });
  };

  /* ---------- Bookings & events ---------- */
  views.bookings = () => {
    const bs = store.get('bookings'); const evs = store.get('events');
    main.innerHTML = top('Bookings & events', 'Table reservations, private events and catering requests.') + `
      <div class="panel tbl-wrap">${bs.length ? `<table><thead><tr><th>Request</th><th>Date</th><th>Time</th><th>People</th><th>Name</th><th>Contact</th><th>Notes</th><th>Status</th></tr></thead><tbody>${bs.map((b, i) => `<tr data-i="${i}"><td>${esc(b.what)}</td><td>${esc(b.date)}</td><td>${esc(b.time)}</td><td>${esc(b.people)}</td><td>${esc(b.name)}</td><td>${esc(b.email)}<br><span class="muted">${esc(b.phone)}</span></td><td class="muted">${esc(b.notes)}</td><td><select data-bs aria-label="Status">${['New', 'Confirmed', 'Declined', 'Done'].map((s) => `<option ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>` : '<p class="empty">No booking requests yet.</p>'}</div>
      <div class="top" style="margin-top:40px"><h2 style="font-size:30px">Events on the website</h2><button class="btn small primary" id="add-ev" type="button">Add event</button></div>
      <div class="panel tbl-wrap"><table><thead><tr><th>Title</th><th>Date</th><th>Time</th><th>Description</th><th>Seats</th><th></th></tr></thead><tbody id="evs">${evs.map((ev, i) => `<tr data-i="${i}"><td><input data-f="title" value="${esc(ev.title)}" aria-label="Title"></td><td><input data-f="date" value="${esc(ev.date)}" aria-label="Date" style="width:130px"></td><td><input data-f="time" value="${esc(ev.time)}" aria-label="Time" style="width:90px"></td><td><input data-f="desc" value="${esc(ev.desc)}" aria-label="Description" style="min-width:260px"></td><td><input data-f="seats" type="number" value="${esc(ev.seats)}" aria-label="Seats" style="width:80px"></td><td><button class="btn small" data-dele="${i}" type="button">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
    main.querySelectorAll('[data-bs]').forEach((s) => s.addEventListener('change', () => { const l = store.get('bookings'); l[+s.closest('tr').dataset.i].status = s.value; store.set('bookings', l); toast('Updated'); }));
    $('#evs').addEventListener('change', (e) => { const l = store.get('events'); l[+e.target.closest('tr').dataset.i][e.target.dataset.f] = e.target.value; store.set('events', l); toast('Saved'); });
    $$('[data-dele]').forEach((b) => b.addEventListener('click', () => { const l = store.get('events'); l.splice(+b.dataset.dele, 1); store.set('events', l); views.bookings(); }));
    $('#add-ev').addEventListener('click', () => { store.set('events', [...evs, { id: 'ev' + Date.now(), title: 'New event', date: '', time: '', desc: '', seats: 10 }]); views.bookings(); });
  };

  /* ---------- Messages ---------- */
  views.messages = () => {
    const ms = store.get('messages');
    main.innerHTML = top('Messages', 'From the contact form and job applications.') + (ms.length ? ms.map((m, i) => `<div class="panel" style="margin-bottom:12px;${m.status === 'New' ? 'border-color:var(--accent)' : ''}"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><strong>${esc(m.name)}</strong> <span class="muted">· ${esc(m.email)} · ${esc(m.topic || m.kind)}</span></div><span class="muted" style="font-size:13px">${fmtDate(m.at)} ${fmtTime(m.at)}</span></div><p style="margin:12px 0 16px">${esc(m.message)}</p><div style="display:flex;gap:8px"><a class="btn small primary" href="mailto:${esc(m.email)}">Reply by email</a>${m.status === 'New' ? `<button class="btn small" data-read="${i}" type="button">Mark as read</button>` : '<span class="pill">Read</span>'}</div></div>`).join('') : '<div class="panel"><p class="empty">No messages yet.</p></div>');
    $$('[data-read]').forEach((b) => b.addEventListener('click', () => { const l = store.get('messages'); l[+b.dataset.read].status = 'Read'; store.set('messages', l); views.messages(); }));
  };

  /* ---------- Reports ---------- */
  views.reports = () => {
    const orders = store.get('orders').filter((o) => o.status !== 'Cancelled');
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d; });
    const byDay = days.map((d) => orders.filter((o) => new Date(o.createdAt).toDateString() === d.toDateString()).reduce((a, o) => a + o.total, 0));
    const maxD = Math.max(1, ...byDay);
    const byHour = [...Array(15)].map((_, i) => orders.filter((o) => new Date(o.createdAt).getHours() === 7 + i).length);
    const maxH = Math.max(1, ...byHour);
    const items = {}; orders.forEach((o) => o.items.forEach((l) => { items[l.name] = items[l.name] || { q: 0, r: 0 }; items[l.name].q += l.qty; items[l.name].r += l.qty * l.unit; }));
    const top10 = Object.entries(items).sort((a, b) => b[1].r - a[1].r).slice(0, 10);
    const total = orders.reduce((a, o) => a + o.total, 0);
    main.innerHTML = top('Reports', 'Last 14 days', '<button class="btn small" id="csv-o" type="button">Export orders CSV</button>') + `
      <div class="kpis"><div class="kpi"><span class="eyebrow">Revenue</span><div class="n">${money(total)}</div></div><div class="kpi"><span class="eyebrow">Orders</span><div class="n">${orders.length}</div></div><div class="kpi"><span class="eyebrow">Average order</span><div class="n">${money(orders.length ? total / orders.length : 0)}</div></div></div>
      <div class="panels">
        <div class="panel"><h3>Revenue by day</h3><div class="bars">${byDay.map((v, i) => `<div style="height:${(v / maxD) * 100}%" title="${days[i].toDateString()}: ${money(v)}"></div>`).join('')}</div><div class="bars-x">${days.map((d, i) => `<span>${i % 2 ? '' : d.getDate()}</span>`).join('')}</div></div>
        <div class="panel"><h3>Busiest hours</h3><div class="bars">${byHour.map((v, i) => `<div style="height:${(v / maxH) * 100}%;background:var(--ink)" title="${7 + i}:00 · ${v} orders"></div>`).join('')}</div><div class="bars-x">${byHour.map((_, i) => `<span>${i % 2 ? '' : 7 + i}</span>`).join('')}</div></div>
      </div>
      <div class="panel" style="margin-top:16px"><h3>Top items</h3>${top10.length ? `<table><thead><tr><th>Item</th><th>Sold</th><th>Revenue</th></tr></thead><tbody>${top10.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${v.q}</td><td>${money(v.r)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">No sales yet.</p>'}</div>`;
    $('#csv-o').addEventListener('click', () => download('orders.csv', [['id', 'date', 'status', 'type', 'customer', 'email', 'items', 'total'], ...orders.map((o) => [o.id, o.createdAt, o.status, o.type, o.customer.name, o.customer.email, o.items.map((l) => l.qty + 'x ' + l.name).join('; '), o.total.toFixed(2)])]));
  };

  /* ---------- Staff ---------- */
  views.staff = () => {
    const st = store.get('staff');
    main.innerHTML = top('Staff', 'Owners see everything. Managers edit the menu and hours. Baristas see live orders.', '<button class="btn small primary" id="add-st" type="button">Add person</button>') + `<div class="panel tbl-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>${st.map((s, i) => `<tr data-i="${i}"><td><input data-f="name" value="${esc(s.name)}" aria-label="Name"></td><td><input data-f="email" value="${esc(s.email)}" aria-label="Email"></td><td><select data-f="role" aria-label="Role">${['Owner', 'Manager', 'Barista'].map((r) => `<option ${r === s.role ? 'selected' : ''}>${r}</option>`).join('')}</select></td><td><button class="btn small" data-dels="${i}" type="button">Remove</button></td></tr>`).join('')}</tbody></table></div>`;
    main.querySelector('tbody').addEventListener('change', (e) => { const l = store.get('staff'); l[+e.target.closest('tr').dataset.i][e.target.dataset.f] = e.target.value; store.set('staff', l); toast('Saved'); });
    $$('[data-dels]').forEach((b) => b.addEventListener('click', () => { const l = store.get('staff'); l.splice(+b.dataset.dels, 1); store.set('staff', l); views.staff(); }));
    $('#add-st').addEventListener('click', () => { store.set('staff', [...st, { name: 'New person', email: '', role: 'Barista' }]); views.staff(); });
  };

  /* ---------- Settings ---------- */
  views.settings = () => {
    main.innerHTML = top('Settings', 'Ordering, money and delivery.') + settingsForm([['currency', 'Currency symbol'], ['taxRate', 'Tax rate (%)', 'number'], ['pickupMinutes', 'Minimum pickup time (minutes)', 'number'], ['orderingOpen', 'Online ordering', 'check'], ['deliveryEnabled', 'Delivery', 'check'], ['deliveryFee', 'Delivery fee', 'number']]) + `
      <div class="panel" style="max-width:720px;margin-top:16px"><h3>Payments</h3><p class="muted">Orders are paid at pickup for now. Connect a payment provider (for example Stripe or iyzico) to take card and wallet payments online.</p></div>
      <div class="panel" style="max-width:720px;margin-top:16px"><h3>Reset demo data</h3><p class="muted" style="margin-bottom:14px">Puts the menu, hours and settings back to the starting version and clears orders.</p><button class="btn small" id="reset" type="button">Reset everything</button></div>`;
    bindSettings();
    $('#reset').addEventListener('click', () => { if (confirm('Reset all data?')) { store.reset(); Cafe.ls.removeItem('cafe-cart'); toast('Reset'); go('overview'); } });
  };

  if (signedIn()) boot();
})();
