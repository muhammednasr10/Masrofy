"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";

type PlanStepProps = {
  plannedIncome: string;
  planNotes: string;
  onPlannedIncomeChange: (value: string) => void;
  onPlanNotesChange: (value: string) => void;
};

export default function OnboardingPlanStep({
  plannedIncome,
  planNotes,
  onPlannedIncomeChange,
  onPlanNotesChange,
}: PlanStepProps) {
  const t = useTranslations();

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">{t("onboarding.planStepTitle")}</h2>
      <p className="text-sm text-slate-500">{t("onboarding.planStepSubtitle")}</p>

      <label className="block space-y-2">
        <span className="text-sm text-slate-600">{t("onboarding.plannedIncome")}</span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={plannedIncome}
          onChange={(event) => onPlannedIncomeChange(event.target.value)}
          placeholder={t("onboarding.plannedIncomePlaceholder")}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm text-slate-600">{t("onboarding.planNotes")}</span>
        <input
          type="text"
          value={planNotes}
          onChange={(event) => onPlanNotesChange(event.target.value)}
          placeholder={t("onboarding.planNotesPlaceholder")}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>
    </div>
  );
}
