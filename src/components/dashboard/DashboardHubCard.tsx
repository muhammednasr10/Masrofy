"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { DashboardHubCard as HubCard } from "@/hooks/useDashboardHubCards";

const toneClasses = {
  emerald: "from-emerald-50 to-white hover:border-emerald-200",
  red: "from-red-50 to-white hover:border-red-200",
  indigo: "from-indigo-50 to-white hover:border-indigo-200",
  amber: "from-amber-50 to-white hover:border-amber-200",
  slate: "from-slate-100 to-white hover:border-slate-300",
  sky: "from-sky-50 to-white hover:border-sky-200",
};

const statToneClasses = {
  default: "text-slate-900",
  good: "text-emerald-700",
  bad: "text-red-600",
};

export default function DashboardHubCard({
  href,
  icon,
  title,
  description,
  primaryValue,
  secondaryValue,
  stats,
  tone,
  tourTarget,
  locked,
}: HubCard) {
  const t = useTranslations();

  return (
    <Link
      href={href}
      data-tour={tourTarget}
      className={`group relative block rounded-3xl border bg-gradient-to-br p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${
        locked
          ? "border-amber-100 from-slate-50 to-white opacity-80 hover:border-amber-200"
          : `border-white ${toneClasses[tone]}`
      }`}
    >
      {locked ? (
        <span className="absolute end-3 top-3 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
          {t("dashboard.hubLockedBadge")}
        </span>
      ) : null}

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-2xl shadow-sm">
            {icon}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{description}</p>
          </div>
        </div>
        <span className="mt-1 text-slate-300 transition group-hover:text-emerald-600" aria-hidden>
          ‹
        </span>
      </div>

      {locked ? (
        <p className="mt-4 text-sm font-medium text-amber-800">{t("dashboard.hubUnlockCta")}</p>
      ) : stats && stats.length > 0 ? (
        <dl className="mt-4 space-y-2">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex items-baseline justify-between gap-3 border-t border-black/5 pt-2 first:border-t-0 first:pt-0"
            >
              <dt className="text-xs text-slate-500 sm:text-sm">{stat.label}</dt>
              <dd
                className={`shrink-0 text-sm font-semibold sm:text-base ${
                  statToneClasses[stat.tone ?? "default"]
                }`}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <>
          {primaryValue ? (
            <p className="mt-4 text-xl font-semibold leading-7 text-slate-900">{primaryValue}</p>
          ) : null}
          {secondaryValue ? (
            <p className="mt-1 line-clamp-2 text-sm text-slate-500">{secondaryValue}</p>
          ) : null}
        </>
      )}
    </Link>
  );
}
