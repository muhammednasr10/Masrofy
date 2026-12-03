-- Loan categories in the default catalog, with a stable special_key for app logic.

alter table public.default_categories
  add column if not exists special_key text;

alter table public.categories
  add column if not exists special_key text;

create unique index if not exists default_categories_special_key_idx
  on public.default_categories (special_key)
  where special_key is not null;

create index if not exists categories_user_special_key_idx
  on public.categories (user_id, special_key)
  where special_key is not null;

insert into public.default_categories (name, icon, color, parent_name, flow, sort_order, special_key)
select v.name, v.icon, v.color, v.parent_name, v.flow::public.category_flow, v.sort_order, v.special_key
from (
  values
    ('سلفة', '🤝', '#0ea5e9', null::text, 'expense', 90, 'loan'),
    ('رد السلفة', '↩️', '#14b8a6', null::text, 'expense', 91, 'loan_repay')
) as v(name, icon, color, parent_name, flow, sort_order, special_key)
where not exists (
  select 1
  from public.default_categories d
  where d.special_key = v.special_key
     or (
       lower(d.name) = lower(v.name)
       and coalesce(d.parent_name, '') = coalesce(v.parent_name, '')
     )
);

update public.default_categories
set special_key = 'loan',
    icon = coalesce(nullif(icon, ''), '🤝'),
    color = coalesce(nullif(color, ''), '#0ea5e9'),
    flow = 'expense'
where lower(name) = 'سلفة'
  and parent_name is null
  and special_key is distinct from 'loan';

update public.default_categories
set special_key = 'loan_repay',
    icon = coalesce(nullif(icon, ''), '↩️'),
    color = coalesce(nullif(color, ''), '#14b8a6'),
    flow = 'expense'
where lower(name) = 'رد السلفة'
  and parent_name is null
  and special_key is distinct from 'loan_repay';

-- Ensure every existing user already has these categories.
insert into public.categories (user_id, name, icon, color, parent_category_id, sort_order, flow, special_key)
select
  p.id,
  d.name,
  d.icon,
  d.color,
  null,
  d.sort_order,
  d.flow,
  d.special_key
from public.profiles p
cross join public.default_categories d
where d.special_key in ('loan', 'loan_repay')
  and d.is_active
  and not exists (
    select 1
    from public.categories c
    where c.user_id = p.id
      and c.parent_category_id is null
      and (
        c.special_key = d.special_key
        or lower(c.name) = lower(d.name)
      )
  );

update public.categories c
set special_key = d.special_key,
    icon = d.icon,
    color = d.color,
    flow = d.flow
from public.default_categories d
where d.special_key in ('loan', 'loan_repay')
  and c.parent_category_id is null
  and lower(c.name) = lower(d.name)
  and c.special_key is distinct from d.special_key;

create or replace function public.import_default_categories()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  rec public.default_categories%rowtype;
  parent_id uuid;
  v_inserted integer := 0;
  v_synced integer := 0;
  v_row_count integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  for rec in
    select *
    from public.default_categories d
    where d.is_active
      and d.parent_name is null
    order by d.sort_order, d.name
  loop
    if exists (
      select 1
      from public.categories c
      where c.user_id = v_user_id
        and c.parent_category_id is null
        and (
          (rec.special_key is not null and c.special_key = rec.special_key)
          or c.name = rec.name
        )
    ) then
      update public.categories c
      set icon = rec.icon,
          color = rec.color,
          flow = rec.flow,
          special_key = coalesce(rec.special_key, c.special_key),
          name = rec.name
      where c.user_id = v_user_id
        and c.parent_category_id is null
        and (
          (rec.special_key is not null and c.special_key = rec.special_key)
          or c.name = rec.name
        )
        and (
          c.icon is distinct from rec.icon
          or c.color is distinct from rec.color
          or c.flow is distinct from rec.flow
          or c.special_key is distinct from rec.special_key
          or c.name is distinct from rec.name
        );

      get diagnostics v_row_count = row_count;
      v_synced := v_synced + v_row_count;
    else
      insert into public.categories (user_id, name, icon, color, sort_order, flow, special_key)
      values (v_user_id, rec.name, rec.icon, rec.color, rec.sort_order, rec.flow, rec.special_key);

      v_inserted := v_inserted + 1;
    end if;
  end loop;

  for rec in
    select *
    from public.default_categories d
    where d.is_active
      and d.parent_name is not null
    order by d.sort_order, d.name
  loop
    select c.id
    into parent_id
    from public.categories c
    where c.user_id = v_user_id
      and c.parent_category_id is null
      and c.name = rec.parent_name
    limit 1;

    if parent_id is null then
      continue;
    end if;

    if exists (
      select 1
      from public.categories c
      where c.user_id = v_user_id
        and c.parent_category_id = parent_id
        and c.name = rec.name
    ) then
      update public.categories c
      set icon = rec.icon,
          color = rec.color,
          flow = rec.flow,
          special_key = coalesce(rec.special_key, c.special_key)
      where c.user_id = v_user_id
        and c.parent_category_id = parent_id
        and c.name = rec.name
        and (
          c.icon is distinct from rec.icon
          or c.color is distinct from rec.color
          or c.flow is distinct from rec.flow
          or c.special_key is distinct from rec.special_key
        );

      get diagnostics v_row_count = row_count;
      v_synced := v_synced + v_row_count;
    else
      insert into public.categories (
        user_id,
        name,
        icon,
        color,
        parent_category_id,
        sort_order,
        flow,
        special_key
      )
      values (
        v_user_id,
        rec.name,
        rec.icon,
        rec.color,
        parent_id,
        rec.sort_order,
        rec.flow,
        rec.special_key
      );

      v_inserted := v_inserted + 1;
    end if;
  end loop;

  return json_build_object(
    'inserted', v_inserted,
    'synced', v_synced
  );
end;
$$;

revoke all on function public.import_default_categories() from public;
grant execute on function public.import_default_categories() to authenticated;
