import { GUIDE_EXTRA_TOUR_STEPS } from "@/lib/guide/extra-tour-steps";
import { GUIDE_TOUR_STEPS } from "@/lib/guide/tour-steps";
import type { GuideTourStepDefinition } from "@/lib/guide/types";

export type GuideGoalTourId = "firstWeek" | "custody" | "plan";

const FIRST_WEEK_IDS = [
  "dashboard-hub",
  "fab-add-expense",
  "wallets-add",
  "expenses-add",
  "nav-plan",
  "guide-restart",
] as const;

const CUSTODY_IDS = [
  "nav-wallets",
  "wallets-advanced",
  "wallets-custody",
  "wallets-transfer",
  "wallets-cash-hard-block",
] as const;

const PLAN_IDS = ["nav-plan", "plan-income", "plan-expenses", "plan-advanced"] as const;

const ALL_STEPS = [...GUIDE_TOUR_STEPS, ...GUIDE_EXTRA_TOUR_STEPS];

function pickSteps(ids: readonly string[]): GuideTourStepDefinition[] {
  const seen = new Set<string>();
  const steps: GuideTourStepDefinition[] = [];
  for (const id of ids) {
    if (seen.has(id)) {
      continue;
    }
    const step = ALL_STEPS.find((item) => item.id === id);
    if (step) {
      seen.add(id);
      steps.push(step);
    }
  }
  return steps;
}

export const GUIDE_GOAL_TOURS: Record<
  GuideGoalTourId,
  { stepIds: readonly string[]; steps: GuideTourStepDefinition[] }
> = {
  firstWeek: { stepIds: FIRST_WEEK_IDS, steps: pickSteps(FIRST_WEEK_IDS) },
  custody: { stepIds: CUSTODY_IDS, steps: pickSteps(CUSTODY_IDS) },
  plan: { stepIds: PLAN_IDS, steps: pickSteps(PLAN_IDS) },
};

export function getGuideGoalTourSteps(goalId: GuideGoalTourId) {
  return GUIDE_GOAL_TOURS[goalId].steps;
}
