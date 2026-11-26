-- Public subscription pricing controlled by admins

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
