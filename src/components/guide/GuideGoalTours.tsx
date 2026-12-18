"use client";

import { useTour } from "@/components/guide/TourProvider";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { GuideGoalTourId } from "@/lib/guide/goal-tour-steps";

const GOALS: GuideGoalTourId[] = ["firstWeek", "custody", "plan"];

export default function GuideGoalTours() {
  const t = useTranslations();
  const { startGoalTour } = useTour();

  return (
    <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{t("guide.goals.title")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("guide.goals.subtitle")}</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {GOALS.map((goalId) => (
          <button
            key={goalId}
            type="button"
            onClick={() => startGoalTour(goalId)}
            className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-4 text-start transition hover:bg-emerald-50"
          >
            <p className="font-medium text-emerald-900">{t(`guide.goals.${goalId}.title`)}</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-900/70">
              {t(`guide.goals.${goalId}.body`)}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
