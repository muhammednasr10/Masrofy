import { GUIDE_SETUP_STEPS } from "@/lib/guide/setup-steps";
import type { GuideSetupProgress, GuideSetupStepStatus } from "@/lib/guide/types";

export type GuideProgressSource = {
  walletCount: number;
  categoryCount: number;
  transactionCount: number;
  planCount: number;
  reportsAcknowledged: boolean;
};

export function evaluateGuideSetupProgress(source: GuideProgressSource): GuideSetupProgress {
  const steps = GUIDE_SETUP_STEPS.map((step) => {
    let status: GuideSetupStepStatus = "todo";

    switch (step.id) {
      case "wallet":
        status = source.walletCount > 0 ? "done" : "todo";
        break;
      case "categories":
        // Ready/default categories already on the account count as done — no forced new category.
        status = source.categoryCount > 0 ? "done" : "todo";
        break;
      case "transaction":
        status = source.transactionCount > 0 ? "done" : "todo";
        break;
      case "plan":
        status = source.planCount > 0 ? "done" : "todo";
        break;
      case "reports":
        status = source.reportsAcknowledged ? "done" : "todo";
        break;
      default:
        status = "todo";
    }

    return {
      ...step,
      status,
    };
  });

  const completedCount = steps.filter((step) => step.status === "done").length;

  return {
    steps,
    completedCount,
    totalCount: steps.length,
  };
}
