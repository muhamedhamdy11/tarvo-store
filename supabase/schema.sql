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

-- Data API roles need explicit privileges on the tables in the public schema.
-- The app only ever connects with the service_role key (server-side), so grant
-- full DML to service_role only — never to anon/authenticated.
grant select, insert, update, delete on public.orders to service_role;
grant select, insert, update, delete on public.orders_audit to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Catalog (admin-dashboard editable products). One row (id = 'main')
-- holding { products: [...] } as JSON; prices/discounts/colours/sizes/stock.
create table if not exists public.catalog (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.catalog enable row level security;

grant select, insert, update, delete on public.catalog to service_role;

-- Accounting (suppliers / purchases / treasury). One row (id = 'main')
-- holding { suppliers, purchases, accounts, entries } as JSON.
create table if not exists public.accounting (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.accounting enable row level security;

grant select, insert, update, delete on public.accounting to service_role;

-- Admin notifications feed (orders, exchanges, signups, complaints).
-- One row (id = 'main') holding { items: [...] } as JSON.
create table if not exists public.notifications (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

grant select, insert, update, delete on public.notifications to service_role;

-- Product reviews (verified ones auto-publish). One row (id = 'main')
-- holding { items: [...] } as JSON.
create table if not exists public.reviews (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

grant select, insert, update, delete on public.reviews to service_role;

-- TAVI assistant conversation log (studio dashboard). One row (id = 'main')
-- holding { entries: [...] } as JSON.
create table if not exists public.tavi_log (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.tavi_log enable row level security;

grant select, insert, update, delete on public.tavi_log to service_role;

-- Persistent admin-login throttle (failed password attempts per IP).
-- Kept only server-side; the storefront never reads it.
create table if not exists public.admin_login_attempts (
  ip text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);

alter table public.admin_login_attempts enable row level security;

grant select, insert, update, delete on public.admin_login_attempts to service_role;

create or replace function public.bump_admin_login_attempt(
  p_ip text,
  p_window interval default interval '10 minutes'
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  insert into public.admin_login_attempts (ip, count, reset_at)
  values (p_ip, 1, now() + p_window)
  on conflict (ip) do update
    set count = case
          when public.admin_login_attempts.reset_at < now() then 1
          else public.admin_login_attempts.count + 1
        end,
        reset_at = case
          when public.admin_login_attempts.reset_at < now() then now() + p_window
          else public.admin_login_attempts.reset_at
        end
  returning count into new_count;
  return new_count;
end
$$;

revoke all on function public.bump_admin_login_attempt(text, interval) from public, anon, authenticated;
grant execute on function public.bump_admin_login_attempt(text, interval) to service_role;
