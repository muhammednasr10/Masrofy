-- User guide welcome + tour progress (per-profile, RLS via profiles policies)

alter table public.profiles
  add column if not exists guide_welcome_seen boolean not null default false,
  add column if not exists guide_tour_completed boolean not null default false,
  add column if not exists guide_reports_ack boolean not null default false;

comment on column public.profiles.guide_welcome_seen is
  'True after the first-login guide welcome is dismissed (start tour / later / go home).';
comment on column public.profiles.guide_tour_completed is
  'True after the user finishes or ends the interactive product tour at least once.';
comment on column public.profiles.guide_reports_ack is
  'Educational setup step: user acknowledged where to find reports/summary.';

-- Existing accounts should not be forced into the welcome screen.
update public.profiles
set guide_welcome_seen = true
where guide_welcome_seen = false
  and onboarding_completed = true;
