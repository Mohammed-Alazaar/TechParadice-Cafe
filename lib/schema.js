/* Database tables. Every statement is safe to run more than once.
 * The same SQL is in db/schema.sql if you prefer to paste it into the Neon SQL editor. */
export const SCHEMA = [
  `create table if not exists kv (
    key text primary key,
    value jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists menu_items (
    id text primary key,
    cat text not null,
    name text not null,
    price numeric(10,2) not null check (price >= 0),
    descr text not null default '',
    tags jsonb not null default '[]',
    img text not null default '',
    featured boolean not null default false,
    available boolean not null default true,
    options text not null default '',
    sort int not null default 0,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists promos (
    code text primary key,
    type text not null check (type in ('percent','amount')),
    value numeric(10,2) not null check (value >= 0),
    active boolean not null default true,
    note text not null default ''
  )`,
  `create table if not exists events (
    id text primary key,
    title text not null,
    date text not null default '',
    time text not null default '',
    descr text not null default '',
    seats int not null default 0,
    sort int not null default 0
  )`,
  `create table if not exists customers (
    id bigserial primary key,
    email text not null unique,
    name text not null default '',
    phone text not null default '',
    password_hash text not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists orders (
    id text primary key,
    token text not null,
    created_at timestamptz not null default now(),
    status text not null default 'New' check (status in ('New','Preparing','Ready','Collected','Cancelled')),
    type text not null,
    pickup_time text not null default '',
    table_no text not null default '',
    address text not null default '',
    customer_id bigint references customers(id) on delete set null,
    name text not null,
    phone text not null,
    email text not null default '',
    notes text not null default '',
    items jsonb not null,
    sub numeric(10,2) not null,
    disc numeric(10,2) not null default 0,
    del numeric(10,2) not null default 0,
    tax numeric(10,2) not null default 0,
    total numeric(10,2) not null,
    promo text not null default ''
  )`,
  `create index if not exists orders_created_idx on orders (created_at desc)`,
  `create index if not exists orders_status_idx on orders (status)`,
  `create index if not exists orders_customer_idx on orders (customer_id)`,
  `create table if not exists bookings (
    id bigserial primary key,
    created_at timestamptz not null default now(),
    status text not null default 'New',
    what text not null default '',
    date text not null default '',
    time text not null default '',
    people text not null default '',
    name text not null,
    email text not null,
    phone text not null default '',
    notes text not null default ''
  )`,
  `create table if not exists messages (
    id bigserial primary key,
    created_at timestamptz not null default now(),
    status text not null default 'New',
    kind text not null default 'Message',
    name text not null,
    email text not null,
    topic text not null default '',
    message text not null
  )`,
  `create table if not exists staff (
    id bigserial primary key,
    name text not null,
    email text not null unique,
    role text not null check (role in ('Owner','Manager','Barista')),
    password_hash text not null,
    active boolean not null default true,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists login_attempts (
    key text not null,
    at timestamptz not null default now()
  )`,
  `create index if not exists login_attempts_idx on login_attempts (key, at)`
];
