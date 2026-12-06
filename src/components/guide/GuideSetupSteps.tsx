"use client";

import { useMemo } from "react";
import GuideSetupStepCard from "@/components/guide/GuideSetupStepCard";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import type { GuideSetupProgress, GuideSetupStepId } from "@/lib/guide/types";

type GuideSetupStepsProps = {
  progress: GuideSetupProgress;
  busy: boolean;
  onAcknowledgeReports: () => void;
  onOpenStep: (stepId: GuideSetupStepId) => void;
};

export default function GuideSetupSteps({
  progress,
  busy,
  onAcknowledgeReports,
  onOpenStep,
}: GuideSetupStepsProps) {
  const t = useTranslations();
  const { filterSetupProgress, loading } = useAddonAccess();
  const visibleProgress = useMemo(
    () => filterSetupProgress(progress),
    [filterSetupProgress, progress],
  );

  if (loading || visibleProgress.totalCount === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("guide.setup.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("guide.setup.subtitle")}</p>
        </div>
        <p className="text-sm font-medium text-emerald-700">
          {t("guide.setup.progress", {
            done: visibleProgress.completedCount,
            total: visibleProgress.totalCount,
          })}
        </p>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={visibleProgress.completedCount}
        aria-valuemin={0}
        aria-valuemax={visibleProgress.totalCount}
      >
        <div
          className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
          style={{
            width: `${(visibleProgress.completedCount / visibleProgress.totalCount) * 100}%`,
          }}
        />
      </div>

      <ul className="space-y-3">
        {visibleProgress.steps.map((step) => (
          <GuideSetupStepCard
            key={step.id}
            step={step}
            busy={busy}
            onAcknowledgeReports={onAcknowledgeReports}
            onOpenStep={onOpenStep}
          />
        ))}
      </ul>

      <p className="text-xs text-slate-400">{t("guide.setup.noBlock")}</p>
    </section>
  );
}
