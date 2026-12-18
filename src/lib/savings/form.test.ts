import { describe, expect, it } from "vitest";
import {
  buildSavingsGoalPayload,
  emptySavingsGoalForm,
  savingsGoalToForm,
} from "@/lib/savings/form";
import type { SavingsGoal } from "@/lib/types/database";

describe("savings/form", () => {
  it("builds an empty form with defaults", () => {
    expect(emptySavingsGoalForm()).toMatchObject({
      name: "",
      targetAmount: "",
      currentAmount: "0",
      icon: "🎯",
      color: "#10b981",
    });
  });

  it("maps a goal into form state", () => {
    const goal = {
      id: "g1",
      name: "Car",
      target_amount: 100000,
      current_amount: 25000,
      target_date: "2027-01-01",
      icon: "🚗",
      color: "#0ea5e9",
      notes: "save",
    } as SavingsGoal;

    expect(savingsGoalToForm(goal)).toEqual({
      name: "Car",
      targetAmount: "100000",
      currentAmount: "25000",
      targetDate: "2027-01-01",
      icon: "🚗",
      color: "#0ea5e9",
      notes: "save",
    });
  });

  it("builds payload and marks completed when current meets target", () => {
    const form = {
      ...emptySavingsGoalForm(),
      name: "  Trip  ",
      targetAmount: "5000",
      currentAmount: "5000",
      targetDate: "2026-12-01",
      notes: "  ",
    };

    expect(buildSavingsGoalPayload(form, "user-1")).toMatchObject({
      user_id: "user-1",
      name: "Trip",
      target_amount: 5000,
      current_amount: 5000,
      target_date: "2026-12-01",
      notes: null,
      is_completed: true,
    });
  });
});
