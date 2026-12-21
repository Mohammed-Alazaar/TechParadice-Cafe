"""Builds the static pages of the cafe website.

Run:  python3 _build/build.py   (from the site folder)
Edit the shared header, footer and page bodies here, then rebuild.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NAME = "Paradice Café"

NAV = [("menu.html", "Menu"), ("order.html", "Order"), ("visit.html", "Visit"), ("story.html", "Our story"), ("events.html", "Events"), ("contact.html", "Contact")]

LATTE = """<svg viewBox="0 0 400 400" role="img" aria-label="A latte with heart latte art, seen from above">
<rect x="300" y="250" width="20" height="110" rx="10" fill="#C9B49B" transform="rotate(-35 310 305)"/>
<circle cx="200" cy="200" r="172" fill="#FBF7F2"/><circle cx="200" cy="200" r="154" fill="none" stroke="#E4D7C6" stroke-width="2"/>
<rect x="316" y="178" width="56" height="44" rx="22" fill="#FBF7F2" stroke="#E4D7C6" stroke-width="2"/>
<circle cx="200" cy="200" r="126" fill="#FFFFFF" stroke="#E4D7C6" stroke-width="2"/><circle cx="200" cy="200" r="110" fill="#7A4A2A"/>
<circle cx="200" cy="200" r="110" fill="none" stroke="#9A6440" stroke-width="10"/>
<path d="M200 292 C130 244 112 186 146 160 C170 142 196 156 200 182 C204 156 230 142 254 160 C288 186 270 244 200 292 Z" fill="#F3E3CC"/>
<path d="M200 262 C156 230 146 194 166 180 C182 170 196 180 200 196 C204 180 218 170 234 180 C254 194 244 230 200 262 Z" fill="none" stroke="#C89B6D" stroke-width="3"/>
<path d="M200 128 L200 284" stroke="#F3E3CC" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>"""

BAG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>'
BURGER = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 8h16M4 16h16"/></svg>'


def pic(img, cls="", label="", style=""):
    bg = f"background-image:url('assets/img/{img}.jpg');" if img else ""
    return f'<div class="pic {cls}" role="img" aria-label="{label}" style="{bg}{style}"></div>'


def layout(file, title, desc, body, page=""):
    nav = "".join(f'<a href="{h}"{" aria-current=\"page\"" if h == file else ""}>{t}</a>' for h, t in NAV)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:image" content="assets/img/og.jpg">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%231F1915'/%3E%3Cpath d='M16 23c-5-3.4-6-7.6-3.6-9.4 1.7-1.3 3.4-.3 3.6 1.5.2-1.8 1.9-2.8 3.6-1.5 2.4 1.8 1.4 6-3.6 9.4z' fill='%23F3E3CC'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body data-page="{page}">
<a class="skip" href="#main">Skip to content</a>
<div class="announce"><span class="dot"></span><span data-status>Open now</span> · <span data-set="announcement">Order ahead and skip the line</span></div>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="index.html" data-set="name">{NAME}</a>
    <nav class="nav" aria-label="Main">{nav}</nav>
    <div class="header-actions">
      <a class="btn small order-cta" href="order.html">Order ahead</a>
      <a class="cart-btn" href="account.html" aria-label="Your account"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></a>
      <button class="cart-btn" type="button" aria-label="Open your order">{BAG}<span class="count">0</span></button>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">{BURGER}</button>
    </div>
  </div>
  <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile">{nav}<a href="account.html">Account</a></nav>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="foot-grid">
      <div><a class="brand" href="index.html" data-set="name">{NAME}</a><p class="muted" style="margin-top:12px;max-width:320px" data-set="tagline">Specialty coffee, fresh bakes and a warm place to land.</p></div>
      <div><h4>Visit</h4><ul><li><a href="menu.html">Menu</a></li><li><a href="order.html">Order online</a></li><li><a href="visit.html">Hours &amp; location</a></li><li><a href="account.html">Rewards</a></li></ul></div>
      <div><h4>Cafe</h4><ul><li><a href="story.html">Our story</a></li><li><a href="events.html">Events &amp; catering</a></li><li><a href="gallery.html">Gallery</a></li><li><a href="careers.html">Careers</a></li></ul></div>
      <div><h4>Help</h4><ul><li><a href="contact.html">Contact</a></li><li><a href="faq.html">FAQ</a></li><li><a href="legal.html#allergens">Allergens</a></li><li><a href="legal.html">Privacy &amp; terms</a></li></ul></div>
    </div>
    <div class="foot-bottom"><span>© 2026 <span data-set="name">{NAME}</span> · <span data-set="address">[STREET ADDRESS]</span>, <span data-set="city">[CITY]</span></span><span><a href="#" data-ig>Instagram</a> · <a href="admin/index.html">Staff login</a></span></div>
  </div>
</footer>
<div class="drawer-bg" data-close-drawer></div>
<aside class="drawer" aria-label="Your order">
  <header><h3>Your order</h3><button class="x" type="button" data-close-drawer aria-label="Close">×</button></header>
  <div class="items" id="drawer-items"></div>
  <footer><div class="totals"><div class="grand" style="border:0;margin:0;padding:0 0 16px"><span>Subtotal</span><span id="drawer-total"></span></div></div><a class="btn primary block" id="drawer-checkout" href="order.html">Checkout</a></footer>
</aside>
<script src="assets/js/data.js"></script>
<script src="assets/js/site.js"></script>
</body>
</html>
"""


def hero(eyebrow, h1, lead=""):
    return f'<section class="page-hero"><div class="wrap"><p class="eyebrow">{eyebrow}</p><h1 style="margin-top:20px">{h1}</h1>{f"<p class=\"lead\">{lead}</p>" if lead else ""}</div></section>'


PAGES = {}

PAGES["index.html"] = (f"{NAME} · Specialty coffee and fresh bakes", "Specialty coffee, pastries baked every morning and a calm place to stay. Order ahead for pickup.", "home", f"""
<section class="hero"><div class="wrap">
  <h1>Coffee, <em class="accent">slowly.</em></h1>
  <div class="hero-row">
    <div class="hero-side">
      <span class="eyebrow">No. 01 · This week</span>
      <span class="big">Signature Latte</span>
      <span class="muted" style="font-size:15px">Double espresso, steamed milk and our house caramel.</span>
      <a class="link" href="menu.html" style="margin-top:12px">Order now</a>
    </div>
    <div class="hero-cup pic arch lift"><img src="assets/img/coffee-beans.jpg" alt="Roasted coffee beans falling onto a pile of beans" width="1086" height="1448" fetchpriority="high"></div>
    <div class="hero-side right">
      <span class="eyebrow">Open today</span>
      <span class="big" data-today>07:00 – 19:00</span>
      <span class="muted" style="font-size:15px"><span data-set="address">[STREET ADDRESS]</span><br><span data-set="city">[CITY]</span></span>
      <a class="link" href="visit.html" style="margin-top:12px">Directions</a>
    </div>
  </div>
</div></section>

<section class="section rule"><div class="wrap">
  <div class="head"><h2>On the counter</h2><a class="link" href="menu.html">Full menu</a></div>
  <div class="grid" id="featured"></div>
</div></section>

<section class="band"><div class="narrow center section">
  <p class="eyebrow">Our story</p>
  <p class="statement" style="margin-top:28px">We roast in small batches, bake every morning, and keep the room <em>quiet enough to stay.</em></p>
  <a class="link" href="story.html" style="display:inline-block;margin-top:44px">Read our story</a>
</div></section>

<section class="section"><div class="wrap">
  <div class="split">
    {pic('interior', 'round', 'Inside the cafe', 'aspect-ratio:4/5')}
    <div class="stack">
      <p class="eyebrow">Order ahead</p>
      <h2>Your cup, ready when you walk in.</h2>
      <p class="lead">Pick your drink, choose a pickup time and skip the line. Earn points on every order and reorder your usual in one tap.</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;padding-top:16px"><a class="btn primary" href="order.html">Start an order</a><a class="btn" href="account.html">Join rewards</a></div>
    </div>
  </div>
</div></section>

<section class="rule section tight"><div class="wrap info">
  <div><p class="eyebrow">Find us</p><p class="val"><span data-set="address">[STREET ADDRESS]</span><br><span data-set="city">[CITY]</span></p></div>
  <div><p class="eyebrow">Today</p><p class="val" data-today>07:00 – 19:00</p></div>
  <div><p class="eyebrow">Say hello</p><p class="val"><span data-set="phone">[PHONE]</span><br><span data-set="email">[EMAIL]</span></p></div>
  <div style="display:flex;align-items:flex-end"><a class="btn primary" href="order.html">Order for pickup</a></div>
</div></section>
""")

PAGES["menu.html"] = (f"Menu · {NAME}", "Coffee, tea, fresh bakes and brunch. See prices, dietary tags and order ahead.", "menu", f"""
{hero('The menu', 'Made to <em class="accent">order.</em>', 'Everything on this page can be ordered ahead for pickup. Tap + to add it to your order.')}
<section style="padding-bottom:40px"><div class="wrap" style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:center">
  <div class="chips" id="menu-chips" role="group" aria-label="Category"></div>
  <div style="display:flex;gap:12px;flex-wrap:wrap">
    <div><label for="menu-search" class="skip">Search the menu</label><input id="menu-search" type="search" placeholder="Search the menu" style="width:220px"></div>
    <div><label for="menu-diet" class="skip">Dietary</label><select id="menu-diet" style="width:180px"><option value="">All diets</option><option>Vegan</option><option>Gluten-free</option></select></div>
  </div>
</div></section>
<section style="padding-bottom:40px"><div class="wrap" id="menu-list"></div></section>
<section class="rule section tight"><div class="wrap"><p class="muted" style="font-size:14px">Allergies? Please tell us when you order. Full allergen and nutrition details are on our <a href="legal.html#allergens">allergens page</a>. Prices include service.</p></div></section>
""")

PAGES["order.html"] = (f"Order ahead · {NAME}", "Order coffee and food ahead for pickup or dine-in.", "order", f"""
{hero('Order ahead', 'Skip the <em class="accent">line.</em>')}
<section style="padding-bottom:120px"><div class="wrap">
 <div id="order-form-wrap">
  <p class="notice" id="co-paused" style="margin-bottom:24px">Online ordering is paused right now. Please order at the counter.</p>
  <form id="checkout" class="split" style="align-items:start">
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="form">
      <fieldset><legend>How would you like it?</legend><div class="chips">
        <label class="chip" style="margin:0"><input type="radio" name="type" value="Pickup" checked> Pickup</label>
        <label class="chip" style="margin:0"><input type="radio" name="type" value="Dine-in"> Dine-in</label>
        <label class="chip" style="margin:0"><input id="type-delivery" type="radio" name="type" value="Delivery"> Delivery</label>
      </div></fieldset>
      <div class="two"><div><label for="co-time">When</label><select id="co-time" name="time"></select></div><div id="co-table" hidden><label for="co-table-n">Table number</label><input id="co-table-n" name="table" inputmode="numeric"></div></div>
      <div id="co-address" hidden><label for="co-addr">Delivery address</label><input id="co-addr" name="address" autocomplete="street-address"></div>
      <div class="two"><div><label for="co-name">Name</label><input id="co-name" name="name" required autocomplete="name"></div><div><label for="co-phone">Phone</label><input id="co-phone" name="phone" type="tel" required autocomplete="tel"></div></div>
      <div><label for="co-email">Email, for your receipt and points</label><input id="co-email" name="email" type="email" autocomplete="email"></div>
      <div><label for="co-notes">Notes for the barista</label><textarea id="co-notes" name="notes" placeholder="Allergies, extra hot, no lid…" style="min-height:90px"></textarea></div>
      <p class="muted" style="font-size:13px">You pay when you collect, by card or cash. We’ll have it ready at the time you choose.</p>
    </div>
    <div class="card" style="position:sticky;top:110px">
      <h3>Your order</h3>
      <div id="co-lines" style="margin-top:8px"></div>
      <div style="display:flex;gap:8px;margin:20px 0"><label for="co-promo" class="skip">Promo code</label><input id="co-promo" placeholder="Promo code"><button class="btn small" type="button" id="co-promo-apply">Apply</button></div>
      <div class="totals" id="co-totals"></div>
      <button class="btn primary block" id="co-submit" type="submit" style="margin-top:20px">Place order</button>
      <a class="link" href="menu.html" style="display:inline-block;margin-top:16px">Add more from the menu</a>
    </div>
  </form>
 </div>
 <div id="tracking" hidden class="narrow" style="padding:0">
  <div class="card center" style="padding:56px 40px">
    <p class="eyebrow">Order <span id="trk-id"></span></p>
    <h2 style="margin-top:16px" id="trk-status"></h2>
    <p class="muted" style="margin-top:12px" id="trk-when"></p>
    <div class="steps" id="trk-steps" style="margin-top:40px"></div>
    <div id="trk-labels" style="display:flex;font-size:12px;color:var(--muted);margin-top:10px"></div>
    <div id="trk-items" style="text-align:left;margin-top:40px"></div>
    <p class="muted" style="font-size:13px;margin-top:24px">This page updates by itself. Keep it open.</p>
    <a class="btn" href="menu.html" style="margin-top:24px">Back to the menu</a>
  </div>
 </div>
</div></section>
<style>.chip input{{position:absolute;opacity:0;width:1px;min-height:0}} .chip:has(input:checked){{background:var(--ink);color:var(--bg);border-color:var(--ink)}}</style>
""")

PAGES["visit.html"] = (f"Visit us · {NAME}", "Address, opening hours, parking and what to expect when you visit.", "visit", f"""
{hero('Visit us', 'Come in, <em class="accent">stay a while.</em>')}
<section style="padding-bottom:120px"><div class="wrap split" style="align-items:start">
  <div class="stack">
    <p class="eyebrow">Address</p>
    <p class="val" style="font-family:var(--serif);font-size:30px;line-height:1.3"><span data-set="address">[STREET ADDRESS]</span><br><span data-set="city">[CITY]</span></p>
    <div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn primary" href="https://maps.google.com/?q=cafe" rel="noopener">Get directions</a><a class="btn" href="contact.html">Call us</a></div>
    <p class="eyebrow" style="margin-top:56px">Opening hours</p>
    <div data-hours></div>
    <p class="muted" style="font-size:14px">Holiday hours are posted in the bar at the top of every page.</p>
  </div>
  <div class="pic round" role="img" aria-label="Map" style="aspect-ratio:4/5;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:13px;letter-spacing:1px;text-transform:uppercase">Map embed goes here</div>
</div></section>
<section class="rule section"><div class="wrap info">
  <div><p class="eyebrow">Getting here</p><p class="muted" style="margin-top:12px">[Parking and public transport notes.]</p></div>
  <div><p class="eyebrow">Working here</p><p class="muted" style="margin-top:12px">Free Wi-Fi and plugs at the long table. Laptops welcome on weekdays.</p></div>
  <div><p class="eyebrow">Access</p><p class="muted" style="margin-top:12px">Step-free entrance and an accessible restroom.</p></div>
  <div><p class="eyebrow">Pets</p><p class="muted" style="margin-top:12px">Dogs are welcome on the terrace. Water bowls by the door.</p></div>
</div></section>
<section style="padding-bottom:120px"><div class="wrap grid">{pic('interior','round','The room','aspect-ratio:4/3')}{pic('barista','round alt1','At the bar','aspect-ratio:4/3')}{pic('pastry-counter','round alt2','The counter','aspect-ratio:4/3')}</div></section>
""")

PAGES["story.html"] = (f"Our story · {NAME}", "Who we are, where our coffee comes from and why we bake every morning.", "story", f"""
{hero('Our story', 'A neighbourhood cafe, <em class="accent">made slowly.</em>', '[Two or three sentences on how the cafe started, who runs it and what makes it different.]')}
<section style="padding-bottom:120px"><div class="wrap">{pic('interior','round','The cafe','aspect-ratio:21/9')}</div></section>
<section class="rule section"><div class="wrap split">
  <div class="stack"><p class="eyebrow">The coffee</p><h2>Traceable beans, roasted fresh.</h2><p class="lead">[Where the beans come from, how they are roasted, and how often the menu changes.]</p></div>
  {pic('pour-over','arch alt1','Pour-over coffee','aspect-ratio:4/5')}
</div></section>
<section class="section"><div class="wrap split">
  {pic('croissant','arch alt2','Fresh croissants','aspect-ratio:4/5')}
  <div class="stack"><p class="eyebrow">The kitchen</p><h2>Baked here, every morning.</h2><p class="lead">[What the kitchen makes, when the first tray comes out, and local suppliers you work with.]</p></div>
</div></section>
<section class="band"><div class="wrap section info" style="color:var(--bg)">
  <div><p class="eyebrow">Sourcing</p><p class="statement" style="font-size:26px;margin-top:12px">Named farms, fair prices.</p></div>
  <div><p class="eyebrow">Waste</p><p class="statement" style="font-size:26px;margin-top:12px">Compost, refills, no plastic lids.</p></div>
  <div><p class="eyebrow">People</p><p class="statement" style="font-size:26px;margin-top:12px">A team that knows your name.</p></div>
</div></section>
""")

PAGES["events.html"] = (f"Events & catering · {NAME}", "Coffee classes, private events, table reservations and catering.", "events", f"""
{hero('Events & catering', 'Gather <em class="accent">here.</em>', 'Classes, tastings and private hire. We also cater offices and celebrations nearby.')}
<section style="padding-bottom:96px"><div class="wrap"><div class="grid" id="events-list"></div></div></section>
<section class="rule section" id="book"><div class="wrap split" style="align-items:start">
  <div class="stack"><p class="eyebrow">Book</p><h2>Reserve a table, an event or catering.</h2><p class="lead">Tell us what you need. We reply within one working day.</p>{pic('barista','round alt1','Our team','aspect-ratio:4/3;margin-top:32px')}</div>
  <form class="form card" data-save="bookings" data-thanks="Request sent. We’ll confirm soon.">
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div><label for="book-what">What would you like?</label><select id="book-what" name="what"></select></div>
    <div class="two"><div><label for="b-date">Date</label><input id="b-date" name="date" type="date" required></div><div><label for="b-time">Time</label><input id="b-time" name="time" type="time" required></div></div>
    <div class="two"><div><label for="b-people">People</label><input id="b-people" name="people" type="number" min="1" value="2" required></div><div><label for="b-phone">Phone</label><input id="b-phone" name="phone" type="tel" required></div></div>
    <div class="two"><div><label for="b-name">Name</label><input id="b-name" name="name" required></div><div><label for="b-email">Email</label><input id="b-email" name="email" type="email" required></div></div>
    <div><label for="b-notes">Anything else?</label><textarea id="b-notes" name="notes"></textarea></div>
    <button class="btn primary" type="submit">Send request</button>
    <p class="notice">Thanks. Your request is in and we’ll confirm by email.</p>
  </form>
</div></section>
""")

PAGES["contact.html"] = (f"Contact · {NAME}", "Questions, feedback or press. Call, email or send us a message.", "contact", f"""
{hero('Contact', 'Say <em class="accent">hello.</em>')}
<section style="padding-bottom:120px"><div class="wrap split" style="align-items:start">
  <div class="stack">
    <p class="eyebrow">Call or write</p>
    <p style="font-family:var(--serif);font-size:30px;line-height:1.35"><span data-set="phone">[PHONE]</span><br><span data-set="email">[EMAIL]</span></p>
    <p class="muted">We reply to messages within one working day.</p>
    <p class="eyebrow" style="margin-top:40px">Find us</p>
    <p class="muted"><span data-set="address">[STREET ADDRESS]</span>, <span data-set="city">[CITY]</span></p>
  </div>
  <form class="form card" data-save="messages" data-thanks="Message sent">
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="two"><div><label for="c-name">Name</label><input id="c-name" name="name" required autocomplete="name"></div><div><label for="c-email">Email</label><input id="c-email" name="email" type="email" required autocomplete="email"></div></div>
    <div><label for="c-topic">Topic</label><select id="c-topic" name="topic"><option>General question</option><option>Feedback</option><option>An order</option><option>Events &amp; catering</option><option>Press &amp; partnerships</option></select></div>
    <div><label for="c-msg">Message</label><textarea id="c-msg" name="message" required></textarea></div>
    <button class="btn primary" type="submit">Send message</button>
    <p class="notice">Thanks. We’ll get back to you soon.</p>
  </form>
</div></section>
""")

PAGES["account.html"] = (f"Account & rewards · {NAME}", "Sign in to see your orders, reorder in one tap and collect points.", "account", f"""
{hero('Rewards', 'Your <em class="accent">usual,</em> faster.')}
<section style="padding-bottom:120px"><div class="wrap">
  <div id="signin" class="split" style="align-items:start">
    <div class="stack"><p class="lead">Earn 10 points for every {"$"}1. Every 500 points is a free drink. Your order history lets you reorder in one tap.</p>{pic('latte','arch','Latte','aspect-ratio:4/5;max-width:360px;margin-top:32px')}</div>
    <form class="form card" id="signin-form">
      <h3 id="signin-title">Sign in</h3>
      <div data-join hidden><label for="s-name">Name</label><input id="s-name" name="name" autocomplete="name"></div>
      <div><label for="s-email">Email</label><input id="s-email" name="email" type="email" required autocomplete="email"></div>
      <div data-join hidden><label for="s-phone">Phone (optional)</label><input id="s-phone" name="phone" type="tel" autocomplete="tel"></div>
      <div><label for="s-pass">Password</label><input id="s-pass" name="password" type="password" required minlength="8" autocomplete="current-password"></div>
      <button class="btn primary" id="signin-go" type="submit">Sign in</button>
      <button class="link" id="signin-switch" type="button" style="background:none;border:0;padding:0;cursor:pointer;text-align:left">New here? Create an account</button>
      <p class="muted" style="font-size:13px">Orders you place while signed in earn points and show up in your history.</p>
    </form>
  </div>
  <div id="account" hidden>
    <div class="split" style="align-items:start">
      <div class="card">
        <p class="eyebrow">Signed in as <span id="acc-email"></span></p>
        <p style="font-family:var(--serif);font-size:72px;line-height:1;margin-top:20px"><span id="acc-points">0</span> <span style="font-size:24px" class="muted">points</span></p>
        <div style="height:6px;border-radius:3px;background:var(--line);margin-top:24px"><div id="acc-bar" style="height:100%;border-radius:3px;background:var(--accent);width:0"></div></div>
        <p class="muted" style="margin-top:12px"><span id="acc-next">500</span> points to your next free drink</p>
        <button class="btn small" id="signout" type="button" style="margin-top:28px">Sign out</button>
      </div>
      <div><h3>Your orders</h3><div id="acc-orders" style="margin-top:8px"></div></div>
    </div>
  </div>
</div></section>
""")

PAGES["gallery.html"] = (f"Gallery · {NAME}", "Drinks, food and the room.", "gallery", f"""
{hero('Gallery', 'Life at the <em class="accent">cafe.</em>')}
<section style="padding-bottom:120px"><div class="wrap" style="columns:3 280px;column-gap:24px">
  {''.join(f'<div style="break-inside:avoid;margin-bottom:24px">{pic(n, "round " + c, l, "aspect-ratio:" + r)}</div>' for n, c, l, r in [('latte','','Latte','4/5'),('interior','alt1','The room','4/3'),('croissant','alt2','Croissants','1/1'),('barista','','At the bar','4/5'),('cold-brew','alt3','Cold brew','4/5'),('pastry-counter','alt1','The counter','4/3'),('matcha','alt2','Matcha','1/1'),('cheesecake','','Cheesecake','4/5'),('avocado-toast','alt3','Avocado toast','4/3')])}
</div></section>
""")

PAGES["faq.html"] = (f"FAQ · {NAME}", "Wi-Fi, laptops, pets, allergens, payments and ordering ahead.", "faq", f"""
{hero('FAQ', 'Good <em class="accent">questions.</em>')}
<section style="padding-bottom:120px"><div class="narrow" style="padding:0 32px">
  {''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in [
    ('Do you have Wi-Fi?', 'Yes, free Wi-Fi. Ask at the bar for the password.'),
    ('Can I work on my laptop?', 'Of course. The long table has plugs. On busy weekend mornings we may ask you to share.'),
    ('Do you have plant milks?', 'Oat, almond and lactose-free milk are always available.'),
    ('How do I order ahead?', 'Add items from the menu, choose a pickup time and place your order. We text you when it is ready.'),
    ('Which payments do you take?', 'Cards, mobile wallets and cash at the counter.'),
    ('Can I bring my dog?', 'Dogs are welcome on the terrace.'),
    ('Do you cater?', 'Yes. Send a request from the Events &amp; catering page.'),
    ('Where can I see allergens?', 'Every item lists its main dietary tags, and the full list is on the allergens page. Please tell us about allergies when you order.')])}
</div></section>
""")

PAGES["careers.html"] = (f"Careers · {NAME}", "Join the team behind the bar or in the kitchen.", "careers", f"""
{hero('Careers', 'Work with <em class="accent">us.</em>', 'We hire people who care about good coffee and good service. Training is on us.')}
<section style="padding-bottom:120px"><div class="wrap split" style="align-items:start">
  <div>{''.join(f'<div style="padding:24px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:16px"><div><h3>{t}</h3><p class="muted" style="font-size:14px;margin-top:4px">{d}</p></div><span class="eyebrow">{k}</span></div>' for t, d, k in [('Barista', 'Espresso bar, customer service, opening or closing shifts.', 'Part-time'), ('Kitchen assistant', 'Morning bake and brunch prep.', 'Full-time')])}</div>
  <form class="form card" data-save="messages" data-kind="Job application" data-thanks="Application sent">
    <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <h3>Apply</h3>
    <div class="two"><div><label for="j-name">Name</label><input id="j-name" name="name" required></div><div><label for="j-email">Email</label><input id="j-email" name="email" type="email" required></div></div>
    <div><label for="j-role">Role</label><select id="j-role" name="topic"><option>Barista</option><option>Kitchen assistant</option><option>Something else</option></select></div>
    <div><label for="j-msg">Tell us about you</label><textarea id="j-msg" name="message" required></textarea></div>
    <button class="btn primary" type="submit">Send application</button>
    <p class="notice">Thanks for applying. We’ll be in touch.</p>
  </form>
</div></section>
""")

PAGES["legal.html"] = (f"Privacy, terms & allergens · {NAME}", "Privacy policy, terms of service and allergen information.", "legal", f"""
{hero('Legal', 'Privacy, terms <em class="accent">&amp;</em> allergens.')}
<section style="padding-bottom:120px"><div class="narrow stack" style="padding:0 32px">
  <h2 id="privacy" style="font-size:36px">Privacy</h2>
  <p class="muted">[Your privacy policy: what you collect (name, email, phone, orders), why, how long you keep it, and how people can ask for it to be deleted. Have this reviewed for your country’s rules.]</p>
  <h2 id="terms" style="font-size:36px;padding-top:40px">Terms</h2>
  <p class="muted">[Ordering, payment, cancellation and refund terms, and rules for rewards and promo codes.]</p>
  <h2 id="allergens" style="font-size:36px;padding-top:40px">Allergens</h2>
  <p class="muted">Our kitchen handles milk, eggs, gluten, tree nuts, peanuts, soy and sesame. We cannot guarantee any item is free of traces. [Add a full allergen table per item.]</p>
  <h2 id="cookies" style="font-size:36px;padding-top:40px">Cookies</h2>
  <p class="muted">We use essential storage to keep your order and sign-in. [List analytics cookies if you add them.]</p>
</div></section>
""")

PAGES["404.html"] = (f"Page not found · {NAME}", "This page doesn’t exist.", "404", f"""
<section class="section center"><div class="narrow">
  <div style="width:220px;margin:0 auto 40px">{LATTE}</div>
  <h1 style="font-size:72px">Spilled.</h1>
  <p class="lead" style="margin:20px auto 0">We couldn’t find that page. The coffee is still hot, though.</p>
  <div style="display:flex;gap:12px;justify-content:center;margin-top:32px;flex-wrap:wrap"><a class="btn primary" href="menu.html">See the menu</a><a class="btn" href="index.html">Go home</a></div>
</div></section>
""")

for file, (title, desc, page, body) in PAGES.items():
    (ROOT / "public" / file).write_text(layout(file, title, desc, body, page), encoding="utf-8")
print("built", len(PAGES), "pages")
