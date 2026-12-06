-- Addon unlock requests, ready-made packs, and usage tracking

create table if not exists public.subscription_addon_packs (
  pack_key text primary key,
  title_ar text not null,
  title_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  feature_keys text[] not null default '{}',
  price numeric(12, 2) not null default 0 check (price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.addon_unlock_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature_key text references public.subscription_addons (feature_key) on delete cascade,
  pack_key text references public.subscription_addon_packs (pack_key) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  constraint addon_unlock_requests_target_chk check (
    (feature_key is not null and pack_key is null)
    or (feature_key is null and pack_key is not null)
  )
);

create unique index if not exists addon_unlock_requests_pending_feature_uidx
  on public.addon_unlock_requests (user_id, feature_key)
  where status = 'pending' and feature_key is not null;

create unique index if not exists addon_unlock_requests_pending_pack_uidx
  on public.addon_unlock_requests (user_id, pack_key)
  where status = 'pending' and pack_key is not null;

create index if not exists addon_unlock_requests_status_idx
  on public.addon_unlock_requests (status, created_at desc);

create table if not exists public.profile_addon_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature_key text not null references public.subscription_addons (feature_key) on delete cascade,
  open_count integer not null default 0 check (open_count >= 0),
  last_opened_at timestamptz not null default now(),
  primary key (user_id, feature_key)
);

create index if not exists profile_addon_usage_feature_last_idx
  on public.profile_addon_usage (feature_key, last_opened_at desc);

alter table public.subscription_addon_packs enable row level security;
alter table public.addon_unlock_requests enable row level security;
alter table public.profile_addon_usage enable row level security;

drop policy if exists "Anyone authenticated can read addon packs" on public.subscription_addon_packs;
create policy "Anyone authenticated can read addon packs"
  on public.subscription_addon_packs for select
  to authenticated
  using (true);

drop policy if exists "Admins manage addon packs" on public.subscription_addon_packs;
create policy "Admins manage addon packs"
  on public.subscription_addon_packs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users manage own unlock requests" on public.addon_unlock_requests;
create policy "Users manage own unlock requests"
  on public.addon_unlock_requests for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users insert own unlock requests" on public.addon_unlock_requests;
create policy "Users insert own unlock requests"
  on public.addon_unlock_requests for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Admins update unlock requests" on public.addon_unlock_requests;
create policy "Admins update unlock requests"
  on public.addon_unlock_requests for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Users read own addon usage" on public.profile_addon_usage;
create policy "Users read own addon usage"
  on public.profile_addon_usage for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Users upsert own addon usage" on public.profile_addon_usage;
create policy "Users upsert own addon usage"
  on public.profile_addon_usage for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users update own addon usage" on public.profile_addon_usage;
create policy "Users update own addon usage"
  on public.profile_addon_usage for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Admins manage addon usage" on public.profile_addon_usage;
create policy "Admins manage addon usage"
  on public.profile_addon_usage for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.subscription_addon_packs (
  pack_key, title_ar, title_en, description_ar, description_en, feature_keys, price, sort_order
)
values
  (
    'insights',
    'باقة الرؤية',
    'Insights pack',
    'تقارير + أهداف ادخارية بسعر أوفر من الفتح المنفرد.',
    'Reports + savings goals cheaper than buying each alone.',
    array['reports', 'savings'],
    69,
    10
  ),
  (
    'money_tools',
    'باقة أدوات الفلوس',
    'Money tools pack',
    'استثمارات + ديون لمتابعة الأصول والالتزامات.',
    'Investments + debts to track assets and obligations.',
    array['investments', 'debts'],
    99,
    20
  ),
  (
    'complete',
    'الباقة الكاملة',
    'Complete pack',
    'كل الصفحات الإضافية في عرض واحد.',
    'All paid add-on pages in one offer.',
    array['reports', 'investments', 'savings', 'debts', 'friends'],
    149,
    30
  )
on conflict (pack_key) do nothing;

create or replace function public.request_addon_unlock(
  p_feature_key text default null,
  p_pack_key text default null,
  p_note text default null
)
returns public.addon_unlock_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.addon_unlock_requests;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if (p_feature_key is null and p_pack_key is null)
     or (p_feature_key is not null and p_pack_key is not null) then
    raise exception 'invalid_target';
  end if;

  if p_feature_key is not null then
    if not exists (
      select 1 from public.subscription_addons
      where feature_key = p_feature_key and is_active and requires_purchase
    ) then
      raise exception 'addon_not_purchasable';
    end if;

    if exists (
      select 1 from public.profile_addons
      where user_id = v_uid and feature_key = p_feature_key
    ) then
      raise exception 'already_unlocked';
    end if;
  end if;

  if p_pack_key is not null then
    if not exists (
      select 1 from public.subscription_addon_packs
      where pack_key = p_pack_key and is_active
    ) then
      raise exception 'pack_not_found';
    end if;
  end if;

  select * into v_row
  from public.addon_unlock_requests
  where user_id = v_uid
    and status = 'pending'
    and (
      (p_feature_key is not null and feature_key = p_feature_key)
      or (p_pack_key is not null and pack_key = p_pack_key)
    )
  limit 1;

  if v_row.id is not null then
    return v_row;
  end if;

  insert into public.addon_unlock_requests (user_id, feature_key, pack_key, note)
  values (
    v_uid,
    p_feature_key,
    p_pack_key,
    nullif(trim(coalesce(p_note, '')), '')
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.request_addon_unlock(text, text, text) from public;
grant execute on function public.request_addon_unlock(text, text, text) to authenticated;

create or replace function public.admin_resolve_addon_request(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
)
returns public.addon_unlock_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.addon_unlock_requests;
  v_keys text[];
  v_key text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  select * into v_req
  from public.addon_unlock_requests
  where id = p_request_id
  for update;

  if v_req.id is null then
    raise exception 'request_not_found';
  end if;

  if v_req.status <> 'pending' then
    raise exception 'request_not_pending';
  end if;

  if p_approve then
    if v_req.feature_key is not null then
      v_keys := array[v_req.feature_key];
    else
      select feature_keys into v_keys
      from public.subscription_addon_packs
      where pack_key = v_req.pack_key;
    end if;

    if v_keys is null or array_length(v_keys, 1) is null then
      raise exception 'empty_pack';
    end if;

    foreach v_key in array v_keys loop
      insert into public.profile_addons (user_id, feature_key, unlocked_by, note, unlocked_at)
      values (
        v_req.user_id,
        v_key,
        auth.uid(),
        nullif(trim(coalesce(p_note, '')), ''),
        now()
      )
      on conflict (user_id, feature_key) do update
        set unlocked_by = excluded.unlocked_by,
            note = coalesce(excluded.note, public.profile_addons.note),
            unlocked_at = now();
    end loop;

    update public.addon_unlock_requests
    set status = 'approved',
        resolved_at = now(),
        resolved_by = auth.uid(),
        note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note)
    where id = p_request_id
    returning * into v_req;
  else
    update public.addon_unlock_requests
    set status = 'rejected',
        resolved_at = now(),
        resolved_by = auth.uid(),
        note = coalesce(nullif(trim(coalesce(p_note, '')), ''), note)
    where id = p_request_id
    returning * into v_req;
  end if;

  return v_req;
end;
$$;

revoke all on function public.admin_resolve_addon_request(uuid, boolean, text) from public;
grant execute on function public.admin_resolve_addon_request(uuid, boolean, text) to authenticated;

create or replace function public.touch_addon_usage(p_feature_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if p_feature_key is null or length(trim(p_feature_key)) = 0 then
    raise exception 'invalid_feature_key';
  end if;

  if not exists (
    select 1 from public.subscription_addons where feature_key = p_feature_key
  ) then
    return;
  end if;

  insert into public.profile_addon_usage (user_id, feature_key, open_count, last_opened_at)
  values (v_uid, p_feature_key, 1, now())
  on conflict (user_id, feature_key) do update
    set open_count = public.profile_addon_usage.open_count + 1,
        last_opened_at = now();
end;
$$;

revoke all on function public.touch_addon_usage(text) from public;
grant execute on function public.touch_addon_usage(text) to authenticated;

create or replace function public.admin_upsert_addon_pack(
  p_pack_key text,
  p_price numeric,
  p_is_active boolean default true
)
returns public.subscription_addon_packs
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.subscription_addon_packs;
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

  update public.subscription_addon_packs
  set price = round(p_price, 2),
      is_active = coalesce(p_is_active, true),
      updated_at = now()
  where pack_key = p_pack_key
  returning * into v_row;

  if v_row.pack_key is null then
    raise exception 'pack_not_found';
  end if;

  return v_row;
end;
$$;

revoke all on function public.admin_upsert_addon_pack(text, numeric, boolean) from public;
grant execute on function public.admin_upsert_addon_pack(text, numeric, boolean) to authenticated;
