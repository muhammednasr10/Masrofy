-- Phone on profiles + 14-day trial for new accounts

alter table public.profiles
  add column if not exists phone text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    phone,
    onboarding_completed,
    subscription_status,
    subscription_starts_on,
    subscription_ends_on
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    false,
    'trial',
    current_date,
    current_date + 14
  );

  return new;
end;
$$;

create or replace function public.admin_update_subscriber(
  p_user_id uuid,
  p_full_name text default null,
  p_phone text default null,
  p_status text default null,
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
  v_status text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  select subscription_status into v_status
  from public.profiles
  where id = p_user_id;

  if v_status is null then
    raise exception 'profile_not_found';
  end if;

  if p_status is not null then
    if p_status not in ('trial', 'active', 'suspended', 'expired') then
      raise exception 'invalid_subscription_status';
    end if;
    v_status := p_status;
  end if;

  update public.profiles
  set
    full_name = coalesce(nullif(trim(coalesce(p_full_name, '')), ''), full_name),
    phone = nullif(trim(coalesce(p_phone, '')), ''),
    subscription_status = v_status,
    subscription_starts_on = p_starts_on,
    subscription_ends_on = p_ends_on,
    subscription_note = nullif(trim(coalesce(p_note, '')), '')
  where id = p_user_id
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.admin_update_subscriber(uuid, text, text, text, date, date, text) from public;
grant execute on function public.admin_update_subscriber(uuid, text, text, text, date, date, text) to authenticated;
