"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";

type GuideWelcomeCardProps = {
  busy: boolean;
  onStartTour: () => void;
  onLater: () => void;
  onHome: () => void;
};

export default function GuideWelcomeCard({
  busy,
  onStartTour,
  onLater,
  onHome,
}: GuideWelcomeCardProps) {
  const t = useTranslations();

  return (
    <section className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm sm:p-7">
      <p className="text-sm font-medium text-emerald-700">{t("guide.welcome.eyebrow")}</p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-900">{t("guide.welcome.title")}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">{t("guide.welcome.body")}</p>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={busy}
          onClick={onLater}
          className="min-h-12 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {t("guide.welcome.startChecklist")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onStartTour}
          className="min-h-12 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          {t("guide.welcome.startTour")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onHome}
          className="min-h-12 rounded-2xl px-5 py-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60"
        >
          {t("guide.welcome.goHome")}
        </button>
      </div>
    </section>
  );
}
