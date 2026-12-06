-- Last sign-in on profiles (synced from auth.users) + support contact on app_settings

alter table public.profiles
  add column if not exists last_sign_in_at timestamptz;

create or replace function public.sync_profile_last_sign_in()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set last_sign_in_at = new.last_sign_in_at
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_last_sign_in on auth.users;
create trigger on_auth_user_last_sign_in
  after insert or update of last_sign_in_at on auth.users
  for each row
  execute function public.sync_profile_last_sign_in();

update public.profiles as p
set last_sign_in_at = u.last_sign_in_at
from auth.users as u
where u.id = p.id
  and (
    p.last_sign_in_at is distinct from u.last_sign_in_at
  );

create or replace function public.admin_list_subscribers()
returns setof public.profiles
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  update public.profiles as p
  set last_sign_in_at = u.last_sign_in_at
  from auth.users as u
  where u.id = p.id
    and (p.last_sign_in_at is distinct from u.last_sign_in_at);

  return query
  select *
  from public.profiles
  order by created_at desc;
end;
$$;

revoke all on function public.admin_list_subscribers() from public;
grant execute on function public.admin_list_subscribers() to authenticated;

-- Ensure app_settings exists (in case 044 was never applied on this project)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  monthly_subscription_price numeric(12, 2) not null default 99
    check (monthly_subscription_price >= 0),
  currency text not null default 'EGP',
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id, monthly_subscription_price, currency)
values (1, 99, 'EGP')
on conflict (id) do nothing;

alter table public.app_settings enable row level security;

drop policy if exists "Anyone can read app settings" on public.app_settings;
create policy "Anyone can read app settings"
  on public.app_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update app settings" on public.app_settings;
create policy "Admins can update app settings"
  on public.app_settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.admin_update_subscription_pricing(
  p_monthly_price numeric,
  p_currency text default 'EGP'
)
returns public.app_settings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.app_settings;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  if p_monthly_price is null or p_monthly_price < 0 then
    raise exception 'invalid_monthly_price';
  end if;

  insert into public.app_settings (id, monthly_subscription_price, currency, updated_at)
  values (1, round(p_monthly_price, 2), coalesce(nullif(trim(p_currency), ''), 'EGP'), now())
  on conflict (id) do update
    set monthly_subscription_price = excluded.monthly_subscription_price,
        currency = excluded.currency,
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.admin_update_subscription_pricing(numeric, text) from public;
grant execute on function public.admin_update_subscription_pricing(numeric, text) to authenticated;

alter table public.app_settings
  add column if not exists support_email text,
  add column if not exists support_phone text,
  add column if not exists support_facebook_url text,
  add column if not exists support_instagram_url text,
  add column if not exists support_tiktok_url text,
  add column if not exists support_x_url text;

create or replace function public.admin_update_support_contact(
  p_support_email text default null,
  p_support_phone text default null,
  p_support_facebook_url text default null,
  p_support_instagram_url text default null,
  p_support_tiktok_url text default null,
  p_support_x_url text default null
)
returns public.app_settings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.app_settings;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  insert into public.app_settings (
    id,
    support_email,
    support_phone,
    support_facebook_url,
    support_instagram_url,
    support_tiktok_url,
    support_x_url,
    updated_at
  )
  values (
    1,
    nullif(trim(coalesce(p_support_email, '')), ''),
    nullif(regexp_replace(coalesce(p_support_phone, ''), '\D', '', 'g'), ''),
    nullif(trim(coalesce(p_support_facebook_url, '')), ''),
    nullif(trim(coalesce(p_support_instagram_url, '')), ''),
    nullif(trim(coalesce(p_support_tiktok_url, '')), ''),
    nullif(trim(coalesce(p_support_x_url, '')), ''),
    now()
  )
  on conflict (id) do update
    set support_email = excluded.support_email,
        support_phone = excluded.support_phone,
        support_facebook_url = excluded.support_facebook_url,
        support_instagram_url = excluded.support_instagram_url,
        support_tiktok_url = excluded.support_tiktok_url,
        support_x_url = excluded.support_x_url,
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.admin_update_support_contact(text, text, text, text, text, text) from public;
grant execute on function public.admin_update_support_contact(text, text, text, text, text, text) to authenticated;
