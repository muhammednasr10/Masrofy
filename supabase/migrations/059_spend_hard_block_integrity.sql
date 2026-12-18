-- Opt-in server enforcement for cash / personal-available hard blocks.
-- Prefs live on profiles (client also keeps localStorage mirrors).
-- Safe to run more than once in the Supabase SQL editor.

alter table public.profiles
  add column if not exists cash_hard_block boolean not null default false,
  add column if not exists custody_hard_block boolean not null default false;

comment on column public.profiles.cash_hard_block is
  'When true, expense inserts that would push a non-credit cash wallet below zero are rejected.';
comment on column public.profiles.custody_hard_block is
  'When true, assert_wallet_spend_integrity rejects personal share above available.';

create or replace function public.assert_wallet_spend_integrity(
  p_wallet_id uuid,
  p_cash_amount numeric,
  p_personal_share numeric default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cash_hard boolean := false;
  v_custody_hard boolean := false;
  v_wallet public.wallets%rowtype;
  v_net numeric := 0;
  v_balance numeric := 0;
  v_custody numeric := 0;
  v_personal numeric := 0;
  v_cash_amount numeric := coalesce(p_cash_amount, 0);
  v_personal_share numeric := p_personal_share;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if v_cash_amount < 0 or (v_personal_share is not null and v_personal_share < 0) then
    raise exception 'spend_amount_invalid';
  end if;

  select coalesce(cash_hard_block, false), coalesce(custody_hard_block, false)
    into v_cash_hard, v_custody_hard
  from public.profiles
  where id = v_uid;

  if not v_cash_hard and not v_custody_hard then
    return;
  end if;

  select * into v_wallet
  from public.wallets
  where id = p_wallet_id
    and user_id = v_uid;

  if not found then
    raise exception 'wallet_not_found';
  end if;

  -- Credit / investment wallets are out of scope for cash overdraft hard-block.
  if v_wallet.wallet_type = 'investment' or v_wallet.card_kind = 'credit' then
    v_cash_hard := false;
  end if;

  v_net := public.wallet_transaction_net(p_wallet_id);
  if v_wallet.card_kind = 'credit' then
    v_balance := v_wallet.opening_balance - coalesce(v_net, 0);
  else
    v_balance := v_wallet.opening_balance + coalesce(v_net, 0);
  end if;

  if v_cash_hard and v_cash_amount > 0 and (v_balance - v_cash_amount) < -0.001 then
    raise exception 'cash_overdraft_hard_block';
  end if;

  if v_custody_hard and v_personal_share is not null and v_personal_share > 0 then
    select coalesce(sum(amount_remaining), 0)
      into v_custody
    from public.custody_wallet_balances
    where user_id = v_uid
      and wallet_id = p_wallet_id;

    v_personal := v_balance - coalesce(v_custody, 0);
    if (v_personal - v_personal_share) < -0.001 then
      raise exception 'personal_available_hard_block';
    end if;
  end if;
end;
$$;

revoke all on function public.assert_wallet_spend_integrity(uuid, numeric, numeric) from public;
grant execute on function public.assert_wallet_spend_integrity(uuid, numeric, numeric) to authenticated;

-- Defense in depth: reject expense inserts that violate cash hard-block.
create or replace function public.guard_expense_cash_hard_block()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT'
    and new.type = 'expense'
    and new.wallet_id is not null
    and new.user_id = auth.uid()
  then
    perform public.assert_wallet_spend_integrity(new.wallet_id, new.amount, null);
  end if;
  return new;
end;
$$;

drop trigger if exists guard_expense_cash_hard_block_trigger on public.transactions;
create trigger guard_expense_cash_hard_block_trigger
  before insert on public.transactions
  for each row
  execute function public.guard_expense_cash_hard_block();
