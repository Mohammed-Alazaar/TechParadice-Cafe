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
      let unit = item.price; const chosen = []; const sel = {};
      groups.forEach((g) => { const i = +dlg.querySelector(`input[name="${g}"]:checked`).value; const c = opts[g].choices[i]; unit += c[1]; sel[g] = i; if (i) chosen.push(g === 'shot' ? 'Extra shot' : c[0]); });
      return { unit, chosen, sel };
    };
    const upd = () => { $('#opt-price', dlg).textContent = money(calc().unit); $$('label.chip', dlg).forEach((l) => l.classList.toggle('on', l.querySelector('input').checked)); };
    dlg.addEventListener('change', upd); upd();
    dlg.onclose = () => { if (dlg.returnValue === 'add') { const { unit, chosen, sel } = calc(); cart.add({ id: item.id, name: item.name, img: item.img, unit, qty: 1, opts: chosen.join(', '), sel }); toast(`${item.name} added`); } };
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
    $('#co-promo-apply').addEventListener('click', async () => {
      const code = $('#co-promo').value.trim().toUpperCase(); if (!code) return;
      try { promo = await Cafe.api.checkPromo(code); toast('Code applied'); } catch (err) { promo = null; toast(err.message); }
      draw();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      draw(); if (!cart.items().length) return;
      const f = Object.fromEntries(new FormData(form));
      const btn = $('#co-submit'); btn.disabled = true; btn.textContent = 'Placing your order…';
      try {
        const r = await Cafe.api.placeOrder({ ...f, promo: promo?.code || '', items: cart.items() });
        let recent = []; try { recent = JSON.parse(Cafe.ls.getItem('cafe-recent') || '[]'); } catch (x) { /* ignore */ }
        Cafe.ls.setItem('cafe-recent', JSON.stringify([{ id: r.id, t: r.token, at: Date.now() }, ...recent].slice(0, 10)));
        if (!Cafe.live && f.email) Cafe.ls.setItem('cafe-me', f.email.trim().toLowerCase());
        cart.clear();
        location.href = `order.html?track=${encodeURIComponent(r.id)}&t=${encodeURIComponent(r.token)}`;
      } catch (err) {
        toast(err.message); btn.textContent = 'Place order'; draw();
      }
    });
    draw();
    const qs = new URLSearchParams(location.search);
    if (qs.get('track')) showTracking(qs.get('track'), qs.get('t') || '');
  }

  function showTracking(id, token) {
    const box = $('#tracking');
    $('#order-form-wrap').hidden = true; box.hidden = false;
    const stages = ['New', 'Preparing', 'Ready', 'Collected'];
    let timer = null;
    const draw = async () => {
      let cur;
      try { cur = await Cafe.api.trackOrder(id, token); } catch (err) {
        $('#trk-status').textContent = err.message; $('#trk-id').textContent = '#' + id; clearInterval(timer); return;
      }
      const i = Math.max(0, stages.indexOf(cur.status));
      $('#trk-id').textContent = '#' + cur.id;
      $('#trk-status').textContent = { New: 'We’ve got your order', Preparing: 'Your order is being made', Ready: 'Ready at the pickup shelf', Collected: 'Enjoy, see you soon', Cancelled: 'This order was cancelled' }[cur.status] || cur.status;
      $('#trk-steps').innerHTML = stages.map((s, j) => `<span class="${j <= i && cur.status !== 'Cancelled' ? 'on' : ''}"></span>`).join('');
      $('#trk-labels').innerHTML = stages.map((s) => `<span style="flex:1">${s}</span>`).join('');
      $('#trk-items').innerHTML = cur.items.map((l) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span>${l.qty} × ${esc(l.name)}${l.opts ? ` <span class="muted">(${esc(l.opts)})</span>` : ''}</span><span>${money(l.unit * l.qty)}</span></div>`).join('') + `<div style="display:flex;justify-content:space-between;padding-top:12px;font-weight:600"><span>Total, pay at pickup</span><span>${money(cur.total)}</span></div>`;
      $('#trk-when').textContent = `${cur.type}${cur.type === 'Dine-in' && cur.table ? ' · table ' + cur.table : ''} · ${cur.time}`;
      if (['Collected', 'Cancelled'].includes(cur.status)) clearInterval(timer);
    };
    draw(); timer = setInterval(draw, 5000);
  }

  async function renderAccount() {
    const box = $('#account'); if (!box) return;
    let mode = 'login';
    const form = $('#signin-form');
    const setMode = (m) => {
      mode = m;
      $$('[data-join]', form).forEach((el) => { el.hidden = m !== 'join'; el.querySelectorAll('input').forEach((i) => (i.required = m === 'join' && i.name === 'name')); });
      $('#signin-title').textContent = m === 'join' ? 'Create your account' : 'Sign in';
      $('#signin-go').textContent = m === 'join' ? 'Create account' : 'Sign in';
      $('#signin-switch').textContent = m === 'join' ? 'I already have an account' : 'New here? Create an account';
      form.password.autocomplete = m === 'join' ? 'new-password' : 'current-password';
    };
    $('#signin-switch').addEventListener('click', () => setMode(mode === 'join' ? 'login' : 'join'));
    setMode('login');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      try { await (mode === 'join' ? Cafe.api.account.register(f) : Cafe.api.account.login(f)); location.reload(); }
      catch (err) { toast(err.message); }
    });
    $('#signout')?.addEventListener('click', async () => { await Cafe.api.account.logout(); location.reload(); });

    let me = null;
    try { me = await Cafe.api.account.me(); } catch (err) { toast(err.message); }
    $('#signin').hidden = !!me; box.hidden = !me;
    if (!me) return;
    const orders = me.orders; const points = me.points;
    $('#acc-email').textContent = me.customer.name ? `${me.customer.name} (${me.customer.email})` : me.customer.email;
    $('#acc-points').textContent = points;
    $('#acc-next').textContent = Math.max(0, 500 - (points % 500));
    $('#acc-bar').style.width = ((points % 500) / 5) + '%';
    $('#acc-orders').innerHTML = orders.length ? orders.map((o) => `<div style="display:grid;grid-template-columns:1fr auto auto;gap:16px;align-items:center;padding:18px 0;border-bottom:1px solid var(--line)"><div><div style="font-weight:500">#${esc(o.id)} · ${new Date(o.createdAt).toLocaleDateString()} · ${esc(o.status)}</div><div class="muted" style="font-size:14px">${o.items.map((l) => l.qty + ' × ' + esc(l.name)).join(', ')}</div></div><span>${money(o.total)}</span><button class="btn small" type="button" data-reorder="${esc(o.id)}">Reorder</button></div>`).join('') : '<p class="muted">No orders yet. Orders you place while signed in show up here.</p>';
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-reorder]'); if (!b) return;
      const o = orders.find((x) => x.id === b.dataset.reorder);
      const list = menu();
      o.items.forEach((l) => { const m = list.find((x) => x.id === l.id); if (m && m.available) cart.add({ id: l.id, name: l.name, img: l.img, unit: l.unit, qty: l.qty, opts: l.opts, sel: l.sel || {} }); });
      toast('Added to your order'); openDrawer(true);
    });
  }

  /* Generic forms: contact, events, reservations, newsletter, careers */
  $$('form[data-save]').forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    if (form.dataset.kind) f.kind = form.dataset.kind;
    const btn = form.querySelector('[type=submit]'); btn.disabled = true;
    try {
      await Cafe.api.submitForm(form.dataset.save, f);
      form.reset();
      const n = form.querySelector('.notice'); if (n) n.classList.add('show');
      toast(form.dataset.thanks || 'Thanks, we’ve got it');
    } catch (err) { toast(err.message); }
    btn.disabled = false;
  }));

  function renderEvents() {
    const box = $('#events-list'); if (!box) return;
    box.innerHTML = store.get('events').map((ev, i) => `<article class="card" style="display:grid;gap:12px"><span class="eyebrow">${esc(ev.date)} · ${esc(ev.time)}</span><h3 style="font-size:28px">${esc(ev.title)}</h3><p class="muted">${esc(ev.desc)}</p><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="muted" style="font-size:14px">${esc(ev.seats)} seats</span><a class="btn small" href="#book" data-event="${esc(ev.title)}">Save a seat</a></div></article>`).join('');
    box.addEventListener('click', (e) => { const a = e.target.closest('[data-event]'); if (a) { const sel = $('#book-what'); if (sel) sel.value = a.dataset.event; } });
    const sel = $('#book-what'); if (sel) sel.innerHTML = ['Table reservation', 'Private event', 'Catering order', ...store.get('events').map((e) => e.title)].map((x) => `<option>${esc(x)}</option>`).join('');
  }

  /* ---------- Demo notice ----------
     Opens once on the first visit. After that a small "Demo" tab on the
     screen edge reopens it, on every page. */
  function demoNotice() {
    const KEY = 'cafe-demo-seen';
    const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
    const mark = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ } };
    const dlg = document.createElement('dialog');
    dlg.className = 'demo-dialog'; dlg.setAttribute('aria-labelledby', 'demo-title');
    dlg.innerHTML = `<div class="body">
      <span class="eyebrow">Demo site</span>
      <h2 id="demo-title" style="font-size:32px">Welcome! This is a live demo.</h2>
      <p class="muted">You’re looking at a sample café website. Browse the menu and try ordering. Orders placed here are not real, so nothing is prepared or charged.</p>
      <p class="muted">Want to see the other side? Sign in to the staff dashboard, where the café manages its orders, menu, opening hours and more.</p>
      <dl class="demo-login">
        <div><dt>Email</dt><dd><code>staff@paradicecafe.com</code></dd></div>
        <div><dt>Password</dt><dd><code>12341234</code></dd></div>
      </dl>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <a class="btn primary" href="/admin/">Open the staff dashboard</a>
        <button class="btn" type="button" data-close>Keep browsing</button>
      </div>
      <p class="muted" style="font-size:13px">You can reopen this anytime from the Demo tab on the edge of the screen.</p>
    </div>`;
    const tab = document.createElement('button');
    tab.type = 'button'; tab.className = 'demo-tab';
    tab.setAttribute('aria-label', 'About this demo and the staff dashboard login');
    tab.innerHTML = '<span>Demo</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    document.body.append(dlg, tab);
    const open = () => { tab.hidden = true; if (!dlg.open) dlg.showModal(); };
    dlg.addEventListener('close', () => { mark(); tab.hidden = false; });
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
    tab.addEventListener('click', open);
    // Website previews (e.g. on techparadice.com) load the page with
    // ?screenshot=1. Show the page as if "Keep browsing" was clicked.
    const screenshot = new URLSearchParams(location.search).get('screenshot') === '1';
    if (seen() || screenshot) tab.hidden = false; else open();
  }
  demoNotice();

  Cafe.ready.then(() => {
    applySettings(); renderCart(); renderFeatured(); renderMenu(); renderOrder(); renderAccount(); renderEvents();
    window.addEventListener('cafe:change', () => { applySettings(); renderFeatured(); });
  });
})();
