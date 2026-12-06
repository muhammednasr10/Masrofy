-- Unlock receipts ledger (even for offline / manual payments)

create table if not exists public.addon_unlock_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  feature_key text references public.subscription_addons (feature_key) on delete set null,
  pack_key text references public.subscription_addon_packs (pack_key) on delete set null,
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  currency text not null default 'EGP',
  source text not null default 'manual'
    check (source in ('request_approve', 'admin_unlock', 'manual')),
  request_id uuid references public.addon_unlock_requests (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  constraint addon_unlock_receipts_target_chk check (
    (feature_key is not null and pack_key is null)
    or (feature_key is null and pack_key is not null)
  )
);

create index if not exists addon_unlock_receipts_created_idx
  on public.addon_unlock_receipts (created_at desc);

create index if not exists addon_unlock_receipts_user_idx
  on public.addon_unlock_receipts (user_id, created_at desc);

alter table public.addon_unlock_receipts enable row level security;

drop policy if exists "Admins read unlock receipts" on public.addon_unlock_receipts;
create policy "Admins read unlock receipts"
  on public.addon_unlock_receipts for select
  to authenticated
  using (public.is_admin() or user_id = auth.uid());

drop policy if exists "Admins manage unlock receipts" on public.addon_unlock_receipts;
create policy "Admins manage unlock receipts"
  on public.addon_unlock_receipts for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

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
  v_amount numeric(12, 2) := 0;
  v_currency text := 'EGP';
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

  select coalesce(currency, 'EGP') into v_currency
  from public.app_settings
  where id = 1;

  if p_approve then
    if v_req.feature_key is not null then
      v_keys := array[v_req.feature_key];
      select coalesce(price, 0) into v_amount
      from public.subscription_addons
      where feature_key = v_req.feature_key;
    else
      select feature_keys, coalesce(price, 0)
        into v_keys, v_amount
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

    insert into public.addon_unlock_receipts (
      user_id, feature_key, pack_key, amount, currency, source, request_id, created_by, note
    )
    values (
      v_req.user_id,
      v_req.feature_key,
      v_req.pack_key,
      coalesce(v_amount, 0),
      coalesce(v_currency, 'EGP'),
      'request_approve',
      v_req.id,
      auth.uid(),
      nullif(trim(coalesce(p_note, '')), '')
    );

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
declare
  v_amount numeric(12, 2) := 0;
  v_currency text := 'EGP';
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

    select coalesce(price, 0) into v_amount
    from public.subscription_addons
    where feature_key = p_feature_key;

    select coalesce(currency, 'EGP') into v_currency
    from public.app_settings
    where id = 1;

    insert into public.addon_unlock_receipts (
      user_id, feature_key, pack_key, amount, currency, source, created_by, note
    )
    values (
      p_user_id,
      p_feature_key,
      null,
      coalesce(v_amount, 0),
      coalesce(v_currency, 'EGP'),
      'admin_unlock',
      auth.uid(),
      nullif(trim(coalesce(p_note, '')), '')
    );
  else
    delete from public.profile_addons
    where user_id = p_user_id
      and feature_key = p_feature_key;
  end if;
end;
$$;

create or replace function public.admin_create_addon_receipt(
  p_user_id uuid,
  p_feature_key text default null,
  p_pack_key text default null,
  p_amount numeric default null,
  p_note text default null
)
returns public.addon_unlock_receipts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.addon_unlock_receipts;
  v_amount numeric(12, 2);
  v_currency text := 'EGP';
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if not public.is_admin() then
    raise exception 'not_admin';
  end if;

  if (p_feature_key is null and p_pack_key is null)
     or (p_feature_key is not null and p_pack_key is not null) then
    raise exception 'invalid_target';
  end if;

  select coalesce(currency, 'EGP') into v_currency
  from public.app_settings
  where id = 1;

  if p_amount is not null then
    v_amount := p_amount;
  elsif p_feature_key is not null then
    select coalesce(price, 0) into v_amount
    from public.subscription_addons
    where feature_key = p_feature_key;
  else
    select coalesce(price, 0) into v_amount
    from public.subscription_addon_packs
    where pack_key = p_pack_key;
  end if;

  insert into public.addon_unlock_receipts (
    user_id, feature_key, pack_key, amount, currency, source, created_by, note
  )
  values (
    p_user_id,
    p_feature_key,
    p_pack_key,
    coalesce(v_amount, 0),
    coalesce(v_currency, 'EGP'),
    'manual',
    auth.uid(),
    nullif(trim(coalesce(p_note, '')), '')
  )
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.admin_create_addon_receipt(uuid, text, text, numeric, text) from public;
grant execute on function public.admin_create_addon_receipt(uuid, text, text, numeric, text) to authenticated;
