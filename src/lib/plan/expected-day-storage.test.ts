import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readPlanDueAnswers, writePlanDueAnswer } from "@/lib/plan/expected-day";

describe("plan due answer storage", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
        removeItem: (key: string) => {
          store.delete(key);
        },
        clear: () => store.clear(),
      },
    });
  });

  afterEach(() => {
    store.clear();
  });

  it("scopes answers per user and migrates legacy storage", () => {
    localStorage.setItem(
      "masrofy-plan-due-answers",
      JSON.stringify({ "2026-03:cat": "yes" }),
    );

    expect(readPlanDueAnswers("user-a")).toEqual({ "2026-03:cat": "yes" });
    expect(localStorage.getItem("masrofy-plan-due-answers")).toBeNull();
    expect(localStorage.getItem("masrofy-plan-due-answers:user-a")).toContain("2026-03:cat");

    writePlanDueAnswer("2026-03:other", "no", "user-b");
    expect(readPlanDueAnswers("user-a")).toEqual({ "2026-03:cat": "yes" });
    expect(readPlanDueAnswers("user-b")).toEqual({ "2026-03:other": "no" });
  });
});
