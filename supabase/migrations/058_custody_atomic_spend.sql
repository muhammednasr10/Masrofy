-- Atomic custody wallet decrement so concurrent spends cannot overdraw amount_remaining.
-- Safe to run more than once in the Supabase SQL editor.

create or replace function public.decrement_custody_wallet_balance(
  p_custody_id uuid,
  p_wallet_id uuid,
  p_amount numeric
)
returns numeric
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_next numeric;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'custody_decrement_amount_invalid';
  end if;

  update public.custody_wallet_balances
  set
    amount_remaining = amount_remaining - p_amount,
    updated_at = timezone('utc', now())
  where custody_id = p_custody_id
    and wallet_id = p_wallet_id
    and user_id = v_uid
    and amount_remaining >= p_amount
  returning amount_remaining into v_next;

  if not found then
    raise exception 'custody_decrement_exceeds_remaining';
  end if;

  if v_next = 0 then
    delete from public.custody_wallet_balances
    where custody_id = p_custody_id
      and wallet_id = p_wallet_id
      and user_id = v_uid;
  end if;

  return coalesce(v_next, 0);
end;
$$;

revoke all on function public.decrement_custody_wallet_balance(uuid, uuid, numeric) from public;
grant execute on function public.decrement_custody_wallet_balance(uuid, uuid, numeric) to authenticated;
