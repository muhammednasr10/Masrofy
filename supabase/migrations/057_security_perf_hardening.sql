-- Friendship UPDATE column guards + AI parse rate-limit table + wallet net RPC

-- ---------------------------------------------------------------------------
-- 1) Friendship updates: parties may only change their own share flags,
--    addressee alone accepts/declines pending, ids stay locked.
-- ---------------------------------------------------------------------------
create or replace function public.guard_friendship_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if new.id is distinct from old.id
    or new.requester_id is distinct from old.requester_id
    or new.addressee_id is distinct from old.addressee_id
  then
    raise exception 'friendship_identity_immutable';
  end if;

  if new.requester_shares_activity is distinct from old.requester_shares_activity
    and v_uid is distinct from old.requester_id
  then
    raise exception 'friendship_share_not_owned';
  end if;

  if new.addressee_shares_activity is distinct from old.addressee_shares_activity
    and v_uid is distinct from old.addressee_id
  then
    raise exception 'friendship_share_not_owned';
  end if;

  if new.status is distinct from old.status then
    if old.status = 'pending' and new.status in ('accepted', 'declined') then
      if v_uid is distinct from old.addressee_id then
        raise exception 'friendship_status_not_allowed';
      end if;
    elsif old.status in ('pending', 'accepted') and new.status = 'blocked' then
      null; -- either party may block
    else
      raise exception 'friendship_status_not_allowed';
    end if;
  end if;

  if new.dependent_user_id is distinct from old.dependent_user_id then
    if new.dependent_user_id is null then
      null; -- either party may clear
    elsif new.dependent_user_id = v_uid
      and (new.dependent_user_id = old.requester_id or new.dependent_user_id = old.addressee_id)
    then
      null; -- only self-mark as dependent
    else
      raise exception 'friendship_dependent_not_allowed';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_friendship_update_trigger on public.friendships;
create trigger guard_friendship_update_trigger
  before update on public.friendships
  for each row execute function public.guard_friendship_update();

-- ---------------------------------------------------------------------------
-- 2) AI parse usage log (server writes with service role; no client policies)
-- ---------------------------------------------------------------------------
create table if not exists public.ai_parse_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('voice', 'image')),
  created_at timestamptz not null default now()
);

create index if not exists ai_parse_usage_user_kind_recent_idx
  on public.ai_parse_usage (user_id, kind, created_at desc);

alter table public.ai_parse_usage enable row level security;

-- ---------------------------------------------------------------------------
-- 3) Aggregate wallet nets so balance pages need not download every row
-- ---------------------------------------------------------------------------
create or replace function public.get_my_wallet_transaction_nets(
  as_of date default (timezone('utc', now()))::date
)
returns table (
  wallet_id uuid,
  net numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    t.wallet_id,
    coalesce(sum(
      case
        when t.type in ('transfer', 'custody') then
          case when t.transfer_role = 'in' then t.amount else -t.amount end
        when t.type = 'income' then t.amount
        else -t.amount
      end
    ), 0)::numeric as net
  from public.transactions t
  where t.user_id = auth.uid()
    and t.wallet_id is not null
    and t.transaction_date <= as_of
  group by t.wallet_id;
$$;

revoke all on function public.get_my_wallet_transaction_nets(date) from public;
grant execute on function public.get_my_wallet_transaction_nets(date) to authenticated;
