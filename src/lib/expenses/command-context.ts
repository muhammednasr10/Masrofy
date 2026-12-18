import type { Dispatch, SetStateAction } from "react";
import type { CustodyFundingDraftLine, CustodyFundingReadyLine } from "@/lib/custody/funding";
import { parseCustodyFundingDraft } from "@/lib/custody/funding";
import type {
  BalanceTransaction,
  ExpenseSnapshot,
  ExpenseTransactionCommandContext,
} from "@/lib/expenses/commands/context";
import type { OfflineTransaction } from "@/lib/offline";
import type { Category, TransactionType } from "@/lib/types/database";

type BuildExpenseCommandContextInput = {
  data: ExpenseSnapshot;
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  note: string;
  transactionDate: string;
  receiptFile: File | null;
  editingTransactionId: string | null;
  custodyFunding: CustodyFundingDraftLine[];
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

export function parseExpenseCustodyFunding(
  custodyFunding: CustodyFundingDraftLine[],
): { lines: CustodyFundingReadyLine[]; error: string | null } {
  const parsed = parseCustodyFundingDraft(custodyFunding);
  return { lines: parsed.error ? [] : parsed.lines, error: parsed.error };
}

export function buildExpenseCommandContext(
  input: BuildExpenseCommandContextInput,
): ExpenseTransactionCommandContext {
  const funding = parseExpenseCustodyFunding(input.custodyFunding);

  return {
    data: input.data,
    walletId: input.walletId,
    categoryId: input.categoryId,
    amount: input.amount,
    type: input.type,
    note: input.note,
    transactionDate: input.transactionDate,
    receiptFile: input.receiptFile,
    editingTransactionId: input.editingTransactionId,
    custodyFunding: funding.lines,
    categories: input.categories,
    setSubmitting: input.setSubmitting,
    clearFeedback: input.clearFeedback,
    setError: input.setError,
    setMessage: input.setMessage,
    setTransactions: input.setTransactions,
    setMonthTransactions: input.setMonthTransactions,
    setBalanceTransactions: input.setBalanceTransactions,
    setAttachmentUrls: input.setAttachmentUrls,
    persistSnapshot: input.persistSnapshot,
    resetTransactionForm: input.resetTransactionForm,
    ingestTransaction: input.ingestTransaction,
    router: input.router,
  };
}
