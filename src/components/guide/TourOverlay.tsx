"use client";

import { useLayoutEffect, useState } from "react";
import TourHighlight from "@/components/guide/TourHighlight";
import TourTooltipPanel from "@/components/guide/TourTooltipPanel";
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
  const [highlight, setHighlight] = useState<TourRect | null>(null);
  const [tooltip, setTooltip] = useState({ top: 16, left: 16, maxWidth: 320 });
  const reducedMotion = prefersReducedMotion();
  const allowInteraction = Boolean(step.allowInteraction && targetElement);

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

  return (
    <div className="fixed inset-0 z-[110]" role="dialog" aria-modal="true" aria-labelledby="tour-step-title">
      {highlight ? (
        <TourHighlight
          highlight={highlight}
          allowInteraction={allowInteraction}
          reducedMotion={reducedMotion}
          onEnd={onEnd}
        />
      ) : (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t("guide.tour.end")}
          className="absolute inset-0 bg-slate-900/55"
          onClick={onEnd}
        />
      )}

      <TourTooltipPanel
        stepId={step.id}
        stepIndex={stepIndex}
        stepCount={stepCount}
        waitingForTarget={waitingForTarget}
        allowInteraction={allowInteraction}
        top={tooltip.top}
        left={tooltip.left}
        maxWidth={tooltip.maxWidth}
        onNext={onNext}
        onPrev={onPrev}
        onEnd={onEnd}
      />
    </div>
  );
}
