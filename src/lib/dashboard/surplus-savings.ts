import type { MonthSpendLeft } from "@/lib/dashboard/spend-left";
import type { SavingsGoal } from "@/lib/types/database";
import { getSavingsGoalRemaining } from "@/lib/savings/utils";

export type SurplusSavingsNudge = {
  amount: number;
  goalId: string;
  goalName: string;
} | null;

export function buildSurplusSavingsNudge(input: {
  spendLeft: MonthSpendLeft;
  goals: SavingsGoal[];
}): SurplusSavingsNudge {
  if (!input.spendLeft.hasPlan || !(input.spendLeft.remaining > 0)) {
    return null;
  }

  const activeGoals = input.goals.filter((goal) => !goal.is_completed);
  if (activeGoals.length === 0) {
    return null;
  }

  const chosen = [...activeGoals].sort(
    (left, right) => getSavingsGoalRemaining(left) - getSavingsGoalRemaining(right),
  )[0];

  if (!chosen) {
    return null;
  }

  return {
    amount: input.spendLeft.remaining,
    goalId: chosen.id,
    goalName: chosen.name,
  };
}
