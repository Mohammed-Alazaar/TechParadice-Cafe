/* Staff dashboard.
 * Live mode: staff sign in with their own email and password; the server checks every
 * action against their role (Owner, Manager, Barista). Demo mode (no server): owner@example.com / demo1234. */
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
  const A = Cafe.api.admin;
  let ME = null;
  const showErr = (sel, msg) => { const n = $(sel); n.textContent = msg; n.classList.add('show'); };
  const can = (tab) => { const a = $(`[data-tab="${tab}"]`); return !a || !a.dataset.roles || a.dataset.roles.split(' ').includes(ME.role); };
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try { ME = (await A.login(f)).me; await boot(); } catch (err) { showErr('#login-err', err.message); }
  });
  $('#setup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try { ME = (await A.setup(f)).me; location.reload(); } catch (err) { showErr('#setup-err', err.message); }
  });
  $('#logout').addEventListener('click', async () => { await A.logout().catch(() => {}); location.reload(); });
  /* Saves through the server. If the server refuses, show why and reload the real data. */
  const save = (key, value, msg = 'Saved') => A.save(key, value).then(() => toast(msg)).catch(async (err) => { toast(err.message); await A.loadAll().catch(() => {}); views[current](); });

  /* ---------- Shell ---------- */
  const views = {};
  let current = 'overview';
  function go(tab) {
    current = views[tab] && can(tab) ? tab : 'overview';
    $$('[data-tab]').forEach((a) => a.classList.toggle('on', a.dataset.tab === current));
    $('#more')?.classList.toggle('on', !QUICK.some(([t]) => t === current));
    closeNav();
    views[current]();
    if (mobile.matches) window.scrollTo(0, 0);
    main.focus?.({ preventScroll: true });
  }

  /* ---------- Phone and tablet: bottom tab bar + slide-in menu ---------- */
  const mobile = matchMedia('(max-width: 900px)');
  const ICON = {
    overview: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    menu: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3"/>',
    messages: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
    more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICON[k]}</svg>`;
  const QUICK = [['overview', 'Today'], ['orders', 'Orders'], ['menu', 'Menu'], ['messages', 'Inbox']];
  function buildTabbar() {
    $('#tabbar').innerHTML = QUICK.filter(([t]) => can(t)).map(([t, l]) => `<a href="#${t}" data-tab="${t}">${svg(t)}<span>${l}</span>${t === 'orders' ? '<i class="dot" id="tb-new"></i>' : t === 'messages' ? '<i class="dot" id="tb-msg"></i>' : ''}</a>`).join('')
      + `<button type="button" id="more" aria-controls="side" aria-expanded="false">${svg('more')}<span>More</span></button>`;
    $('#more').addEventListener('click', openNav);
  }
  function openNav() {
    $('#app').classList.add('nav-open'); $('#scrim').hidden = false;
    $('#more')?.setAttribute('aria-expanded', 'true');
    $('#side-close').focus();
  }
  function closeNav() {
    if (!$('#app').classList.contains('nav-open')) return;
    $('#app').classList.remove('nav-open'); $('#scrim').hidden = true;
    $('#more')?.setAttribute('aria-expanded', 'false');
  }
  $('#side-close').addEventListener('click', closeNav);
  $('#scrim').addEventListener('click', closeNav);
  $('#side nav').addEventListener('click', (e) => { if (e.target.closest('a')) closeNav(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });
  mobile.addEventListener('change', closeNav);

  /* On small screens tables turn into stacked cards: each cell gets its column name as a label. */
  function labelTables() {
    $$('table', main).forEach((t) => {
      const heads = $$('thead th', t).map((th) => th.textContent.trim());
      if (!heads.length) return;
      t.classList.add('stack');
      $$('tbody tr', t).forEach((tr) => [...tr.children].forEach((td, i) => {
        td.dataset.label = heads[i] || '';
        if (td.childNodes.length > 1 && !td.querySelector(':scope > .cell')) { const d = document.createElement('div'); d.className = 'cell'; d.append(...td.childNodes); td.append(d); }
        if (td.querySelector(':scope > input[type="checkbox"]')) td.classList.add('tick');
      }));
    });
  }
  /* A tap anywhere on a stacked checkbox row ticks the box. */
  main.addEventListener('click', (e) => {
    const td = e.target.closest('td.tick');
    if (td && e.target === td) { const c = td.querySelector('input[type="checkbox"]'); if (!c.disabled) { c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); } }
  });
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));
  async function boot() {
    try { await A.loadAll(); } catch (err) { if (err.status === 401) { location.reload(); return; } toast(err.message); }
    $('#login').hidden = true; $('#setup').hidden = true; $('#app').hidden = false;
    $$('[data-roles]').forEach((a) => { a.hidden = !a.dataset.roles.split(' ').includes(ME.role); });
    buildTabbar();
    $('#who').textContent = `${ME.name} · ${ME.role}`;
    $$('[data-set="name"]').forEach((e) => (e.textContent = store.get('settings').name));
    const tog = $('#open-toggle'); tog.checked = store.get('settings').orderingOpen;
    tog.onchange = () => A.setOrdering(tog.checked).then(() => toast(tog.checked ? 'Online ordering is on' : 'Online ordering paused')).catch((err) => { toast(err.message); tog.checked = !tog.checked; });
    lastCount = store.get('orders').length;
    badges(); go(location.hash.slice(1) || 'overview');
    if (Cafe.live) setInterval(poll, 8000);
  }
  /* Live mode: check for new orders, messages and bookings every few seconds. */
  let since = new Date(Date.now() - 60000).toISOString();
  let lastSig = '';
  async function poll() {
    const asked = new Date(Date.now() - 60000).toISOString();
    let r;
    try { r = await A.poll(since); } catch (err) { if (err.status === 401) location.reload(); return; }
    since = asked;
    const sig = JSON.stringify([r.orders.map((o) => o.id + o.status), r.bookings.map((b) => b.id), r.messages.map((m) => m.id), r.settings.orderingOpen]);
    if (sig === lastSig) return;
    lastSig = sig;
    const merge = (key, rows) => {
      if (!rows.length) return;
      const map = new Map(store.get(key).map((x) => [String(x.id), x]));
      rows.forEach((x) => map.set(String(x.id), { ...map.get(String(x.id)), ...x }));
      store.set(key, [...map.values()].sort((a, b) => String(b.createdAt || b.at).localeCompare(String(a.createdAt || a.at))));
    };
    merge('bookings', r.bookings); merge('messages', r.messages); merge('orders', r.orders);
    if (r.settings.orderingOpen !== store.get('settings').orderingOpen) { store.set('settings', r.settings); $('#open-toggle').checked = r.settings.orderingOpen; }
  }
  function badges() {
    const n = store.get('orders').filter((o) => o.status === 'New').length;
    $('#badge-new').textContent = n || '';
    if ($('#tb-new')) $('#tb-new').textContent = n || '';
    const m = store.get('messages').filter((o) => o.status === 'New').length;
    $('#badge-msg').textContent = m || '';
    if ($('#tb-msg')) $('#tb-msg').textContent = m || '';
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
      orders.length > 3 || Cafe.live ? '' : '<button class="btn small" id="demo" type="button">Load sample orders</button>') + `
      <div class="kpis">
        <div class="kpi"><span class="eyebrow">Orders today</span><div class="n">${today.length}</div></div>
        <div class="kpi"><span class="eyebrow">Revenue today</span><div class="n">${money(rev)}</div></div>
        <div class="kpi"><span class="eyebrow">Average order</span><div class="n">${money(today.length ? rev / today.length : 0)}</div></div>
        <div class="kpi"><span class="eyebrow">Waiting now</span><div class="n">${waiting.length}</div></div>
      </div>
      <div class="panels">
        <div class="panel"><h3>Best sellers today</h3>${best.length ? `<table>${best.map(([n, q]) => `<tr><td>${esc(n)}</td><td style="text-align:right">${q}</td></tr>`).join('')}</table>` : '<p class="empty">No orders yet today.</p>'}</div>
        <div class="panel"><h3>Needs attention</h3>${waiting.length ? waiting.slice(0, 6).map((o) => `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)"><span>#${o.id} · ${esc(o.customer.name)}</span><span class="pill ${o.status}">${o.status}</span></div>`).join('') + '<a class="link" href="#orders" style="display:inline-block;margin-top:14px">Open live orders</a>' : '<p class="empty">All caught up.</p>'}</div>
        ${can('messages') ? '' : '<!--'}<div class="panel"><h3>Inbox</h3><p>${store.get('messages').filter((m) => m.status === 'New').length} new messages · ${store.get('bookings').filter((m) => m.status === 'New').length} new booking requests</p><div style="display:flex;gap:10px;margin-top:16px"><a class="btn small" href="#messages">Messages</a><a class="btn small" href="#bookings">Bookings</a></div></div>${can('messages') ? '' : '-->'}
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
  let orderCol = 'New';
  views.orders = () => {
    const orders = store.get('orders');
    const cols = ['New', 'Preparing', 'Ready', 'Collected'];
    const listOf = (c) => orders.filter((o) => o.status === c && (c !== 'Collected' || isToday(o.createdAt)));
    main.innerHTML = top('Live orders', 'New orders ring a chime. Move each ticket along as you go.')
      + `<div class="seg" role="tablist" aria-label="Order status">${cols.map((c) => `<button type="button" role="tab" data-col="${c}" aria-selected="${c === orderCol}">${c === 'Collected' ? 'Done' : c}<b>${listOf(c).length}</b></button>`).join('')}</div>`
      + `<div class="kanban" data-show="${orderCol}">${cols.map((c) => {
      const list = listOf(c);
      return `<div class="col" data-col="${c}"><h3><span>${c}</span><span>${list.length}</span></h3>${list.map((o) => `
        <div class="ticket ${c === 'New' ? 'new' : ''}">
          <div class="meta"><span>#${o.id} · ${fmtTime(o.createdAt)}</span><span>${esc(o.type)}${o.table ? ' · T' + esc(o.table) : ''}</span></div>
          <div style="font-weight:600;margin-top:6px">${esc(o.customer.name)} <span class="muted" style="font-weight:400">· ${esc(o.time)}</span></div>
          <ul>${o.items.map((l) => `<li>${l.qty} × ${esc(l.name)}${l.opts ? ` <span class="muted">(${esc(l.opts)})</span>` : ''}</li>`).join('')}</ul>
          ${o.notes ? `<p class="muted" style="font-size:13px;margin-bottom:8px">“${esc(o.notes)}”</p>` : ''}
          <div class="meta" style="margin-bottom:10px"><span>${money(o.total)}</span><span>${esc(o.customer.phone)}</span></div>
          <div class="acts">${NEXT[c] ? `<button class="btn small primary" data-move="${o.id}" data-to="${NEXT[c]}">${c === 'New' ? 'Start' : c === 'Preparing' ? 'Mark ready' : 'Collected'}</button>` : ''}${c === 'New' ? `<button class="btn small" data-move="${o.id}" data-to="Cancelled">Cancel</button>` : ''}<button class="btn small" data-print="${o.id}">Print</button></div>
        </div>`).join('') || '<p class="empty">Nothing here.</p>'}</div>`;
    }).join('')}</div>`;
    $$('.seg [data-col]').forEach((b) => b.addEventListener('click', () => {
      orderCol = b.dataset.col; $('.kanban').dataset.show = orderCol;
      $$('.seg [data-col]').forEach((x) => x.setAttribute('aria-selected', x === b));
    }));
  };
  main.addEventListener('click', (e) => {
    const b = e.target.closest('[data-move]');
    if (b) { const id = b.dataset.move; const to = b.dataset.to; b.disabled = true; A.setStatus('order', id, to).then(() => toast(`#${id} → ${to}`)).catch((err) => { toast(err.message); b.disabled = false; }); }
    const p = e.target.closest('[data-print]');
    if (p) { const o = store.get('orders').find((x) => x.id === p.dataset.print); const w = window.open('', '_blank', 'width=320,height=480'); w.document.write(`<pre style="font:14px monospace">#${o.id}  ${fmtTime(o.createdAt)}\n${o.type} ${o.table ? 'T' + o.table : ''}\n${o.customer.name}\n----------------\n${o.items.map((l) => `${l.qty} x ${l.name}${l.opts ? '\n   ' + l.opts : ''}`).join('\n')}\n----------------\n${o.notes || ''}</pre>`); w.print(); }
  });

  /* ---------- Menu manager ---------- */
  views.menu = () => {
    const menu = store.get('menu'); const cats = store.get('categories');
    main.innerHTML = top('Menu', 'Changes show on the website straight away.', '<button class="btn small" id="add-cat" type="button">Add category</button><button class="btn small primary" id="add-item" type="button">Add item</button>') + `
      <div class="panel tbl-wrap"><table class="wide">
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
      <p class="muted" style="font-size:13px;margin-top:14px">Featured items (up to 3) appear on the homepage. Photo file = the name of a .jpg in public/assets/img (add the photo to the repository, then type its name here). Options can be milk, size and shot.</p>`;
    main.querySelector('tbody').addEventListener('change', (e) => {
      const tr = e.target.closest('tr'); const i = +tr.dataset.i; const f = e.target.dataset.f; const list = store.get('menu');
      let v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (f === 'price') v = Number(v); if (f === 'tags') v = v.split(',').map((x) => x.trim()).filter(Boolean);
      list[i][f] = v; save('menu', list);
      if (f === 'img') views.menu();
    });
    main.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { if (!confirm('Delete this item?')) return; const l = store.get('menu'); l.splice(+b.dataset.del, 1); save('menu', l, 'Deleted'); views.menu(); }));
    $('#add-item').addEventListener('click', () => { const l = store.get('menu'); l.unshift({ id: 'item-' + Date.now(), cat: cats[0], name: 'New item', price: 0, desc: '', tags: [], img: '', featured: false, available: false, options: '' }); save('menu', l, 'Added. Fill it in, then tick In stock.'); views.menu(); });
    $('#add-cat').addEventListener('click', () => { const n = prompt('Category name'); if (n) { save('categories', [...cats, n]); views.menu(); } });
  };

  /* ---------- Hours ---------- */
  views.hours = () => {
    const hours = store.get('hours');
    main.innerHTML = top('Hours', 'Shown on every page, and used for pickup times.') + `<div class="panel" style="max-width:640px"><table class="hours-tbl"><tbody>${hours.map((h, i) => `<tr data-i="${i}"><td style="font-weight:500">${h.day}</td><td><input data-f="open" type="time" value="${h.open}" aria-label="${h.day} opens"></td><td><input data-f="close" type="time" value="${h.close}" aria-label="${h.day} closes"></td><td><label class="check"><input data-f="closed" type="checkbox" ${h.closed ? 'checked' : ''}> Closed</label></td></tr>`).join('')}</tbody></table></div>`;
    main.querySelector('tbody').addEventListener('change', (e) => { const i = +e.target.closest('tr').dataset.i; const l = store.get('hours'); l[i][e.target.dataset.f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; save('hours', l, 'Hours saved'); });
  };

  /* ---------- Homepage & info ---------- */
  const settingsForm = (fields) => `<form class="panel form" id="sf" style="max-width:720px">${fields.map(([k, l, t]) => `<div><label for="sf-${k}">${l}</label>${t === 'check' ? `<label class="check"><input id="sf-${k}" name="${k}" type="checkbox" ${store.get('settings')[k] ? 'checked' : ''}> On</label>` : `<input id="sf-${k}" name="${k}" type="${t || 'text'}" value="${esc(store.get('settings')[k])}">`}</div>`).join('')}<button class="btn primary" type="submit">Save</button></form>`;
  const bindSettings = () => $('#sf').addEventListener('submit', (e) => {
    e.preventDefault(); const s = { ...store.get('settings') };
    $$('#sf [name]').forEach((el) => { s[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value; });
    save('settings', s); $$('[data-set="name"]').forEach((e) => (e.textContent = s.name));
  });
  views.content = () => {
    main.innerHTML = top('Homepage & info', 'The cafe name, contact details and the bar at the top of the site.') + settingsForm([['name', 'Cafe name'], ['tagline', 'Footer tagline'], ['announcement', 'Announcement bar'], ['address', 'Street address'], ['city', 'City'], ['phone', 'Phone'], ['email', 'Email'], ['instagram', 'Instagram link']]) + '<p class="muted" style="font-size:13px;margin-top:14px">To change the products on the homepage, mark them Featured in Menu.</p>';
    bindSettings();
  };

  /* ---------- Customers ---------- */
  views.customers = () => {
    const cs = [...store.get('customers')].sort((a, b) => b.spent - a.spent);
    main.innerHTML = top('Customers', `${cs.length} customers with an account or email`, '<button class="btn small" id="csv" type="button">Export CSV</button>') + `<div class="panel tbl-wrap">${cs.length ? `<table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Points</th><th>Since</th></tr></thead><tbody>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.email)}</td><td>${esc(c.phone)}</td><td>${c.orders}</td><td>${money(c.spent)}</td><td>${Math.floor(c.spent * 10)}</td><td>${c.joined ? fmtDate(c.joined) : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">No customers yet. They appear when someone orders with an email.</p>'}</div>`;
    $('#csv').addEventListener('click', () => download('customers.csv', [['name', 'email', 'phone', 'orders', 'spent'], ...cs.map((c) => [c.name, c.email, c.phone, c.orders, Number(c.spent).toFixed(2)])]));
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
    main.querySelector('tbody').addEventListener('change', (e) => { const i = +e.target.closest('tr').dataset.i; const l = store.get('promos'); const f = e.target.dataset.f; l[i][f] = e.target.type === 'checkbox' ? e.target.checked : f === 'value' ? Number(e.target.value) : f === 'code' ? e.target.value.toUpperCase() : e.target.value; save('promos', l); });
    $$('[data-delp]').forEach((b) => b.addEventListener('click', () => { const l = store.get('promos'); l.splice(+b.dataset.delp, 1); save('promos', l, 'Deleted'); views.promos(); }));
    $('#add-promo').addEventListener('click', () => { save('promos', [...ps, { code: 'NEWCODE' + (ps.length + 1), type: 'percent', value: 10, active: false, note: '' }], 'Added. It stays off until you tick Active.'); views.promos(); });
  };

  /* ---------- Bookings & events ---------- */
  views.bookings = () => {
    const bs = store.get('bookings'); const evs = store.get('events');
    main.innerHTML = top('Bookings & events', 'Table reservations, private events and catering requests.') + `
      <div class="panel tbl-wrap">${bs.length ? `<table class="wide"><thead><tr><th>Request</th><th>Date</th><th>Time</th><th>People</th><th>Name</th><th>Contact</th><th>Notes</th><th>Status</th></tr></thead><tbody>${bs.map((b, i) => `<tr data-i="${i}"><td>${esc(b.what)}</td><td>${esc(b.date)}</td><td>${esc(b.time)}</td><td>${esc(b.people)}</td><td>${esc(b.name)}</td><td>${esc(b.email)}<br><span class="muted">${esc(b.phone)}</span></td><td class="muted">${esc(b.notes)}</td><td><select data-bs aria-label="Status">${['New', 'Confirmed', 'Declined', 'Done'].map((s) => `<option ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>` : '<p class="empty">No booking requests yet.</p>'}</div>
      <div class="top" style="margin-top:40px"><h2 style="font-size:30px">Events on the website</h2><button class="btn small primary" id="add-ev" type="button">Add event</button></div>
      <div class="panel tbl-wrap"><table class="wide"><thead><tr><th>Title</th><th>Date</th><th>Time</th><th>Description</th><th>Seats</th><th></th></tr></thead><tbody id="evs">${evs.map((ev, i) => `<tr data-i="${i}"><td><input data-f="title" value="${esc(ev.title)}" aria-label="Title"></td><td><input data-f="date" value="${esc(ev.date)}" aria-label="Date" style="width:130px"></td><td><input data-f="time" value="${esc(ev.time)}" aria-label="Time" style="width:90px"></td><td><input data-f="desc" value="${esc(ev.desc)}" aria-label="Description" style="min-width:260px"></td><td><input data-f="seats" type="number" value="${esc(ev.seats)}" aria-label="Seats" style="width:80px"></td><td><button class="btn small" data-dele="${i}" type="button">Delete</button></td></tr>`).join('')}</tbody></table></div>`;
    main.querySelectorAll('[data-bs]').forEach((s) => s.addEventListener('change', () => { const b = store.get('bookings')[+s.closest('tr').dataset.i]; A.setStatus('booking', b.id, s.value).then(() => toast('Updated')).catch((err) => toast(err.message)); }));
    $('#evs').addEventListener('change', (e) => { const l = store.get('events'); l[+e.target.closest('tr').dataset.i][e.target.dataset.f] = e.target.value; save('events', l); });
    $$('[data-dele]').forEach((b) => b.addEventListener('click', () => { const l = store.get('events'); l.splice(+b.dataset.dele, 1); save('events', l, 'Deleted'); views.bookings(); }));
    $('#add-ev').addEventListener('click', () => { save('events', [...evs, { id: 'ev' + Date.now(), title: 'New event', date: '', time: '', desc: '', seats: 10 }], 'Added'); views.bookings(); });
  };

  /* ---------- Messages ---------- */
  views.messages = () => {
    const ms = store.get('messages');
    main.innerHTML = top('Messages', 'From the contact form and job applications.') + (ms.length ? ms.map((m, i) => `<div class="panel" style="margin-bottom:12px;${m.status === 'New' ? 'border-color:var(--accent)' : ''}"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><strong>${esc(m.name)}</strong> <span class="muted">· ${esc(m.email)} · ${esc(m.topic || m.kind)}</span></div><span class="muted" style="font-size:13px">${fmtDate(m.at)} ${fmtTime(m.at)}</span></div><p style="margin:12px 0 16px">${esc(m.message)}</p><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn small primary" href="mailto:${esc(m.email)}">Reply by email</a>${m.status === 'New' ? `<button class="btn small" data-read="${i}" type="button">Mark as read</button>` : '<span class="pill">Read</span>'}</div></div>`).join('') : '<div class="panel"><p class="empty">No messages yet.</p></div>');
    $$('[data-read]').forEach((b) => b.addEventListener('click', () => { const m = store.get('messages')[+b.dataset.read]; A.setStatus('message', m.id, 'Read').then(() => views.messages()).catch((err) => toast(err.message)); }));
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
    main.innerHTML = top('Staff', 'Owners see everything. Managers run the menu, hours, bookings and messages. Baristas see live orders.') + `
      <div class="panel tbl-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Can sign in</th><th></th></tr></thead><tbody>${st.map((s, i) => `<tr data-i="${i}">
        <td><input data-f="name" value="${esc(s.name)}" aria-label="Name"></td>
        <td>${esc(s.email)}${s.id === ME.id ? ' <span class="pill">You</span>' : ''}</td>
        <td><select data-f="role" aria-label="Role" ${s.id === ME.id ? 'disabled' : ''}>${['Owner', 'Manager', 'Barista'].map((r) => `<option ${r === s.role ? 'selected' : ''}>${r}</option>`).join('')}</select></td>
        <td><input data-f="active" type="checkbox" ${s.active !== false ? 'checked' : ''} ${s.id === ME.id ? 'disabled' : ''} aria-label="Can sign in" style="width:18px;min-height:0"></td>
        <td style="white-space:nowrap"><button class="btn small" data-pw="${i}" type="button">New password</button> ${s.id === ME.id ? '' : `<button class="btn small" data-dels="${i}" type="button">Remove</button>`}</td></tr>`).join('')}</tbody></table></div>
      <div class="panels" style="margin-top:16px">
        <form class="panel form" id="add-staff"><h3>Add a person</h3>
          <div><label for="ns-name">Name</label><input id="ns-name" name="name" required></div>
          <div><label for="ns-email">Email</label><input id="ns-email" name="email" type="email" required></div>
          <div><label for="ns-role">Role</label><select id="ns-role" name="role"><option>Barista</option><option>Manager</option><option>Owner</option></select></div>
          <div><label for="ns-pass">Starting password (8+ characters)</label><input id="ns-pass" name="password" type="text" minlength="8" required autocomplete="off"></div>
          <button class="btn primary small" type="submit">Add</button>
          <p class="muted" style="font-size:13px">Give them the password in person. They can change it from Settings after they sign in.</p>
        </form>
      </div>`;
    main.querySelector('tbody').addEventListener('change', (e) => {
      const s = st[+e.target.closest('tr').dataset.i]; const f = e.target.dataset.f;
      const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      A.updateStaff({ id: s.id, [f]: v }).then(() => toast('Saved')).catch((err) => { toast(err.message); views.staff(); });
    });
    $$('[data-pw]').forEach((b) => b.addEventListener('click', () => {
      const s = st[+b.dataset.pw]; const pw = prompt(`New password for ${s.name} (8+ characters)`);
      if (pw) A.updateStaff({ id: s.id, password: pw }).then(() => toast('Password changed')).catch((err) => toast(err.message));
    }));
    $$('[data-dels]').forEach((b) => b.addEventListener('click', () => {
      const s = st[+b.dataset.dels]; if (!confirm(`Remove ${s.name}? They won’t be able to sign in.`)) return;
      A.removeStaff(s.id).then(() => { toast('Removed'); views.staff(); }).catch((err) => toast(err.message));
    }));
    $('#add-staff').addEventListener('submit', (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      A.addStaff(f).then(() => { toast('Added'); views.staff(); }).catch((err) => toast(err.message));
    });
  };

  /* ---------- Settings ---------- */
  views.settings = () => {
    main.innerHTML = top('Settings', 'Ordering, money and delivery.') + settingsForm([['currency', 'Currency symbol'], ['taxRate', 'Tax rate (%)', 'number'], ['pickupMinutes', 'Minimum pickup time (minutes)', 'number'], ['orderingOpen', 'Online ordering', 'check'], ['deliveryEnabled', 'Delivery', 'check'], ['deliveryFee', 'Delivery fee', 'number'], ['timeZone', 'Time zone (for opening hours), e.g. Europe/Istanbul']]) + `
      <form class="panel form" id="pw-form" style="max-width:720px;margin-top:16px"><h3>Change your password</h3>
        <div class="two"><div><label for="pw-cur">Current password</label><input id="pw-cur" name="current" type="password" required autocomplete="current-password"></div><div><label for="pw-new">New password</label><input id="pw-new" name="password" type="password" minlength="8" required autocomplete="new-password"></div></div>
        <button class="btn small" type="submit">Change password</button></form>
      <div class="panel" style="max-width:720px;margin-top:16px"><h3>Payments</h3><p class="muted">Orders are paid at pickup for now. Connect a payment provider (for example Stripe or iyzico) to take card and wallet payments online.</p></div>
      <div class="panel" style="max-width:720px;margin-top:16px" ${Cafe.live ? 'hidden' : ''}><h3>Reset demo data</h3><p class="muted" style="margin-bottom:14px">Puts the menu, hours and settings back to the starting version and clears orders.</p><button class="btn small" id="reset" type="button">Reset everything</button></div>`;
    bindSettings();
    $('#pw-form').addEventListener('submit', (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); A.changePassword(f).then(() => { toast('Password changed'); e.target.reset(); }).catch((err) => toast(err.message)); });
    $('#reset').addEventListener('click', () => { if (confirm('Reset all data?')) { store.reset(); Cafe.ls.removeItem('cafe-cart'); toast('Reset'); go('overview'); } });
  };

  Object.keys(views).forEach((k) => { const render = views[k]; views[k] = () => { render(); labelTables(); }; });

  Cafe.ready.then(async () => {
    if (!Cafe.live) $('#demo-hint').hidden = false;
    let r;
    try { r = await A.me(); } catch (err) { r = { me: null }; showErr('#login-err', err.message); }
    if (r.setup) { $('#setup').hidden = false; return; }
    if (r.me) { ME = r.me; boot(); } else $('#login').hidden = false;
  });
})();
