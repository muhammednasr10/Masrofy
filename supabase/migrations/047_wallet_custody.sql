-- Wallet custody (أمانات): money belonging to someone else that sits inside
-- an existing user wallet. Custody amounts are already part of the wallet
-- balance — never add them again to portfolio totals.
-- Safe to run more than once in the Supabase SQL editor.
-- Migration only — do NOT apply to production from the app.

alter type public.transaction_type add value if not exists 'custody';

create table if not exists public.custodies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person_name text not null,
  purpose text,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists custodies_user_id_idx
  on public.custodies (user_id, created_at desc);

create index if not exists custodies_user_status_idx
  on public.custodies (user_id, status);

create table if not exists public.custody_wallet_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  custody_id uuid not null references public.custodies (id) on delete cascade,
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  amount_remaining numeric(14, 2) not null check (amount_remaining >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (custody_id, wallet_id)
);

create index if not exists custody_wallet_balances_user_wallet_idx
  on public.custody_wallet_balances (user_id, wallet_id);

create index if not exists custody_wallet_balances_custody_idx
  on public.custody_wallet_balances (custody_id);

create table if not exists public.custody_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  custody_id uuid not null references public.custodies (id) on delete cascade,
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  related_wallet_id uuid references public.wallets (id) on delete set null,
  amount numeric(14, 2) not null check (amount > 0),
  kind text not null check (
    kind in ('receive', 'allocate', 'return', 'transfer_out', 'transfer_in', 'adjust')
  ),
  transaction_id uuid references public.transactions (id) on delete set null,
  movement_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists custody_movements_custody_idx
  on public.custody_movements (custody_id, movement_date desc);

create index if not exists custody_movements_user_idx
  on public.custody_movements (user_id, created_at desc);

create index if not exists custody_movements_transaction_idx
  on public.custody_movements (transaction_id)
  where transaction_id is not null;

alter table public.custodies enable row level security;
alter table public.custody_wallet_balances enable row level security;
alter table public.custody_movements enable row level security;

drop policy if exists "Users can manage own custodies" on public.custodies;
create policy "Users can manage own custodies"
  on public.custodies for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage own custody wallet balances" on public.custody_wallet_balances;
create policy "Users can manage own custody wallet balances"
  on public.custody_wallet_balances for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage own custody movements" on public.custody_movements;
create policy "Users can manage own custody movements"
  on public.custody_movements for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Include custody wallet txs in balance net (same direction rules as transfers).
create or replace function public.wallet_transaction_net(p_wallet_id uuid)
returns numeric
language sql
stable
as $$
  select coalesce(sum(
    case
      when type = 'income' then amount
      when type = 'expense' then -amount
      when type = 'transfer' and transfer_role = 'in' then amount
      when type = 'transfer' then -amount
      -- Compare via text so a freshly-added enum label can be used in the
      -- same SQL-editor transaction (PG: new enum values need commit otherwise).
      when type::text = 'custody' and transfer_role = 'in' then amount
      when type::text = 'custody' then -amount
      else 0
    end
  ), 0)
  from public.transactions
  where wallet_id = p_wallet_id;
$$;

-- Keep dependent-wallet balances consistent with custody in/out roles.
create or replace function public.get_dependent_wallets()
returns table (
  id uuid,
  owner_id uuid,
  owner_name text,
  name text,
  icon text,
  color text,
  wallet_type text,
  parent_wallet_id uuid,
  balance numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with visible as (
    select f.dependent_user_id as owner_id
    from public.friendships f
    where f.status = 'accepted'
      and f.dependent_user_id is not null
      and f.dependent_user_id <> auth.uid()
      and (f.requester_id = auth.uid() or f.addressee_id = auth.uid())
  ),
  nets as (
    select
      t.wallet_id,
      coalesce(sum(
        case
          when t.type = 'income' then t.amount
          when t.type = 'transfer' and t.transfer_role = 'in' then t.amount
          when t.type = 'transfer' then -t.amount
          when t.type::text = 'custody' and t.transfer_role = 'in' then t.amount
          when t.type::text = 'custody' then -t.amount
          when t.type = 'expense' then -t.amount
          else -t.amount
        end
      ), 0) as net
    from public.transactions t
    where t.user_id in (select owner_id from visible)
    group by t.wallet_id
  )
  select
    w.id,
    w.user_id,
    coalesce(p.full_name, p.email, 'مستخدم'),
    w.name,
    w.icon,
    w.color,
    w.wallet_type::text,
    w.parent_wallet_id,
    case
      when w.wallet_type = 'investment' then coalesce(i.current_value, w.opening_balance)
      when w.card_kind = 'credit' then w.opening_balance - coalesce(n.net, 0)
      else w.opening_balance + coalesce(n.net, 0)
    end
  from public.wallets w
  join visible v on v.owner_id = w.user_id
  join public.profiles p on p.id = w.user_id
  left join nets n on n.wallet_id = w.id
  left join public.investments i on i.id = w.investment_id
  where auth.uid() is not null
  order by p.full_name, w.parent_wallet_id nulls first, w.sort_order, w.name;
$$;
