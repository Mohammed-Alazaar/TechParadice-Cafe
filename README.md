# Cafe website

A multi-page cafe website with online ordering (pay at pickup), customer accounts with rewards, and a staff dashboard. Static HTML/CSS/JS in `public/`, serverless API in `api/` on Vercel, data in Neon Postgres.

Arabic step-by-step setup guide: [SETUP-AR.md](SETUP-AR.md)

## Quick start

1. Push to GitHub and import the repo in Vercel (Framework preset: Other).
2. Add a Neon database (Vercel → Storage → Neon, or paste a Neon pooled connection string).
3. Set `DATABASE_URL`, `JWT_SECRET` (32+ chars) and `SETUP_TOKEN` in Vercel, then deploy.
4. Open `/admin/`, enter the setup token and create the owner account. This creates the tables and the starting menu.

## Local development

```bash
npm install
cp .env.example .env
npm run db:setup
npm run staff -- --email you@example.com --name "Owner" --role Owner --password "a-long-password"
npm run dev   # http://localhost:3000
```

## Layout

| Path | What it is |
|---|---|
| `public/` | The website and `public/admin/` staff dashboard |
| `api/public.js` | Menu, hours, settings, events; promo check |
| `api/orders.js` | Place an order (server-side pricing); order tracking by private token |
| `api/forms.js` | Bookings, contact messages, job applications |
| `api/account.js` | Customer sign-up, sign-in, order history and points |
| `api/admin.js` | Staff sign-in, first-time setup, and every dashboard action with role checks |
| `lib/` | DB access (Neon HTTP driver, or `pg` for local Postgres), schema, seed data, auth helpers |
| `db/schema.sql` | The schema as plain SQL |

Without the API (for example a static preview), the site runs in demo mode and keeps data in the browser. Demo staff sign-in: `owner@example.com` / `demo1234`.

Roles: Owner (everything), Manager (everything except staff and money settings), Barista (live orders only).
