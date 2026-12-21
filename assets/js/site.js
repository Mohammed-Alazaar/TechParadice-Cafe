/* Public site behaviour: header, cart, item options, ordering, forms. */
(function () {
  const { store, money, imgUrl, esc, todayHours } = window.Cafe;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = document.body.dataset.page;

  /* ---------- Toast ---------- */
  const toast = (msg) => {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
  };

  /* ---------- Settings into the page ---------- */
  function applySettings() {
    const s = store.get('settings');
    $$('[data-set]').forEach((el) => { const v = s[el.dataset.set]; if (v !== undefined) el.textContent = v; });
    const t = todayHours();
    $$('[data-today]').forEach((el) => { el.textContent = t.h && !t.h.closed ? `${t.h.open} – ${t.h.close}` : 'Closed today'; });
    $$('[data-status]').forEach((el) => { el.textContent = t.label; });
    $$('.announce .dot').forEach((d) => d.classList.toggle('closed', !t.open));
    $$('[data-hours]').forEach((el) => {
      el.innerHTML = store.get('hours').map((h) => `<div style="display:flex;justify-content:space-between;gap:24px;padding:10px 0;border-bottom:1px solid var(--line)"><span>${esc(h.day)}</span><span class="muted">${h.closed ? 'Closed' : esc(h.open) + ' – ' + esc(h.close)}</span></div>`).join('');
    });
    document.title = document.title.replace(/Paradice Café/g, s.name);
  }

  /* ---------- Header ---------- */
  const header = $('.site-header');
  if (header) window.addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 8), { passive: true });
  const toggle = $('.menu-toggle');
  if (toggle) toggle.addEventListener('click', () => {
    const nav = $('.mobile-nav'); const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });

  /* ---------- Cart ---------- */
  const CART = 'cafe-cart';
  const cart = {
    items() { try { return JSON.parse(Cafe.ls.getItem(CART) || '[]'); } catch { return []; } },
    save(list) { Cafe.ls.setItem(CART, JSON.stringify(list)); renderCart(); },
    add(line) {
      const list = cart.items();
      const same = list.find((l) => l.id === line.id && l.opts === line.opts);
      if (same) same.qty += line.qty; else list.push(line);
      cart.save(list);
    },
    setQty(i, q) { const list = cart.items(); if (q <= 0) list.splice(i, 1); else list[i].qty = q; cart.save(list); },
    clear() { cart.save([]); },
    subtotal() { return cart.items().reduce((a, l) => a + l.unit * l.qty, 0); },
    count() { return cart.items().reduce((a, l) => a + l.qty, 0); }
  };
  window.CafeCart = cart;

  function renderCart() {
    const n = cart.count();
    $$('.cart-btn .count').forEach((c) => { c.textContent = n; c.classList.toggle('show', n > 0); });
    const box = $('#drawer-items'); if (!box) return;
    const list = cart.items();
    box.innerHTML = list.length ? list.map((l, i) => `
      <div class="line-item">
        <div class="pic" style="${l.img ? `background-image:url('${imgUrl(l.img)}')` : ''}"></div>
        <div><div style="font-family:var(--serif);font-size:18px">${esc(l.name)}</div>
          ${l.opts ? `<div class="muted" style="font-size:13px">${esc(l.opts)}</div>` : ''}
          <div class="qty" style="margin-top:8px"><button type="button" aria-label="Remove one" data-q="${i}" data-d="-1">−</button><span>${l.qty}</span><button type="button" aria-label="Add one" data-q="${i}" data-d="1">+</button></div>
        </div>
        <div style="font-weight:500">${money(l.unit * l.qty)}</div>
      </div>`).join('') : '<p class="muted" style="padding:32px 0">Your order is empty. Pick something from the menu.</p>';
    $('#drawer-total').textContent = money(cart.subtotal());
    $('#drawer-checkout').classList.toggle('soldout', !list.length);
  }
  document.addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]');
    if (q) { const i = +q.dataset.q; const l = cart.items()[i]; cart.setQty(i, l.qty + +q.dataset.d); }
    if (e.target.closest('.cart-btn')) openDrawer(true);
    if (e.target.closest('[data-close-drawer]')) openDrawer(false);
  });
  function openDrawer(open) {
    $('.drawer')?.classList.toggle('open', open); $('.drawer-bg')?.classList.toggle('open', open);
    if (open) $('.drawer .x')?.focus();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openDrawer(false); });

  /* ---------- Product cards ---------- */
  const menu = () => store.get('menu');
  function card(item, i) {
    const alt = ['', 'alt1', 'alt2', 'alt3'][i % 4];
    return `<article class="product lift ${item.available ? '' : 'soldout'}">
      <div class="pic arch ${alt}" role="img" aria-label="${esc(item.name)}" style="${item.img ? `background-image:url('${imgUrl(item.img)}')` : ''}"></div>
      <div class="row"><span class="name">${esc(item.name)}</span><span class="price">${item.available ? money(item.price) : 'Sold out'}</span></div>
      <p class="desc">${esc(item.desc)}</p>
      <div class="foot"><div class="tags">${(item.tags || []).map((t) => `<span class="tag ${/nuts|contains/i.test(t) ? 'warn' : ''}">${esc(t)}</span>`).join('')}</div>
      <button class="add" type="button" data-add="${esc(item.id)}" aria-label="Add ${esc(item.name)} to order">+</button></div>
    </article>`;
  }

  /* ---------- Item options dialog ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const item = menu().find((m) => m.id === b.dataset.add); if (!item) return;
    const groups = (item.options || '').split(',').filter(Boolean);
    if (!groups.length) { cart.add({ id: item.id, name: item.name, img: item.img, unit: item.price, qty: 1, opts: '' }); toast(`${item.name} added`); return; }
    openOptions(item, groups);
  });
  function openOptions(item, groups) {
    let dlg = $('#opt-dialog');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'opt-dialog'; dlg.setAttribute('aria-labelledby', 'opt-title'); document.body.append(dlg); }
    const opts = store.get('options');
    dlg.innerHTML = `<form method="dialog">
      <div class="pic" style="${item.img ? `background-image:url('${imgUrl(item.img)}')` : ''}"></div>
      <div class="body">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:baseline"><h3 id="opt-title">${esc(item.name)}</h3><span class="muted" id="opt-price"></span></div>
        <p class="muted" style="font-size:14px">${esc(item.desc)}</p>
        ${groups.map((g) => `<fieldset><legend>${esc(opts[g].label)}</legend><div class="chips">${opts[g].choices.map((c, i) => `<label class="chip ${i ? '' : 'on'}" style="margin:0;display:inline-flex;align-items:center"><input type="radio" name="${g}" value="${i}" ${i ? '' : 'checked'} style="position:absolute;opacity:0;width:1px;min-height:0">${esc(c[0])}${c[1] ? ' +' + money(c[1]) : ''}</label>`).join('')}</div></fieldset>`).join('')}
        <div style="display:flex;gap:12px;margin-top:6px"><button class="btn" value="cancel" type="submit">Cancel</button><button class="btn primary" style="flex:1" value="add" type="submit">Add to order</button></div>
      </div></form>`;
    const calc = () => {
      let unit = item.price; const chosen = [];
      groups.forEach((g) => { const i = +dlg.querySelector(`input[name="${g}"]:checked`).value; const c = opts[g].choices[i]; unit += c[1]; if (i) chosen.push(g === 'shot' ? 'Extra shot' : c[0]); });
      return { unit, chosen };
    };
    const upd = () => { $('#opt-price', dlg).textContent = money(calc().unit); $$('label.chip', dlg).forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); };
    dlg.addEventListener('change', upd); upd();
    dlg.onclose = () => { if (dlg.returnValue === 'add') { const { unit, chosen } = calc(); cart.add({ id: item.id, name: item.name, img: item.img, unit, qty: 1, opts: chosen.join(', ') }); toast(`${item.name} added`); } };
    dlg.showModal();
  }

  /* ---------- Pages ---------- */
  function renderFeatured() {
    const box = $('#featured'); if (!box) return;
    box.innerHTML = menu().filter((m) => m.featured).slice(0, 3).map(card).join('');
  }

  function renderMenu() {
    const box = $('#menu-list'); if (!box) return;
    const cats = store.get('categories');
    const chips = $('#menu-chips'); const search = $('#menu-search'); const diet = $('#menu-diet');
    let cur = new URLSearchParams(location.search).get('cat') || 'All';
    chips.innerHTML = ['All', ...cats].map((c) => `<button class="chip" type="button" aria-pressed="${c === cur}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
    const draw = () => {
      const q = (search.value || '').toLowerCase(); const d = diet.value;
      const list = menu().filter((m) => (cur === 'All' || m.cat === cur) && (!q || (m.name + m.desc).toLowerCase().includes(q)) && (!d || (m.tags || []).includes(d)));
      const groups = cur === 'All' ? cats : [cur];
      box.innerHTML = groups.map((c) => {
        const items = list.filter((m) => m.cat === c); if (!items.length) return '';
        return `<section style="margin-bottom:96px"><div class="head" style="margin-bottom:40px"><h2 style="font-size:44px">${esc(c)}</h2><span class="eyebrow">${items.length} item${items.length > 1 ? 's' : ''}</span></div><div class="grid cols-4">${items.map(card).join('')}</div></section>`;
      }).join('') || '<p class="muted">Nothing matches that search.</p>';
    };
    chips.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; cur = b.dataset.cat; $$('[data-cat]', chips).forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    search.addEventListener('input', draw); diet.addEventListener('change', draw);
    draw();
  }

  function renderOrder() {
    const form = $('#checkout'); if (!form) return;
    const s = store.get('settings');
    const lines = $('#co-lines');
    if (!s.deliveryEnabled) $('#type-delivery')?.closest('label')?.remove();
    // Time slots
    const slots = $('#co-time'); const now = new Date(); const t = todayHours();
    const opts = ['As soon as possible'];
    if (t.h && !t.h.closed) {
      const [ch, cm] = t.h.close.split(':').map(Number);
      const d = new Date(now); d.setMinutes(Math.ceil((d.getMinutes() + s.pickupMinutes) / 15) * 15, 0, 0);
      while (d.getHours() * 60 + d.getMinutes() <= ch * 60 + cm - 15 && opts.length < 24) { opts.push(d.toTimeString().slice(0, 5)); d.setMinutes(d.getMinutes() + 15); }
    }
    slots.innerHTML = opts.map((o) => `<option>${o}</option>`).join('');
    let promo = null;
    const draw = () => {
      const list = cart.items();
      lines.innerHTML = list.length ? list.map((l, i) => `<div class="line-item"><div class="pic" style="${l.img ? `background-image:url('${imgUrl(l.img)}')` : ''}"></div><div><div style="font-family:var(--serif);font-size:18px">${esc(l.name)}</div>${l.opts ? `<div class="muted" style="font-size:13px">${esc(l.opts)}</div>` : ''}<div class="qty" style="margin-top:8px"><button type="button" aria-label="Remove one" data-q="${i}" data-d="-1">−</button><span>${l.qty}</span><button type="button" aria-label="Add one" data-q="${i}" data-d="1">+</button></div></div><div style="font-weight:500">${money(l.unit * l.qty)}</div></div>`).join('') : '<p class="muted" style="padding:24px 0">Your order is empty. <a href="menu.html">Browse the menu</a>.</p>';
      const sub = cart.subtotal();
      const disc = promo ? (promo.type === 'percent' ? sub * promo.value / 100 : Math.min(sub, promo.value)) : 0;
      const del = form.type.value === 'Delivery' ? s.deliveryFee : 0;
      const tax = (sub - disc) * (s.taxRate / 100);
      const total = sub - disc + del + tax;
      $('#co-totals').innerHTML = `<div><span>Subtotal</span><span>${money(sub)}</span></div>${disc ? `<div><span>Discount (${esc(promo.code)})</span><span>−${money(disc)}</span></div>` : ''}${del ? `<div><span>Delivery</span><span>${money(del)}</span></div>` : ''}${tax ? `<div><span>Tax</span><span>${money(tax)}</span></div>` : ''}<div class="grand"><span>Total</span><span>${money(total)}</span></div>`;
      $('#co-submit').disabled = !list.length || !s.orderingOpen;
      $('#co-address').hidden = form.type.value !== 'Delivery';
      $('#co-table').hidden = form.type.value !== 'Dine-in';
      return { sub, disc, del, tax, total };
    };
    if (!s.orderingOpen) $('#co-paused').classList.add('show');
    window.addEventListener('storage', draw);
    const orig = cart.save; cart.save = (l) => { orig(l); draw(); };
    form.addEventListener('change', draw);
    $('#co-promo-apply').addEventListener('click', () => {
      const code = $('#co-promo').value.trim().toUpperCase();
      promo = store.get('promos').find((p) => p.active && p.code === code) || null;
      toast(promo ? 'Code applied' : 'That code isn’t valid'); draw();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const tot = draw(); if (!cart.items().length) return;
      const f = Object.fromEntries(new FormData(form));
      const id = 'A' + String(Date.now()).slice(-5);
      const order = { id, createdAt: new Date().toISOString(), status: 'New', type: f.type, time: f.time, table: f.table || '', address: f.address || '', customer: { name: f.name, phone: f.phone, email: (f.email || '').toLowerCase() }, notes: f.notes, items: cart.items(), ...tot, promo: promo?.code || '' };
      store.set('orders', [order, ...store.get('orders')]);
      if (order.customer.email) {
        const cs = store.get('customers'); const c = cs.find((x) => x.email === order.customer.email);
        if (c) { c.orders += 1; c.spent += tot.total; c.name = f.name; } else cs.push({ name: f.name, email: order.customer.email, phone: f.phone, orders: 1, spent: tot.total, joined: order.createdAt });
        store.set('customers', cs);
        Cafe.ls.setItem('cafe-me', order.customer.email);
      }
      cart.clear();
      location.href = `order.html?track=${id}`;
    });
    draw();
    const track = new URLSearchParams(location.search).get('track');
    if (track) showTracking(track);
  }

  function showTracking(id) {
    const box = $('#tracking'); const o = store.get('orders').find((x) => x.id === id); if (!o) return;
    $('#order-form-wrap').hidden = true; box.hidden = false;
    const stages = ['New', 'Preparing', 'Ready', 'Collected'];
    const draw = () => {
      store.reload(); const cur = store.get('orders').find((x) => x.id === id) || o;
      const i = Math.max(0, stages.indexOf(cur.status));
      $('#trk-id').textContent = '#' + cur.id;
      $('#trk-status').textContent = { New: 'We’ve got your order', Preparing: 'Your order is being made', Ready: 'Ready at the pickup shelf', Collected: 'Enjoy, see you soon', Cancelled: 'This order was cancelled' }[cur.status] || cur.status;
      $('#trk-steps').innerHTML = stages.map((s, j) => `<span class="${j <= i && cur.status !== 'Cancelled' ? 'on' : ''}"></span>`).join('');
      $('#trk-labels').innerHTML = stages.map((s) => `<span style="flex:1">${s}</span>`).join('');
      $('#trk-items').innerHTML = cur.items.map((l) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span>${l.qty} × ${esc(l.name)}${l.opts ? ` <span class="muted">(${esc(l.opts)})</span>` : ''}</span><span>${money(l.unit * l.qty)}</span></div>`).join('') + `<div style="display:flex;justify-content:space-between;padding-top:12px;font-weight:600"><span>Total</span><span>${money(cur.total)}</span></div>`;
      $('#trk-when').textContent = `${cur.type}${cur.type === 'Dine-in' && cur.table ? ' · table ' + cur.table : ''} · ${cur.time}`;
    };
    draw(); window.addEventListener('cafe:change', draw); setInterval(draw, 4000);
  }

  function renderAccount() {
    const box = $('#account'); if (!box) return;
    const me = Cafe.ls.getItem('cafe-me');
    $('#signin').hidden = !!me; box.hidden = !me;
    $('#signin-form')?.addEventListener('submit', (e) => { e.preventDefault(); Cafe.ls.setItem('cafe-me', e.target.email.value.trim().toLowerCase()); location.reload(); });
    $('#signout')?.addEventListener('click', () => { Cafe.ls.removeItem('cafe-me'); location.reload(); });
    if (!me) return;
    const orders = store.get('orders').filter((o) => o.customer.email === me);
    const spent = orders.reduce((a, o) => a + o.total, 0);
    const points = Math.floor(spent * 10);
    $('#acc-email').textContent = me;
    $('#acc-points').textContent = points;
    $('#acc-next').textContent = Math.max(0, 500 - (points % 500));
    $('#acc-bar').style.width = ((points % 500) / 5) + '%';
    $('#acc-orders').innerHTML = orders.length ? orders.map((o) => `<div style="display:grid;grid-template-columns:1fr auto auto;gap:16px;align-items:center;padding:18px 0;border-bottom:1px solid var(--line)"><div><div style="font-weight:500">#${o.id} · ${new Date(o.createdAt).toLocaleDateString()}</div><div class="muted" style="font-size:14px">${o.items.map((l) => l.qty + ' × ' + esc(l.name)).join(', ')}</div></div><span>${money(o.total)}</span><button class="btn small" type="button" data-reorder="${o.id}">Reorder</button></div>`).join('') : '<p class="muted">No orders yet.</p>';
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-reorder]'); if (!b) return; const o = orders.find((x) => x.id === b.dataset.reorder); o.items.forEach((l) => cart.add({ ...l })); toast('Added to your order'); openDrawer(true); });
  }

  /* Generic forms: contact, events, reservations, newsletter, careers */
  $$('form[data-save]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    const key = form.dataset.save; const f = Object.fromEntries(new FormData(form));
    const list = store.get(key) || [];
    store.set(key, [{ id: Date.now(), at: new Date().toISOString(), kind: form.dataset.kind || key, status: 'New', ...f }, ...list]);
    form.reset();
    const n = form.querySelector('.notice') || form.nextElementSibling; if (n && n.classList.contains('notice')) n.classList.add('show');
    toast(form.dataset.thanks || 'Thanks, we’ve got it');
  }));

  function renderEvents() {
    const box = $('#events-list'); if (!box) return;
    box.innerHTML = store.get('events').map((ev, i) => `<article class="card" style="display:grid;gap:12px"><span class="eyebrow">${esc(ev.date)} · ${esc(ev.time)}</span><h3 style="font-size:28px">${esc(ev.title)}</h3><p class="muted">${esc(ev.desc)}</p><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="muted" style="font-size:14px">${esc(ev.seats)} seats</span><a class="btn small" href="#book" data-event="${esc(ev.title)}">Save a seat</a></div></article>`).join('');
    box.addEventListener('click', (e) => { const a = e.target.closest('[data-event]'); if (a) { const sel = $('#book-what'); if (sel) sel.value = a.dataset.event; } });
    const sel = $('#book-what'); if (sel) sel.innerHTML = ['Table reservation', 'Private event', 'Catering order', ...store.get('events').map((e) => e.title)].map((x) => `<option>${esc(x)}</option>`).join('');
  }

  applySettings(); renderCart(); renderFeatured(); renderMenu(); renderOrder(); renderAccount(); renderEvents();
  window.addEventListener('cafe:change', () => { applySettings(); renderFeatured(); });
})();
