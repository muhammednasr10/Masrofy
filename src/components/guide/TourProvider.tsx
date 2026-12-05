"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import TourOverlay from "@/components/guide/TourOverlay";
import { GUIDE_SETUP_HIGHLIGHTS, GUIDE_TOUR_STEPS } from "@/lib/guide/steps";
import { markGuideTourCompleted } from "@/lib/guide/profile";
import type { GuideSetupStepId, GuideTourStepDefinition } from "@/lib/guide/types";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { usePathname, useRouter } from "@/lib/router/navigation";

type TourContextValue = {
  active: boolean;
  stepIndex: number;
  stepCount: number;
  startTour: () => void;
  startSetupHighlight: (stepId: GuideSetupStepId) => void;
  endTour: (options?: { markCompleted?: boolean }) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipMissingTarget: () => void;
};

const TourContext = createContext<TourContextValue | null>(null);

const TARGET_WAIT_MS = 2500;
const TARGET_POLL_MS = 120;

export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [steps, setSteps] = useState<GuideTourStepDefinition[]>(GUIDE_TOUR_STEPS);
  const [targetElement, setTargetElement] = useState<Element | null>(null);
  const [waitingForTarget, setWaitingForTarget] = useState(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const endingRef = useRef(false);
  const modeRef = useRef<"full" | "setup">("full");

  const step = active ? steps[stepIndex] ?? null : null;

  const endTour = useCallback(async (options?: { markCompleted?: boolean }) => {
    if (endingRef.current) {
      return;
    }

    endingRef.current = true;
    const shouldMark =
      options?.markCompleted !== undefined
        ? options.markCompleted
        : modeRef.current === "full";

    setActive(false);
    setTargetElement(null);
    setWaitingForTarget(false);
    setStepIndex(0);
    setSteps(GUIDE_TOUR_STEPS);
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
  }, []);

  const beginTour = useCallback(
    (nextSteps: GuideTourStepDefinition[], mode: "full" | "setup") => {
      if (nextSteps.length === 0) {
        return;
      }

      returnFocusRef.current =
        typeof document !== "undefined" && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      modeRef.current = mode;
      setSteps(nextSteps);
      setStepIndex(0);
      setTargetElement(null);
      setWaitingForTarget(false);
      setActive(true);
      endingRef.current = false;

      const first = nextSteps[0];
      if (first && pathname !== first.route) {
        router.push(first.route);
      }
    },
    [pathname, router],
  );

  const startTour = useCallback(() => {
    beginTour(GUIDE_TOUR_STEPS, "full");
  }, [beginTour]);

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
      setTargetElement(null);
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

  useEffect(() => {
    if (!active || !step) {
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

      const el = document.querySelector(`[data-tour="${step.target}"]`);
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
          goToStep(stepIndex + 1);
        }
      }
    };

    tryFind();
    const timer = window.setInterval(tryFind, TARGET_POLL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, goToStep, step, stepIndex]);

  useEffect(() => {
    if (!active) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        void endTour({ markCompleted: modeRef.current === "full" });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, endTour]);

  const value = useMemo<TourContextValue>(
    () => ({
      active,
      stepIndex,
      stepCount: steps.length,
      startTour,
      startSetupHighlight,
      endTour: (options) => {
        void endTour(options);
      },
      nextStep,
      prevStep,
      skipMissingTarget,
    }),
    [
      active,
      endTour,
      nextStep,
      prevStep,
      skipMissingTarget,
      startSetupHighlight,
      startTour,
      stepIndex,
      steps.length,
    ],
  );

  return (
    <TourContext.Provider value={value}>
      {children}
      {active && step ? (
        <TourOverlay
          step={step}
          stepIndex={stepIndex}
          stepCount={steps.length}
          targetElement={targetElement}
          waitingForTarget={waitingForTarget}
          onNext={nextStep}
          onPrev={prevStep}
          onEnd={() => {
            void endTour({ markCompleted: modeRef.current === "full" });
          }}
        />
      ) : null}
    </TourContext.Provider>
  );
}

export function useTour() {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error("useTour must be used within TourProvider");
  }
  return context;
}
