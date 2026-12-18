import type { Category, Transaction, Wallet } from "@/lib/types/database";
import type { OfflineTransaction } from "@/lib/offline/types";
import { isDateInMonthRange } from "@/lib/calendar";
import { sortTransactionsNewestFirst } from "@/lib/expenses/sort-transactions";

export type ExpensesPageSnapshot = {
  currency: string;
  monthStartDay?: number;
  categories: Category[];
  wallets: Wallet[];
  transactions: OfflineTransaction[];
  monthTransactions: OfflineTransaction[];
  balanceTransactions: Pick<
    Transaction,
    "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
  >[];
};

export function appendTransactionToSnapshot<T extends ExpensesPageSnapshot>(
  snapshot: T,
  savedTransaction: OfflineTransaction,
  monthStart: string,
  monthEnd: string,
): T {
  const nextTransactions = sortTransactionsNewestFirst([
    savedTransaction,
    ...snapshot.transactions,
  ]);
  const nextBalance = [
    {
      id: savedTransaction.id,
      wallet_id: savedTransaction.wallet_id,
      amount: savedTransaction.amount,
      type: savedTransaction.type,
      transfer_role: savedTransaction.transfer_role,
      transaction_date: savedTransaction.transaction_date,
    },
    ...snapshot.balanceTransactions,
  ];
  const nextMonth = isDateInMonthRange(savedTransaction.transaction_date, {
    start: monthStart,
    end: monthEnd,
  })
    ? sortTransactionsNewestFirst([savedTransaction, ...snapshot.monthTransactions])
    : snapshot.monthTransactions;

  return {
    ...snapshot,
    transactions: nextTransactions,
    monthTransactions: nextMonth,
    balanceTransactions: nextBalance,
  };
}

export function removeTransactionFromSnapshot<T extends ExpensesPageSnapshot>(
  snapshot: T,
  transactionId: string,
): T {
  return {
    ...snapshot,
    transactions: snapshot.transactions.filter((item) => item.id !== transactionId),
    monthTransactions: snapshot.monthTransactions.filter((item) => item.id !== transactionId),
    balanceTransactions: snapshot.balanceTransactions.filter(
      (item) => item.id !== transactionId,
    ),
  };
}

export function updateTransactionInSnapshot<T extends ExpensesPageSnapshot>(
  snapshot: T,
  updatedTransaction: OfflineTransaction,
  monthStart: string,
  monthEnd: string,
): T {
  const nextTransactions = sortTransactionsNewestFirst(
    snapshot.transactions.map((item) =>
      item.id === updatedTransaction.id ? updatedTransaction : item,
    ),
  );
  const nextBalanceTransactions = snapshot.balanceTransactions.map((item) =>
    item.id === updatedTransaction.id
      ? {
          id: updatedTransaction.id,
          wallet_id: updatedTransaction.wallet_id,
          amount: updatedTransaction.amount,
          type: updatedTransaction.type,
          transfer_role: updatedTransaction.transfer_role,
          transaction_date: updatedTransaction.transaction_date,
        }
      : item,
  );
  const nextMonthTransactions = sortTransactionsNewestFirst(
    nextTransactions.filter((item) =>
      isDateInMonthRange(item.transaction_date, { start: monthStart, end: monthEnd }),
    ),
  );

  return {
    ...snapshot,
    transactions: nextTransactions,
    monthTransactions: nextMonthTransactions,
    balanceTransactions: nextBalanceTransactions,
  };
}
