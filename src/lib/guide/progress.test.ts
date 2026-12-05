import { describe, expect, it } from "vitest";
import { evaluateGuideSetupProgress } from "@/lib/guide/progress";

describe("evaluateGuideSetupProgress", () => {
  it("marks steps from real counts and reports ack only", () => {
    const empty = evaluateGuideSetupProgress({
      walletCount: 0,
      categoryCount: 0,
      transactionCount: 0,
      planCount: 0,
      reportsAcknowledged: false,
    });

    expect(empty.completedCount).toBe(0);
    expect(empty.totalCount).toBe(5);
    expect(empty.steps.every((step) => step.status === "todo")).toBe(true);

    const partial = evaluateGuideSetupProgress({
      walletCount: 1,
      categoryCount: 4,
      transactionCount: 0,
      planCount: 1,
      reportsAcknowledged: true,
    });

    expect(partial.completedCount).toBe(4);
    expect(partial.steps.find((step) => step.id === "wallet")?.status).toBe("done");
    expect(partial.steps.find((step) => step.id === "categories")?.status).toBe("done");
    expect(partial.steps.find((step) => step.id === "transaction")?.status).toBe("todo");
    expect(partial.steps.find((step) => step.id === "plan")?.status).toBe("done");
    expect(partial.steps.find((step) => step.id === "reports")?.status).toBe("done");
  });

  it("treats existing categories as complete without requiring a new one", () => {
    const progress = evaluateGuideSetupProgress({
      walletCount: 0,
      categoryCount: 1,
      transactionCount: 0,
      planCount: 0,
      reportsAcknowledged: false,
    });

    expect(progress.steps.find((step) => step.id === "categories")?.status).toBe("done");
  });
});
