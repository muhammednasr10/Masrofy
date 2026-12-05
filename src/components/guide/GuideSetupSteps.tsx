"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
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

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("guide.setup.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("guide.setup.subtitle")}</p>
        </div>
        <p className="text-sm font-medium text-emerald-700">
          {t("guide.setup.progress", {
            done: progress.completedCount,
            total: progress.totalCount,
          })}
        </p>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={progress.completedCount}
        aria-valuemin={0}
        aria-valuemax={progress.totalCount}
      >
        <div
          className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
          style={{
            width: `${progress.totalCount === 0 ? 0 : (progress.completedCount / progress.totalCount) * 100}%`,
          }}
        />
      </div>

      <ul className="space-y-3">
        {progress.steps.map((step) => {
          const done = step.status === "done";

          return (
            <li
              key={step.id}
              className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {t(`guide.setup.steps.${step.id}.title`)}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        done
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {done ? t("guide.setup.statusDone") : t("guide.setup.statusTodo")}
                    </span>
                    {step.kind === "learn" ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                        {t("guide.setup.learnBadge")}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {t(`guide.setup.steps.${step.id}.body`)}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    {t(`guide.setup.steps.${step.id}.hint`)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col gap-2 sm:items-stretch">
                  {step.id === "reports" && !done ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onAcknowledgeReports}
                      className="min-h-11 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {t("guide.setup.gotIt")}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onOpenStep(step.id)}
                    className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-sm font-medium text-emerald-800 transition hover:bg-emerald-100"
                  >
                    {done ? t("guide.setup.openAgain") : t(`guide.setup.steps.${step.id}.cta`)}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-slate-400">{t("guide.setup.noBlock")}</p>
    </section>
  );
}
