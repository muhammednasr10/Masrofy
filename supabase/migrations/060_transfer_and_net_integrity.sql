-- Align wallet nets with client as-of filtering, and enforce transfer cash /
-- personal / credit caps inside transfer_between_own_wallets.
-- Safe to re-run in the SQL editor.

-- Include only txs on/before as_of (null dates count as included, matching client).
create or replace function public.wallet_transaction_net(
  p_wallet_id uuid,
  p_as_of date default current_date
)
returns numeric
language sql
stable
set search_path = public
as $$
  select coalesce(sum(
    case
      when type = 'income' then amount
      when type = 'expense' then -amount
      when type = 'transfer' and transfer_role = 'in' then amount
      when type = 'transfer' then -amount
      when type::text = 'custody' and transfer_role = 'in' then amount
      when type::text = 'custody' then -amount
      else 0
    end
  ), 0)
  from public.transactions
  where wallet_id = p_wallet_id
    and (transaction_date is null or transaction_date <= p_as_of);
$$;

revoke all on function public.wallet_transaction_net(uuid, date) from public;
grant execute on function public.wallet_transaction_net(uuid, date) to authenticated;

set check_function_bodies = off;

create or replace function public.transfer_between_own_wallets(
  p_from_wallet_id uuid,
  p_to_wallet_id uuid,
  p_amount numeric,
  p_note text default null,
  p_transaction_date date default current_date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_from_wallet public.wallets;
  v_to_wallet public.wallets;
  v_transfer_id uuid;
  v_note text := nullif(trim(p_note), '');
  v_as_of date := coalesce(p_transaction_date, current_date);
  v_from_net numeric := 0;
  v_to_net numeric := 0;
  v_from_balance numeric := 0;
  v_to_owed numeric := 0;
  v_custody numeric := 0;
  v_personal numeric := 0;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if p_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;

  if p_from_wallet_id = p_to_wallet_id then
    raise exception 'Cannot transfer to the same wallet';
  end if;

  select * into v_from_wallet
  from public.wallets
  where id = p_from_wallet_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Source wallet not found';
  end if;

  select * into v_to_wallet
  from public.wallets
  where id = p_to_wallet_id
    and user_id = v_user_id;

  if not found then
    raise exception 'Destination wallet not found';
  end if;

  if v_from_wallet.wallet_type::text = 'investment' or v_to_wallet.wallet_type::text = 'investment' then
    raise exception 'Cannot transfer to or from investment wallets';
  end if;

  v_from_net := public.wallet_transaction_net(p_from_wallet_id, v_as_of);
  v_to_net := public.wallet_transaction_net(p_to_wallet_id, v_as_of);

  -- Cash / bank source: block overdraft and personal-available breach.
  if coalesce(v_from_wallet.card_kind::text, '') <> 'credit'
     and v_from_wallet.wallet_type::text <> 'investment' then
    v_from_balance := v_from_wallet.opening_balance + coalesce(v_from_net, 0);

    if (v_from_balance - p_amount) < -0.001 then
      raise exception 'transfer_cash_overdraft';
    end if;

    select coalesce(sum(amount_remaining), 0)
      into v_custody
    from public.custody_wallet_balances
    where user_id = v_user_id
      and wallet_id = p_from_wallet_id;

    v_personal := v_from_balance - coalesce(v_custody, 0);
    if (v_personal - p_amount) < -0.001 then
      raise exception 'transfer_personal_available';
    end if;
  end if;

  -- Transfer out from credit increases owed — respect credit_limit when set.
  if coalesce(v_from_wallet.card_kind::text, '') = 'credit'
     and v_from_wallet.credit_limit is not null then
    v_to_owed := v_from_wallet.opening_balance - coalesce(v_from_net, 0);
    if (v_to_owed + p_amount) > (v_from_wallet.credit_limit + 0.001) then
      raise exception 'transfer_credit_limit';
    end if;
  end if;

  -- Paying into a credit wallet cannot exceed current owed.
  if coalesce(v_to_wallet.card_kind::text, '') = 'credit' then
    v_to_owed := v_to_wallet.opening_balance - coalesce(v_to_net, 0);
    if p_amount > (v_to_owed + 0.001) then
      raise exception 'transfer_credit_repay_exceeds';
    end if;
  end if;

  insert into public.internal_wallet_transfers (
    user_id,
    from_wallet_id,
    to_wallet_id,
    amount,
    note,
    transaction_date
  )
  values (
    v_user_id,
    p_from_wallet_id,
    p_to_wallet_id,
    p_amount,
    v_note,
    p_transaction_date
  )
  returning id into v_transfer_id;

  insert into public.transactions (
    user_id,
    wallet_id,
    amount,
    type,
    transfer_role,
    note,
    transaction_date,
    internal_transfer_id
  )
  values
    (
      v_user_id,
      p_from_wallet_id,
      p_amount,
      'transfer',
      'out',
      coalesce(v_note, 'تحويل إلى ' || v_to_wallet.name),
      p_transaction_date,
      v_transfer_id
    ),
    (
      v_user_id,
      p_to_wallet_id,
      p_amount,
      'transfer',
      'in',
      coalesce(v_note, 'تحويل من ' || v_from_wallet.name),
      p_transaction_date,
      v_transfer_id
    );

  return v_transfer_id;
end;
$$;

set check_function_bodies = on;

revoke all on function public.transfer_between_own_wallets(uuid, uuid, numeric, text, date) from public;
grant execute on function public.transfer_between_own_wallets(uuid, uuid, numeric, text, date) to authenticated;

notify pgrst, 'reload schema';
