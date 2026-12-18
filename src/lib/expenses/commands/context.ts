import type { Dispatch, SetStateAction } from "react";
import type { ReadyTransactionDraft } from "@/lib/expenses/batch-draft";
import type { CustodyFundingReadyLine } from "@/lib/custody/funding";
import type { OfflineTransaction } from "@/lib/offline";
import type { Category, Transaction, TransactionType, Wallet } from "@/lib/types/database";

export type BalanceTransaction = Pick<
  Transaction,
  "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
>;

export type ExpenseSnapshot = {
  currency: string;
  categories: Category[];
  wallets: Wallet[];
  transactions: OfflineTransaction[];
  monthTransactions: OfflineTransaction[];
  balanceTransactions: BalanceTransaction[];
  monthStart: string;
  monthEnd: string;
};

export type ExpenseTransactionCommandContext = {
  data: ExpenseSnapshot;
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  note: string;
  transactionDate: string;
  receiptFile: File | null;
  editingTransactionId: string | null;
  /** Optional custody funding for single-form create/edit. */
  custodyFunding?: CustodyFundingReadyLine[];
  categories: Category[];
  setSubmitting: Dispatch<SetStateAction<boolean>>;
  clearFeedback: () => void;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  setTransactions: Dispatch<SetStateAction<OfflineTransaction[]>>;
  setMonthTransactions: Dispatch<SetStateAction<OfflineTransaction[]>>;
  setBalanceTransactions: Dispatch<SetStateAction<BalanceTransaction[]>>;
  setAttachmentUrls: Dispatch<SetStateAction<Record<string, string>>>;
  persistSnapshot: (snapshot: {
    transactions: OfflineTransaction[];
    monthTransactions: OfflineTransaction[];
    balanceTransactions: BalanceTransaction[];
  }) => Promise<void>;
  resetTransactionForm: () => void;
  ingestTransaction: (savedTransaction: OfflineTransaction) => void;
  router: { refresh: () => void };
};

export type ExpenseLineDraft = ReadyTransactionDraft;

export function applyExpenseSnapshot(
  context: ExpenseTransactionCommandContext,
  nextSnapshot: {
    transactions: OfflineTransaction[];
    monthTransactions: OfflineTransaction[];
    balanceTransactions: BalanceTransaction[];
  },
) {
  context.setTransactions(nextSnapshot.transactions);
  context.setMonthTransactions(nextSnapshot.monthTransactions);
  context.setBalanceTransactions(nextSnapshot.balanceTransactions);
  void context.persistSnapshot(nextSnapshot);
}
