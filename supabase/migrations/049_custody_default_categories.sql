-- Custody categories (أمانة / رد الأمانة), parallel to loan categories.
-- Safe to run more than once in the Supabase SQL editor.

insert into public.default_categories (name, icon, color, parent_name, flow, sort_order, special_key)
select v.name, v.icon, v.color, v.parent_name, v.flow::public.category_flow, v.sort_order, v.special_key
from (
  values
    ('أمانة', '🔐', '#f59e0b', null::text, 'expense', 92, 'custody'),
    ('رد الأمانة', '🔓', '#d97706', null::text, 'expense', 93, 'custody_return')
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
set special_key = 'custody',
    icon = coalesce(nullif(icon, ''), '🔐'),
    color = coalesce(nullif(color, ''), '#f59e0b'),
    flow = 'expense'
where lower(name) = 'أمانة'
  and parent_name is null
  and special_key is distinct from 'custody';

update public.default_categories
set special_key = 'custody_return',
    icon = coalesce(nullif(icon, ''), '🔓'),
    color = coalesce(nullif(color, ''), '#d97706'),
    flow = 'expense'
where lower(name) = 'رد الأمانة'
  and parent_name is null
  and special_key is distinct from 'custody_return';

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
where d.special_key in ('custody', 'custody_return')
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
where d.special_key in ('custody', 'custody_return')
  and c.parent_category_id is null
  and lower(c.name) = lower(d.name)
  and c.special_key is distinct from d.special_key;
