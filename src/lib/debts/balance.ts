export const DEBT_DIRECTIONS = ["i_owe", "owed_to_me"] as const;

export type DebtDirection = (typeof DEBT_DIRECTIONS)[number];

export function isDebtDirection(value: string): value is DebtDirection {
  return value === "i_owe" || value === "owed_to_me";
}

export function debtRemaining(principal: number, paid: number) {
  const remaining = Number(principal) - Number(paid);

  if (!(remaining > 0)) {
    return 0;
  }

  return Math.round(remaining * 100) / 100;
}

export function paidByDebt(payments: Array<{ debt_id: string; amount: number }>) {
  const totals = new Map<string, number>();

  for (const payment of payments) {
    totals.set(payment.debt_id, (totals.get(payment.debt_id) ?? 0) + Number(payment.amount));
  }

  return totals;
}

/** Payments on or before asOf count as paid. Later dates stay scheduled. */
export function splitDebtPayments(
  payments: Array<{ debt_id: string; amount: number; paid_on: string }>,
  asOf: string,
) {
  const settled = new Map<string, number>();
  const scheduled = new Map<string, number>();

  for (const payment of payments) {
    const bucket = payment.paid_on.slice(0, 10) > asOf ? scheduled : settled;
    bucket.set(payment.debt_id, (bucket.get(payment.debt_id) ?? 0) + Number(payment.amount));
  }

  return { settled, scheduled };
}

export function summarizeDebts(
  rows: Array<{ direction: DebtDirection; principal: number; paid: number }>,
) {
  return rows.reduce(
    (summary, row) => {
      const remaining = debtRemaining(row.principal, row.paid);

      if (row.direction === "i_owe") {
        summary.iOwe += remaining;
      } else {
        summary.owedToMe += remaining;
      }

      return summary;
    },
    { iOwe: 0, owedToMe: 0 },
  );
}

export function summarizeDebtHub(
  debts: Array<{ id: string; direction: DebtDirection; principal: number }>,
  payments: Array<{ debt_id: string; amount: number; paid_on: string }>,
  asOf: string,
) {
  const { settled, scheduled } = splitDebtPayments(payments, asOf);
  const { iOwe, owedToMe } = summarizeDebts(
    debts.map((debt) => ({
      direction: debt.direction,
      principal: Number(debt.principal),
      paid: settled.get(debt.id) ?? 0,
    })),
  );

  let scheduledTotal = 0;
  let unscheduledTotal = 0;

  for (const debt of debts) {
    const settledAmount = settled.get(debt.id) ?? 0;
    const scheduledAmount = scheduled.get(debt.id) ?? 0;
    scheduledTotal += scheduledAmount;
    unscheduledTotal += debtRemaining(Number(debt.principal), settledAmount + scheduledAmount);
  }

  return {
    iOwe,
    owedToMe,
    total: Math.round((iOwe + owedToMe) * 100) / 100,
    scheduled: Math.round(scheduledTotal * 100) / 100,
    unscheduled: Math.round(unscheduledTotal * 100) / 100,
    count: debts.length,
  };
}
