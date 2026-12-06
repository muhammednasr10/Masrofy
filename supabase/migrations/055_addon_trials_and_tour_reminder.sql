-- One-time 3-day add-on trial + quick-tour reminder flag

alter table public.profiles
  add column if not exists guide_quick_tour_reminder_dismissed boolean not null default false;

create table if not exists public.profile_addon_trials (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  feature_key text not null references public.subscription_addons (feature_key) on delete cascade,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint profile_addon_trials_window_chk check (ends_at > started_at)
);

create index if not exists profile_addon_trials_active_idx
  on public.profile_addon_trials (feature_key, ends_at);

alter table public.profile_addon_trials enable row level security;

drop policy if exists "Users read own addon trials" on public.profile_addon_trials;
create policy "Users read own addon trials"
  on public.profile_addon_trials for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage addon trials" on public.profile_addon_trials;
create policy "Admins manage addon trials"
  on public.profile_addon_trials for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.start_addon_trial(p_feature_key text)
returns public.profile_addon_trials
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.profile_addon_trials;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if p_feature_key is null or length(trim(p_feature_key)) = 0 then
    raise exception 'invalid_feature_key';
  end if;

  if not exists (
    select 1
    from public.subscription_addons
    where feature_key = p_feature_key
      and is_active
      and requires_purchase
  ) then
    raise exception 'addon_not_purchasable';
  end if;

  if exists (
    select 1 from public.profile_addons
    where user_id = v_uid and feature_key = p_feature_key
  ) then
    raise exception 'already_unlocked';
  end if;

  if exists (
    select 1 from public.profile_addon_trials where user_id = v_uid
  ) then
    raise exception 'trial_already_used';
  end if;

  insert into public.profile_addon_trials (user_id, feature_key, started_at, ends_at)
  values (v_uid, p_feature_key, now(), now() + interval '3 days')
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.start_addon_trial(text) from public;
grant execute on function public.start_addon_trial(text) to authenticated;

create or replace function public.dismiss_guide_quick_tour_reminder()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  update public.profiles
  set guide_quick_tour_reminder_dismissed = true
  where id = auth.uid();
end;
$$;

revoke all on function public.dismiss_guide_quick_tour_reminder() from public;
grant execute on function public.dismiss_guide_quick_tour_reminder() to authenticated;
