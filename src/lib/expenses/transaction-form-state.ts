import type { Category, TransactionType, Wallet } from "@/lib/types/database";
import type { OfflineTransaction } from "@/lib/offline";
import { getExpenseEditBlockReason } from "@/lib/expenses/edit-guards";
import type { CustodyFundingDraftLine } from "@/lib/custody/funding";
import { listCustodyPartyNames } from "@/lib/custody/custody-from-transaction";
import { listDebtPartyNames } from "@/lib/debts/loan-from-transaction";
import type { Debt } from "@/lib/types/database";

export type ExpenseTransactionFormState = {
  amount: string;
  categoryId: string;
  walletId: string;
  type: TransactionType;
  note: string;
  transactionDate: string;
  receiptFile: File | null;
  custodyFunding: CustodyFundingDraftLine[];
  editingTransactionId: string | null;
};

export function emptyExpenseTransactionForm(
  categories: Category[],
  wallets: Wallet[],
  now = new Date(),
): ExpenseTransactionFormState {
  const defaultWallet = wallets.find((wallet) => wallet.is_default) ?? wallets[0];

  return {
    amount: "",
    categoryId: categories[0]?.id ?? "",
    walletId: defaultWallet?.id ?? "",
    type: "expense",
    note: "",
    transactionDate: now.toISOString().slice(0, 10),
    receiptFile: null,
    custodyFunding: [],
    editingTransactionId: null,
  };
}

export function expenseTransactionToForm(
  transaction: OfflineTransaction,
): ExpenseTransactionFormState | { error: string } {
  const blockReason = getExpenseEditBlockReason(transaction);
  if (blockReason) {
    return { error: blockReason };
  }

  return {
    amount: String(transaction.amount),
    categoryId: transaction.category_id ?? "",
    walletId: transaction.wallet_id ?? "",
    type: transaction.type === "income" ? "income" : "expense",
    note: transaction.note ?? "",
    transactionDate: transaction.transaction_date,
    receiptFile: null,
    custodyFunding: [],
    editingTransactionId: transaction.id,
  };
}

export function nextExpenseTypeSelection(
  nextType: TransactionType,
  categoryId: string,
  categories: Category[],
) {
  if (nextType === "income") {
    return { type: nextType, categoryId };
  }

  return {
    type: nextType,
    categoryId: categoryId || categories[0]?.id || "",
  };
}

export function mergeDebtAndCustodyPartyNames(
  debts: Array<Pick<Debt, "name">>,
  custodies: Array<{ person_name: string }>,
) {
  const debtNames = listDebtPartyNames(debts);
  const custodyNames = listCustodyPartyNames(custodies);
  return [...new Set([...debtNames, ...custodyNames])].sort((a, b) => a.localeCompare(b, "ar"));
}
