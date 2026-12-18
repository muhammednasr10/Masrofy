import { debtRemaining, splitDebtPayments, type DebtDirection } from "@/lib/debts/balance";
import type { Debt, DebtPayment } from "@/lib/types/database";

export type DebtFormState = {
  name: string;
  direction: DebtDirection;
  principal: string;
  categoryId: string;
  walletId: string;
  openedOn: string;
  notes: string;
};

export type DebtRow = Debt & {
  paid: number;
  scheduled: number;
  remaining: number;
  room: number;
};

export function todayKey(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function emptyDebtForm(now = new Date()): DebtFormState {
  return {
    name: "",
    direction: "i_owe",
    principal: "",
    categoryId: "",
    walletId: "",
    openedOn: todayKey(now),
    notes: "",
  };
}

export function debtToForm(debt: Debt): DebtFormState {
  return {
    name: debt.name,
    direction: debt.direction,
    principal: String(debt.principal),
    categoryId: debt.category_id ?? "",
    walletId: debt.wallet_id ?? "",
    openedOn: debt.opened_on,
    notes: debt.notes ?? "",
  };
}

export function buildDebtRows(
  debts: Debt[],
  payments: DebtPayment[],
  asOfDate = todayKey(),
): DebtRow[] {
  const { settled, scheduled } = splitDebtPayments(payments, asOfDate);

  return debts.map((debt) => {
    const paidAmount = settled.get(debt.id) ?? 0;
    const scheduledAmount = scheduled.get(debt.id) ?? 0;
    const principal = Number(debt.principal);

    return {
      ...debt,
      paid: paidAmount,
      scheduled: scheduledAmount,
      remaining: debtRemaining(principal, paidAmount),
      room: debtRemaining(principal, paidAmount + scheduledAmount),
    };
  });
}
