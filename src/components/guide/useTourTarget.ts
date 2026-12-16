"use client";

import { useEffect, useState } from "react";
import { findVisibleTourTarget } from "@/lib/guide/tour-target";
import type { GuideTourStepDefinition } from "@/lib/guide/types";

const TARGET_WAIT_MS = 4000;
const TARGET_POLL_MS = 120;

export function useTourTarget(input: {
  active: boolean;
  step: GuideTourStepDefinition | null;
  stepIndex: number;
  onMissing: () => void;
}) {
  const { active, step, stepIndex, onMissing } = input;
  const [targetElement, setTargetElement] = useState<Element | null>(null);
  const [waitingForTarget, setWaitingForTarget] = useState(false);

  useEffect(() => {
    if (!active || !step) {
      setTargetElement(null);
      setWaitingForTarget(false);
      return;
    }

    let cancelled = false;
    let found = false;
    setWaitingForTarget(true);
    setTargetElement(null);

    const startedAt = Date.now();

    const tryFind = () => {
      if (cancelled) {
        return;
      }

      const el = findVisibleTourTarget(step.target);
      if (el) {
        found = true;
        setTargetElement(el);
        setWaitingForTarget(false);
        el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
        return;
      }

      if (Date.now() - startedAt >= TARGET_WAIT_MS) {
        setWaitingForTarget(false);
        if (step.optional || !found) {
          onMissing();
        }
      }
    };

    tryFind();
    const timer = window.setInterval(tryFind, TARGET_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, onMissing, step, stepIndex]);

  return { targetElement, waitingForTarget };
}
