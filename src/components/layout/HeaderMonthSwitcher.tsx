"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useSelectedMonth } from "@/components/month/SelectedMonthProvider";
import { getPlanMonthKey, shiftPlanMonthKey } from "@/lib/calendar";

export default function HeaderMonthSwitcher() {
  const t = useTranslations();
  const { planMonthKey, setPlanMonthKey, month, monthStartDay } = useSelectedMonth();
  const currentKey = getPlanMonthKey(new Date(), monthStartDay);
  const isCurrent = planMonthKey === currentKey;

  return (
    <div data-tour="month-switcher" className="flex min-w-0 items-center justify-center gap-1">
      <button
        type="button"
        onClick={() => setPlanMonthKey(shiftPlanMonthKey(planMonthKey, -1, monthStartDay))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50 sm:h-9 sm:w-9"
        aria-label={t("monthSwitcher.previous")}
      >
        <span aria-hidden className="rtl:hidden">
          ‹
        </span>
        <span aria-hidden className="hidden rtl:inline">
          ›
        </span>
      </button>

      <label className="relative inline-flex h-10 min-w-0 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 px-3 sm:h-9 sm:min-w-36">
        <span className="text-sm font-semibold text-emerald-900">{month.label}</span>
        <input
          type="month"
          value={planMonthKey}
          onChange={(event) => setPlanMonthKey(event.target.value)}
          aria-label={t("monthSwitcher.pick")}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>

      <button
        type="button"
        onClick={() => setPlanMonthKey(shiftPlanMonthKey(planMonthKey, 1, monthStartDay))}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-50 sm:h-9 sm:w-9"
        aria-label={t("monthSwitcher.next")}
      >
        <span aria-hidden className="rtl:hidden">
          ›
        </span>
        <span aria-hidden className="hidden rtl:inline">
          ‹
        </span>
      </button>

      {isCurrent ? null : (
        <button
          type="button"
          onClick={() => setPlanMonthKey(currentKey)}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 sm:h-9 sm:w-9"
          aria-label={t("monthSwitcher.current")}
          title={t("monthSwitcher.current")}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
            <rect
              x="3.5"
              y="5"
              width="17"
              height="15"
              rx="2.5"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M8 3.5v3M16 3.5v3M3.5 10h17"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx="12" cy="15" r="1.4" fill="currentColor" />
          </svg>
        </button>
      )}
    </div>
  );
}
