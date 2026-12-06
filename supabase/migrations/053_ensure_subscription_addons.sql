-- Ensure add-on catalog exists (safe to re-run if 052 partially applied)

create table if not exists public.subscription_addons (
  feature_key text primary key,
  title_ar text not null,
  title_en text not null,
  route_path text not null,
  price numeric(12, 2) not null default 0 check (price >= 0),
  requires_purchase boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_addons (
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature_key text not null references public.subscription_addons (feature_key) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unlocked_by uuid references public.profiles (id) on delete set null,
  note text,
  primary key (user_id, feature_key)
);

create index if not exists profile_addons_user_id_idx on public.profile_addons (user_id);

alter table public.subscription_addons enable row level security;
alter table public.profile_addons enable row level security;

drop policy if exists "Anyone authenticated can read addons" on public.subscription_addons;
create policy "Anyone authenticated can read addons"
  on public.subscription_addons for select
  to authenticated
  using (true);

drop policy if exists "Admins manage addons" on public.subscription_addons;
create policy "Admins manage addons"
  on public.subscription_addons for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users read own addons" on public.profile_addons;
create policy "Users read own addons"
  on public.profile_addons for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage profile addons" on public.profile_addons;
create policy "Admins manage profile addons"
  on public.profile_addons for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.subscription_addons (
  feature_key, title_ar, title_en, route_path, price, requires_purchase, sort_order
)
values
  ('reports', 'التقارير', 'Reports', '/reports', 49, false, 10),
  ('investments', 'الاستثمارات', 'Investments', '/investments', 79, false, 20),
  ('savings', 'الأهداف الادخارية', 'Savings goals', '/savings', 39, false, 30),
  ('debts', 'الديون', 'Debts', '/debts', 39, false, 40),
  ('friends', 'العلاقات', 'Friends', '/friends', 29, false, 50)
on conflict (feature_key) do nothing;

create or replace function public.admin_upsert_subscription_addon(
  p_feature_key text,
  p_price numeric,
  p_requires_purchase boolean,
  p_is_active boolean default true
)
returns public.subscription_addons
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.subscription_addons;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  if p_price is null or p_price < 0 then
    raise exception 'invalid_price';
  end if;

  update public.subscription_addons
  set price = round(p_price, 2),
      requires_purchase = coalesce(p_requires_purchase, false),
      is_active = coalesce(p_is_active, true),
      updated_at = now()
  where feature_key = p_feature_key
  returning * into v_row;

  if v_row.feature_key is null then
    raise exception 'addon_not_found';
  end if;

  return v_row;
end;
$$;

revoke all on function public.admin_upsert_subscription_addon(text, numeric, boolean, boolean) from public;
grant execute on function public.admin_upsert_subscription_addon(text, numeric, boolean, boolean) to authenticated;

create or replace function public.admin_set_profile_addon(
  p_user_id uuid,
  p_feature_key text,
  p_unlocked boolean,
  p_note text default null
)
returns void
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

  if p_unlocked then
    insert into public.profile_addons (user_id, feature_key, unlocked_by, note, unlocked_at)
    values (p_user_id, p_feature_key, auth.uid(), nullif(trim(coalesce(p_note, '')), ''), now())
    on conflict (user_id, feature_key) do update
      set unlocked_by = excluded.unlocked_by,
          note = excluded.note,
          unlocked_at = now();
  else
    delete from public.profile_addons
    where user_id = p_user_id
      and feature_key = p_feature_key;
  end if;
end;
$$;

revoke all on function public.admin_set_profile_addon(uuid, text, boolean, text) from public;
grant execute on function public.admin_set_profile_addon(uuid, text, boolean, text) to authenticated;
