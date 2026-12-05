"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  inflateRect,
  placeTourTooltip,
  prefersReducedMotion,
  rectFromElement,
  type TourRect,
} from "@/lib/guide/tour-layout";
import type { GuideTourStepDefinition } from "@/lib/guide/types";

type TourOverlayProps = {
  step: GuideTourStepDefinition;
  stepIndex: number;
  stepCount: number;
  targetElement: Element | null;
  waitingForTarget: boolean;
  onNext: () => void;
  onPrev: () => void;
  onEnd: () => void;
};

function BackdropPane({
  style,
  onClick,
}: {
  style: CSSProperties;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      className="absolute bg-slate-900/55"
      style={style}
      onClick={onClick}
    />
  );
}

export default function TourOverlay({
  step,
  stepIndex,
  stepCount,
  targetElement,
  waitingForTarget,
  onNext,
  onPrev,
  onEnd,
}: TourOverlayProps) {
  const t = useTranslations();
  const panelRef = useRef<HTMLDivElement>(null);
  const [highlight, setHighlight] = useState<TourRect | null>(null);
  const [tooltip, setTooltip] = useState({ top: 16, left: 16, maxWidth: 320 });
  const reducedMotion = prefersReducedMotion();

  useLayoutEffect(() => {
    function update() {
      const viewport = { width: window.innerWidth, height: window.innerHeight };

      if (!targetElement) {
        setHighlight(null);
        setTooltip(
          placeTourTooltip(
            { top: 96, left: 24, width: 1, height: 1, bottom: 97, right: 25 },
            viewport,
          ),
        );
        return;
      }

      const box = inflateRect(rectFromElement(targetElement), 8);
      setHighlight(box);
      setTooltip(placeTourTooltip(box, viewport));
    }

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [targetElement, step.id]);

  useEffect(() => {
    panelRef.current?.focus();
  }, [step.id]);

  const allowInteraction = Boolean(step.allowInteraction && targetElement);
  const title = t(`guide.tour.${step.id}.title`);
  const body = t(`guide.tour.${step.id}.body`);

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-labelledby="tour-step-title">
      {highlight ? (
        <>
          <BackdropPane
            onClick={onEnd}
            style={{ top: 0, left: 0, right: 0, height: Math.max(0, highlight.top) }}
          />
          <BackdropPane
            onClick={onEnd}
            style={{
              top: highlight.bottom,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
          <BackdropPane
            onClick={onEnd}
            style={{
              top: highlight.top,
              left: 0,
              width: Math.max(0, highlight.left),
              height: highlight.height,
            }}
          />
          <BackdropPane
            onClick={onEnd}
            style={{
              top: highlight.top,
              left: highlight.right,
              right: 0,
              height: highlight.height,
            }}
          />
          <div
            className={`pointer-events-none absolute rounded-2xl ring-2 ring-emerald-400 ${
              reducedMotion ? "" : "transition-[top,left,width,height] duration-150 ease-out"
            }`}
            style={{
              top: highlight.top,
              left: highlight.left,
              width: highlight.width,
              height: highlight.height,
            }}
            aria-hidden
          />
          {/* Keep hole clickable only when try-now is enabled; otherwise block the target. */}
          {!allowInteraction ? (
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              className="absolute cursor-default bg-transparent"
              style={{
                top: highlight.top,
                left: highlight.left,
                width: highlight.width,
                height: highlight.height,
              }}
              onClick={onEnd}
            />
          ) : null}
        </>
      ) : (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t("guide.tour.end")}
          className="absolute inset-0 bg-slate-900/55"
          onClick={onEnd}
        />
      )}

      <div
        ref={panelRef}
        tabIndex={-1}
        className="absolute z-[71] rounded-3xl border border-emerald-100 bg-white p-4 shadow-xl outline-none sm:p-5"
        style={{
          top: tooltip.top,
          left: tooltip.left,
          width: tooltip.maxWidth,
          maxWidth: "calc(100vw - 1.5rem)",
        }}
      >
        <p className="text-xs font-medium text-emerald-700">
          {t("guide.tour.stepOf", { current: stepIndex + 1, total: stepCount })}
        </p>
        <h2 id="tour-step-title" className="mt-1 text-base font-semibold text-slate-900 sm:text-lg">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>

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
            {t("guide.tour.end")}
          </button>
        </div>
      </div>
    </div>
  );
}
