"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  deleteExpenseTransactions,
  importExpenseTransactions,
  saveExpenseLines,
  submitExpenseTransaction,
  type ExpenseTransactionCommandContext,
} from "@/hooks/expense-transaction-commands";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useRouter } from "@/lib/router/navigation";
import { appendTransactionToSnapshot, getSelectedWalletSnapshot } from "@/lib/expenses";
import type { ReadyTransactionDraft } from "@/lib/expenses/batch-draft";
import type { ParsedImportRow } from "@/lib/expenses/import-csv";
import { translateMaybeCustodyMessage } from "@/lib/custody/message-keys";
import { translateMaybeDebtMessage } from "@/lib/debts/message-keys";
import { translateExpenseFeedback } from "@/lib/expenses/message-keys";
import {
  parseCustodyFundingDraft,
  type CustodyFundingDraftLine,
} from "@/lib/custody/funding";
import {
  emptyExpenseTransactionForm,
  expenseTransactionToForm,
  mergeDebtAndCustodyPartyNames,
  nextExpenseTypeSelection,
} from "@/lib/expenses/transaction-form-state";
import { createClient } from "@/lib/supabase/client";
import type { Category, Transaction, TransactionType, Wallet } from "@/lib/types/database";
import type { OfflineTransaction } from "@/lib/offline";

type ExpensesSnapshot = {
  currency: string;
  categories: Category[];
  wallets: Wallet[];
  transactions: OfflineTransaction[];
  monthTransactions: OfflineTransaction[];
  balanceTransactions: Pick<
    Transaction,
    "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
  >[];
};

type UseExpenseTransactionsOptions = {
  data: ExpensesSnapshot & {
    monthStart: string;
    monthEnd: string;
  };
  setTransactions: Dispatch<SetStateAction<OfflineTransaction[]>>;
  setMonthTransactions: Dispatch<SetStateAction<OfflineTransaction[]>>;
  setBalanceTransactions: Dispatch<
    SetStateAction<
      Pick<Transaction, "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date">[]
    >
  >;
  setAttachmentUrls: Dispatch<SetStateAction<Record<string, string>>>;
  persistSnapshot: (snapshot: {
    transactions: OfflineTransaction[];
    monthTransactions: OfflineTransaction[];
    balanceTransactions: Pick<
      Transaction,
      "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
    >[];
  }) => Promise<void>;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  clearFeedback: () => void;
  ingestCategory: (category: Category) => void;
  categories: Category[];
};

export function useExpenseTransactions({
  data,
  setTransactions,
  setMonthTransactions,
  setBalanceTransactions,
  setAttachmentUrls,
  persistSnapshot,
  setError,
  setMessage,
  clearFeedback,
  ingestCategory,
  categories,
}: UseExpenseTransactionsOptions) {
  const t = useTranslations();
  const router = useRouter();
  const reportError = useCallback(
    (message: string | null) => {
      if (!message) {
        setError(null);
        return;
      }
      setError(
        message.startsWith("custody.")
          ? translateMaybeCustodyMessage(message, t)
          : message.startsWith("debts.")
            ? translateMaybeDebtMessage(message, t)
            : translateExpenseFeedback(message, t),
      );
    },
    [setError, t],
  );
  const reportMessage = useCallback(
    (message: string | null) => {
      setMessage(message ? translateExpenseFeedback(message, t) : null);
    },
    [setMessage, t],
  );
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [walletId, setWalletId] = useState("");
  const [type, setType] = useState<TransactionType>("expense");
  const [note, setNote] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [custodyFunding, setCustodyFunding] = useState<CustodyFundingDraftLine[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [debtParties, setDebtParties] = useState<string[]>([]);

  const refreshDebtParties = useCallback(async () => {
    const supabase = createClient();
    const [{ data: debtRows }, { data: custodyRows }] = await Promise.all([
      supabase.from("debts").select("name"),
      supabase.from("custodies").select("person_name"),
    ]);

    setDebtParties(
      mergeDebtAndCustodyPartyNames(
        (debtRows ?? []) as Array<{ name: string }>,
        (custodyRows ?? []) as Array<{ person_name: string }>,
      ),
    );
  }, []);

  useEffect(() => {
    void refreshDebtParties();
  }, [refreshDebtParties]);

  const selectedWalletSnapshot = useMemo(
    () =>
      walletId
        ? getSelectedWalletSnapshot(data.wallets, walletId, data.balanceTransactions)
        : null,
    [data.balanceTransactions, data.wallets, walletId],
  );

  const ingestTransaction = useCallback(
    (savedTransaction: OfflineTransaction) => {
      const nextSnapshot = appendTransactionToSnapshot(
        data,
        savedTransaction,
        data.monthStart,
        data.monthEnd,
      );

      setTransactions(nextSnapshot.transactions);
      setMonthTransactions(nextSnapshot.monthTransactions);
      setBalanceTransactions(nextSnapshot.balanceTransactions);
      void persistSnapshot(nextSnapshot);
    },
    [
      data,
      persistSnapshot,
      setBalanceTransactions,
      setMonthTransactions,
      setTransactions,
    ],
  );

  function handleTypeChange(nextType: TransactionType) {
    const next = nextExpenseTypeSelection(nextType, categoryId, categories);
    setType(next.type);
    setCategoryId(next.categoryId);
  }

  function resetTransactionForm() {
    const empty = emptyExpenseTransactionForm(categories, data.wallets);
    setAmount(empty.amount);
    setCategoryId(empty.categoryId);
    setWalletId(empty.walletId);
    setType(empty.type);
    setNote(empty.note);
    setTransactionDate(empty.transactionDate);
    setReceiptFile(empty.receiptFile);
    setCustodyFunding(empty.custodyFunding);
    setEditingTransactionId(empty.editingTransactionId);
  }

  function openEditTransaction(transaction: OfflineTransaction) {
    const next = expenseTransactionToForm(transaction);
    if ("error" in next) {
      reportError(next.error);
      return;
    }

    clearFeedback();
    setEditingTransactionId(next.editingTransactionId);
    setAmount(next.amount);
    setCategoryId(next.categoryId);
    setWalletId(next.walletId);
    setType(next.type);
    setNote(next.note);
    setTransactionDate(next.transactionDate);
    setReceiptFile(next.receiptFile);
    setCustodyFunding(next.custodyFunding);
  }

  function closeTransactionModal() {
    resetTransactionForm();
  }

  function commandContext(): ExpenseTransactionCommandContext {
    const parsedFunding = parseCustodyFundingDraft(custodyFunding);
    return {
      data,
      walletId,
      categoryId,
      amount,
      type,
      note,
      transactionDate,
      receiptFile,
      editingTransactionId,
      custodyFunding: parsedFunding.error ? [] : parsedFunding.lines,
      categories,
      setSubmitting,
      clearFeedback,
      setError: reportError,
      setMessage: reportMessage,
      setTransactions,
      setMonthTransactions,
      setBalanceTransactions,
      setAttachmentUrls,
      persistSnapshot,
      resetTransactionForm,
      ingestTransaction,
      router,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const parsedFunding = parseCustodyFundingDraft(custodyFunding);
    if (parsedFunding.error) {
      reportError(parsedFunding.error);
      return;
    }
    await submitExpenseTransaction(event, commandContext());
    await refreshDebtParties();
  }

  async function handleSaveLines(lines: ReadyTransactionDraft[]) {
    await saveExpenseLines(lines, commandContext());
    await refreshDebtParties();
  }

  function handleImportTransactions(rows: ParsedImportRow[], importWalletId: string) {
    return importExpenseTransactions(rows, importWalletId, commandContext());
  }

  function handleDelete(ids: string | string[]) {
    const list = Array.isArray(ids) ? ids : [ids];
    return deleteExpenseTransactions(list, commandContext());
  }

  const ingestCategoryWithSelection = useCallback(
    (category: Category) => {
      ingestCategory(category);
      setCategoryId(category.id);
    },
    [ingestCategory],
  );

  return {
    amount,
    categoryId,
    walletId,
    type,
    note,
    debtParties,
    transactionDate,
    receiptFile,
    custodyFunding,
    submitting,
    editingTransactionId,
    selectedWalletSnapshot,
    setAmount,
    setCategoryId,
    setWalletId,
    handleTypeChange,
    setNote,
    setReceiptFile,
    setCustodyFunding,
    setTransactionDate,
    handleSubmit,
    handleSaveLines,
    handleDelete,
    handleImportTransactions,
    openEditTransaction,
    closeTransactionModal,
    ingestTransaction,
    ingestCategory: ingestCategoryWithSelection,
  };
}
