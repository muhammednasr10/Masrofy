"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";

type TourTooltipPanelProps = {
  stepId: string;
  stepIndex: number;
  stepCount: number;
  waitingForTarget: boolean;
  allowInteraction: boolean;
  top: number;
  left: number;
  maxWidth: number;
  onNext: () => void;
  onPrev: () => void;
  onEnd: () => void;
};

export default function TourTooltipPanel({
  stepId,
  stepIndex,
  stepCount,
  waitingForTarget,
  allowInteraction,
  top,
  left,
  maxWidth,
  onNext,
  onPrev,
  onEnd,
}: TourTooltipPanelProps) {
  const t = useTranslations();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, [stepId]);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      className="absolute z-[111] rounded-3xl border border-emerald-100 bg-white p-4 shadow-xl outline-none sm:p-5"
      style={{
        top,
        left,
        width: maxWidth,
        maxWidth: "calc(100vw - 1.5rem)",
      }}
    >
      <p className="text-xs font-medium text-emerald-700">
        {t("guide.tour.stepOf", { current: stepIndex + 1, total: stepCount })}
      </p>
      <h2 id="tour-step-title" className="mt-1 text-base font-semibold text-slate-900 sm:text-lg">
        {t(`guide.tour.${stepId}.title`)}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {t(`guide.tour.${stepId}.body`)}
      </p>

      {waitingForTarget ? (
        <p className="mt-3 text-xs text-slate-400">{t("guide.tour.waiting")}</p>
      ) : null}

      {allowInteraction ? (
        <p className="mt-3 rounded-2xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {t("guide.tour.tryNowHint")}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={stepIndex === 0}
          className="min-h-11 rounded-2xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
        >
          {t("guide.tour.prev")}
        </button>
        <button
          type="button"
          onClick={onNext}
          className="min-h-11 rounded-2xl bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
        >
          {stepIndex >= stepCount - 1 ? t("guide.tour.finish") : t("guide.tour.next")}
        </button>
        <button
          type="button"
          onClick={onEnd}
          className="ms-auto min-h-11 rounded-2xl px-3 py-2 text-sm text-slate-500 transition hover:bg-slate-100"
        >
          {t("guide.tour.later")}
        </button>
      </div>
    </div>
  );
}
