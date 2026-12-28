-- RadBoard app tables. Accounts themselves live in Neon Auth's `neon_auth` schema (managed by Neon).
-- Safe to run more than once: `npm run db:migrate`.

-- One row per account: the candidate number that keys saved progress, and paid access.
create table if not exists public.candidate (
  user_id          uuid primary key references neon_auth."user"(id) on delete cascade,
  candidate_number text not null unique check (candidate_number ~ '^RB-[0-9A-Z]{4}-[0-9A-Z]{4}$'),
  created_at       timestamptz not null default now(),
  paid_at          timestamptz,
  paid_checkout_id text
);

-- Every Bachs checkout started from /unlock. The checkout id ties a payment to one account.
create table if not exists public.payment (
  checkout_id text primary key,
  user_id     uuid not null references neon_auth."user"(id) on delete cascade,
  reference   text not null unique,
  amount      numeric(12, 2) not null,
  currency    text not null,
  status      text not null default 'open',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  paid_at     timestamptz
);

create index if not exists payment_user_created_idx on public.payment (user_id, created_at desc);
