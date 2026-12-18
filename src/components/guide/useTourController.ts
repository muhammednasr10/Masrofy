"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTourTarget } from "@/components/guide/useTourTarget";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import {
  getGuideGoalTourSteps,
  type GuideGoalTourId,
} from "@/lib/guide/goal-tour-steps";
import { markGuideTourCompleted } from "@/lib/guide/profile";
import { GUIDE_QUICK_TOUR_STEPS, GUIDE_SETUP_HIGHLIGHTS, GUIDE_TOUR_STEPS } from "@/lib/guide/steps";
import type { GuideSetupStepId, GuideTourStepDefinition } from "@/lib/guide/types";
import { writePlanShowAdvanced } from "@/lib/plan/progressive-disclosure";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";
import { usePathname, useRouter } from "@/lib/router/navigation";
import { writeWalletsShowAdvanced } from "@/lib/wallets/advanced-disclosure";

type TourMode = "full" | "setup" | "quick" | "goal";

function accessibleTourSteps(tourSteps: GuideTourStepDefinition[]) {
  return tourSteps.length > 0 ? tourSteps : GUIDE_TOUR_STEPS;
}

export function useTourController() {
  const router = useRouter();
  const pathname = usePathname();
  const { tourSteps, filterTourSteps } = useAddonAccess();
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [steps, setSteps] = useState<GuideTourStepDefinition[]>(GUIDE_TOUR_STEPS);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const endingRef = useRef(false);
  const modeRef = useRef<TourMode>("full");

  const step = active ? steps[stepIndex] ?? null : null;
  const defaultSteps = accessibleTourSteps(tourSteps);

  const endTour = useCallback(
    async (options?: { markCompleted?: boolean }) => {
      if (endingRef.current) {
        return;
      }

      endingRef.current = true;
      // Only an explicit finish of the full tour marks completion — Esc / later do not.
      const shouldMark = options?.markCompleted === true;

      setActive(false);
      setStepIndex(0);
      setSteps(defaultSteps);
      modeRef.current = "full";

      if (shouldMark) {
        try {
          const supabase = createClient();
          const user = await requireAuthenticatedUser(supabase);
          await markGuideTourCompleted(supabase, user.id);
        } catch {
          // Non-fatal — tour UI still closes.
        }
      }

      const restore = returnFocusRef.current;
      returnFocusRef.current = null;
      window.setTimeout(() => {
        restore?.focus?.();
        endingRef.current = false;
      }, 0);
    },
    [defaultSteps],
  );

  const beginTour = useCallback(
    (nextSteps: GuideTourStepDefinition[], mode: TourMode) => {
      const filtered = filterTourSteps(nextSteps);
      if (filtered.length === 0) {
        return;
      }

      returnFocusRef.current =
        typeof document !== "undefined" && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      modeRef.current = mode;
      setSteps(filtered);
      setStepIndex(0);
      setActive(true);
      endingRef.current = false;

      const first = filtered[0];
      if (first && pathname !== first.route) {
        router.push(first.route);
      }
    },
    [filterTourSteps, pathname, router],
  );

  const startTour = useCallback(() => {
    beginTour(defaultSteps, "full");
  }, [beginTour, defaultSteps]);

  const startQuickTour = useCallback(() => {
    beginTour(GUIDE_QUICK_TOUR_STEPS, "quick");
  }, [beginTour]);

  const startGoalTour = useCallback(
    (goalId: GuideGoalTourId) => {
      if (goalId === "custody") {
        writeWalletsShowAdvanced(true);
      }
      if (goalId === "plan") {
        writePlanShowAdvanced(true);
      }
      beginTour(getGuideGoalTourSteps(goalId), "goal");
    },
    [beginTour],
  );

  const startSetupHighlight = useCallback(
    (stepId: GuideSetupStepId) => {
      beginTour(GUIDE_SETUP_HIGHLIGHTS[stepId] ?? [], "setup");
    },
    [beginTour],
  );

  const goToStep = useCallback(
    (nextIndex: number) => {
      const next = steps[nextIndex];
      if (!next) {
        void endTour({ markCompleted: modeRef.current === "full" });
        return;
      }

      setStepIndex(nextIndex);
      if (pathname !== next.route) {
        router.push(next.route);
      }
    },
    [endTour, pathname, router, steps],
  );

  const nextStep = useCallback(() => {
    goToStep(stepIndex + 1);
  }, [goToStep, stepIndex]);

  const prevStep = useCallback(() => {
    if (stepIndex <= 0) {
      return;
    }
    goToStep(stepIndex - 1);
  }, [goToStep, stepIndex]);

  const skipMissingTarget = useCallback(() => {
    nextStep();
  }, [nextStep]);

  const { targetElement, waitingForTarget } = useTourTarget({
    active,
    step,
    stepIndex,
    onMissing: nextStep,
  });

  useEffect(() => {
    if (!active) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        void endTour({ markCompleted: false });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, endTour]);

  const closeTour = useCallback(() => {
    void endTour({ markCompleted: false });
  }, [endTour]);

  return useMemo(
    () => ({
      active,
      step,
      stepIndex,
      stepCount: steps.length,
      targetElement,
      waitingForTarget,
      startTour,
      startQuickTour,
      startGoalTour,
      startSetupHighlight,
      endTour: (options?: { markCompleted?: boolean }) => {
        void endTour(options);
      },
      closeTour,
      nextStep,
      prevStep,
      skipMissingTarget,
    }),
    [
      active,
      closeTour,
      endTour,
      nextStep,
      prevStep,
      skipMissingTarget,
      startGoalTour,
      startQuickTour,
      startSetupHighlight,
      startTour,
      step,
      stepIndex,
      steps.length,
      targetElement,
      waitingForTarget,
    ],
  );
}
