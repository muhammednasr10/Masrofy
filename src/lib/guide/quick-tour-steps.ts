import { GUIDE_TOUR_STEPS } from "@/lib/guide/tour-steps";
import type { GuideTourStepDefinition } from "@/lib/guide/types";

/** Short tour for returning users (~1 minute). */
const QUICK_TOUR_STEP_IDS = [
  "dashboard-hub",
  "fab-add-expense",
  "wallets-add",
  "expenses-add",
  "nav-plan",
  "nav-more",
  "guide-restart",
] as const;

export const GUIDE_QUICK_TOUR_STEPS: GuideTourStepDefinition[] = QUICK_TOUR_STEP_IDS.map(
  (id) => GUIDE_TOUR_STEPS.find((step) => step.id === id),
).filter((step): step is GuideTourStepDefinition => Boolean(step));
