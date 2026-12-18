"use client";

import GuideFeatureHints from "@/components/guide/GuideFeatureHints";
import GuideGoalTours from "@/components/guide/GuideGoalTours";
import GuideSetupSteps from "@/components/guide/GuideSetupSteps";
import GuideTourMap from "@/components/guide/GuideTourMap";
import GuideWelcomeCard from "@/components/guide/GuideWelcomeCard";
import { useTour } from "@/components/guide/TourProvider";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import { useGuidePage } from "@/hooks/useGuidePage";

export default function GuidePage() {
  const t = useTranslations();
  const page = useGuidePage();
  const { startSetupHighlight, startQuickTour } = useTour();
  const tourCompleted = Boolean(page.data?.flags.guide_tour_completed);

  if (page.loading || !page.data) {
    return <PageLoading label={t("common.loading")} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-emerald-700">{t("guide.eyebrow")}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900 sm:text-3xl">{t("guide.title")}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">{t("guide.subtitle")}</p>
      </div>

      <FeedbackBanner error={page.error} message={page.message} />

      {page.showWelcome ? (
        <GuideWelcomeCard
          busy={page.busy}
          onStartTour={() => void page.dismissWelcome("tour")}
          onLater={() => void page.dismissWelcome("later")}
          onHome={() => void page.dismissWelcome("home")}
        />
      ) : null}

      <GuideSetupSteps
        progress={page.data.progress}
        busy={page.busy}
        onAcknowledgeReports={() => void page.acknowledgeReports()}
        onOpenStep={startSetupHighlight}
      />

      <GuideGoalTours />

      <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t("guide.tourSection.title")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("guide.tourSection.subtitle")}</p>
            <p className="mt-2 text-xs text-slate-400">{t("guide.tourSection.vsSetup")}</p>
            <p className="mt-2 text-xs text-slate-400">{t("guide.tourSection.escHint")}</p>
            {tourCompleted ? (
              <p className="mt-2 text-xs text-emerald-700">{t("guide.tourSection.quickHint")}</p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:items-stretch">
            <button
              type="button"
              onClick={startQuickTour}
              className="min-h-12 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              {t("guide.tourSection.quick")}
            </button>
            <button
              type="button"
              data-tour="guide-restart-tour"
              onClick={page.restartTour}
              className="min-h-11 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-2.5 text-sm font-medium text-emerald-800 transition hover:bg-emerald-100"
            >
              {tourCompleted
                ? t("guide.tourSection.restart")
                : t("guide.tourSection.startFull")}
            </button>
          </div>
        </div>
      </section>

      <GuideTourMap />

      <GuideFeatureHints />
    </div>
  );
}
