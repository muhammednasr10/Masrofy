"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import TourOverlay from "@/components/guide/TourOverlay";
import { useTourController } from "@/components/guide/useTourController";
import type { GuideGoalTourId } from "@/lib/guide/goal-tour-steps";
import type { GuideSetupStepId } from "@/lib/guide/types";

type TourContextValue = {
  active: boolean;
  stepIndex: number;
  stepCount: number;
  startTour: () => void;
  startQuickTour: () => void;
  startGoalTour: (goalId: GuideGoalTourId) => void;
  startSetupHighlight: (stepId: GuideSetupStepId) => void;
  endTour: (options?: { markCompleted?: boolean }) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipMissingTarget: () => void;
};

const TourContext = createContext<TourContextValue | null>(null);

export function TourProvider({ children }: { children: ReactNode }) {
  const tour = useTourController();

  const value = useMemo<TourContextValue>(
    () => ({
      active: tour.active,
      stepIndex: tour.stepIndex,
      stepCount: tour.stepCount,
      startTour: tour.startTour,
      startQuickTour: tour.startQuickTour,
      startGoalTour: tour.startGoalTour,
      startSetupHighlight: tour.startSetupHighlight,
      endTour: tour.endTour,
      nextStep: tour.nextStep,
      prevStep: tour.prevStep,
      skipMissingTarget: tour.skipMissingTarget,
    }),
    [
      tour.active,
      tour.endTour,
      tour.nextStep,
      tour.prevStep,
      tour.skipMissingTarget,
      tour.startGoalTour,
      tour.startQuickTour,
      tour.startSetupHighlight,
      tour.startTour,
      tour.stepCount,
      tour.stepIndex,
    ],
  );

  return (
    <TourContext.Provider value={value}>
      {children}
      {tour.active && tour.step ? (
        <TourOverlay
          step={tour.step}
          stepIndex={tour.stepIndex}
          stepCount={tour.stepCount}
          targetElement={tour.targetElement}
          waitingForTarget={tour.waitingForTarget}
          onNext={tour.nextStep}
          onPrev={tour.prevStep}
          onEnd={tour.closeTour}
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
