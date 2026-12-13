-- TARVO — Supabase schema for the order store.
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- The app stores each full order as JSON in ` orders.data jsonb `, which keeps
-- the swap from the local JSON file contained to lib/orders/store.ts.

create table if not exists public.orders (
  id text primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.orders_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  line jsonb not null
);

create index if not exists orders_created_at_idx
  on public.orders (created_at desc);

-- Row Level Security ON with NO anon/authenticated policies:
-- only the server-side service-role key (which bypasses RLS) can read/write.
alter table public.orders enable row level security;
alter table public.orders_audit enable row level security;
