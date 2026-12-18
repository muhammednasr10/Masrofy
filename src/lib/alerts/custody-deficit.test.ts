import { describe, expect, it } from "vitest";
import { buildDashboardAlerts } from "@/lib/alerts/dashboard";
import type { Translator } from "@/i18n/translate";
import type { PlanComparison } from "@/lib/types/database";

const t: Translator = (key, params) =>
  params ? `${key}:${JSON.stringify(params)}` : key;

const emptyPlan: PlanComparison = {
  monthLabel: "مارس 2026",
  monthStart: "2026-03-01",
  monthEnd: "2026-03-31",
  hasPlan: false,
  income: { planned: 0, actual: 0, difference: 0 },
  expenses: { planned: 0, actual: 0, difference: 0 },
  balance: { planned: 0, actual: 0, difference: 0 },
  expenseRows: [],
  incomeRows: [],
  uncategorizedExpenses: 0,
};

describe("custody deficit alerts", () => {
  it("surfaces a red alert when personal available is negative", () => {
    const alerts = buildDashboardAlerts({
      planComparison: emptyPlan,
      investments: [],
      wallets: [],
      reconciliations: [],
      formatAmount: (value) => String(value),
      t,
      custodyDeficits: [
        {
          walletId: "w1",
          walletName: "نقدي",
          walletIcon: "💵",
          actual: 1000,
          custody: 1500,
          personalAvailable: -500,
          deficit: 500,
        },
      ],
    });

    expect(alerts[0]?.id).toBe("custody-deficit");
    expect(alerts[0]?.tone).toBe("red");
    expect(alerts[0]?.href).toBe("/wallets");
  });
});
