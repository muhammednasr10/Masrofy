-- Manual subscription fields on profiles + admin-only update RPC

alter table public.profiles
  add column if not exists subscription_status text not null default 'trial',
  add column if not exists subscription_starts_on date,
  add column if not exists subscription_ends_on date,
  add column if not exists subscription_note text;

alter table public.profiles
  drop constraint if exists profiles_subscription_status_check;

alter table public.profiles
  add constraint profiles_subscription_status_check
  check (subscription_status in ('trial', 'active', 'suspended', 'expired'));

-- Existing accounts keep access until the owner changes them.
update public.profiles
set subscription_status = 'active'
where subscription_status = 'trial'
  and created_at < now();

create or replace function public.prevent_subscription_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
    and auth.uid() is not null
    and not public.is_admin()
    and (
      new.subscription_status is distinct from old.subscription_status
      or new.subscription_starts_on is distinct from old.subscription_starts_on
      or new.subscription_ends_on is distinct from old.subscription_ends_on
      or new.subscription_note is distinct from old.subscription_note
    )
  then
    new.subscription_status := old.subscription_status;
    new.subscription_starts_on := old.subscription_starts_on;
    new.subscription_ends_on := old.subscription_ends_on;
    new.subscription_note := old.subscription_note;
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_subscription_self_update_trigger on public.profiles;
create trigger prevent_subscription_self_update_trigger
  before update on public.profiles
  for each row
  execute function public.prevent_subscription_self_update();

create or replace function public.admin_update_subscription(
  p_user_id uuid,
  p_status text,
  p_starts_on date default null,
  p_ends_on date default null,
  p_note text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  if p_status is null or p_status not in ('trial', 'active', 'suspended', 'expired') then
    raise exception 'invalid_subscription_status';
  end if;

  update public.profiles
  set
    subscription_status = p_status,
    subscription_starts_on = p_starts_on,
    subscription_ends_on = p_ends_on,
    subscription_note = nullif(trim(coalesce(p_note, '')), '')
  where id = p_user_id
  returning * into v_row;

  if v_row.id is null then
    raise exception 'profile_not_found';
  end if;

  return v_row;
end;
$$;

revoke all on function public.admin_update_subscription(uuid, text, date, date, text) from public;
grant execute on function public.admin_update_subscription(uuid, text, date, date, text) to authenticated;
