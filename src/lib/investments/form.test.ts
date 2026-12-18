import { describe, expect, it } from "vitest";
import {
  buildInvestmentPayload,
  emptyInvestmentForm,
  investmentToForm,
  patchInvestmentForm,
} from "@/lib/investments/form";
import type { Investment } from "@/lib/types/database";

describe("investments/form", () => {
  it("builds an empty form with stock defaults", () => {
    expect(emptyInvestmentForm()).toMatchObject({
      name: "",
      investmentType: "stock",
      costBasis: "0",
      currentValue: "0",
      isFixedReturn: false,
      goldKarat: 21,
    });
  });

  it("maps an investment into form state", () => {
    const investment = {
      id: "i1",
      name: "ETF",
      investment_type: "stock",
      icon: "📈",
      color: "#22c55e",
      cost_basis: 1000,
      current_value: 1200,
      quantity: 10,
      unit_label: "share",
      notes: null,
      is_fixed_return: false,
      fixed_return_percent: null,
      collection_period: null,
      collection_date: null,
    } as Investment;

    expect(investmentToForm(investment)).toMatchObject({
      name: "ETF",
      investmentType: "stock",
      costBasis: "1000",
      currentValue: "1200",
      quantity: "10",
      unitLabel: "share",
    });
  });

  it("builds payload and syncs fixed-return current value on patch", () => {
    const form = {
      ...emptyInvestmentForm(),
      name: "CD",
      costBasis: "10000",
      isFixedReturn: true,
      fixedReturnPercent: "10",
      collectionPeriod: "annual" as const,
    };

    const patched = patchInvestmentForm(form, { fixedReturnPercent: "12" });
    expect(Number(patched.currentValue)).toBeGreaterThan(10000);

    expect(buildInvestmentPayload(form)).toMatchObject({
      name: "CD",
      cost_basis: 10000,
      is_fixed_return: true,
      fixed_return_percent: 10,
      collection_period: "annual",
    });
  });
});
