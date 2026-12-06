"use client";

import { useEffect, useRef, useState } from "react";
import AddTransactionCaptureHost from "@/components/expenses/AddTransactionCaptureHost";
import QuickAddExpenseSheet from "@/components/expenses/QuickAddExpenseSheet";
import TransactionFormModal from "@/components/expenses/TransactionFormModal";
import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddTransactionEntry, type AddTransactionSeed } from "@/hooks/useAddTransactionEntry";
import { useExpensesPage } from "@/hooks/useExpensesPage";
import { QUICK_ADD_EVENT } from "@/lib/expenses/quick-add";

function DashboardAddExpenseModal({
  onClose,
  seed,
  page,
}: {
  onClose: () => void;
  seed: AddTransactionSeed | null;
  page: ReturnType<typeof useExpensesPage>;
}) {
  const t = useTranslations();
  const wasSubmittingRef = useRef(false);

  const {
    loading,
    categories,
    wallets,
    currency,
    amount,
    categoryId,
    walletId,
    type,
    note,
    debtParties,
    transactionDate,
    receiptFile,
    submitting,
    error,
    message,
    selectedWalletSnapshot,
    balanceTransactions,
    setAmount,
    setCategoryId,
    setWalletId,
    handleTypeChange,
    setNote,
    setReceiptFile,
    setTransactionDate,
    handleSubmit,
    handleSaveLines,
    ingestCategory,
  } = page;

  useEffect(() => {
    if (wasSubmittingRef.current && !submitting && message && !error) {
      onClose();
    }

    wasSubmittingRef.current = submitting;
  }, [submitting, message, error, onClose]);

  if (loading) {
    return (
      <ModalShell onClose={onClose} dialog maxWidthClassName="max-w-3xl">
        <p className="text-sm text-slate-500">{t("common.loading")}</p>
      </ModalShell>
    );
  }

  return (
    <TransactionFormModal
      open
      categories={categories}
      wallets={wallets}
      currency={currency}
      amount={amount}
      categoryId={categoryId}
      walletId={walletId}
      type={type}
      note={note}
      debtParties={debtParties}
      initialLines={seed?.drafts ?? null}
      voiceTranscript={seed?.transcript ?? null}
      transactionDate={transactionDate}
      receiptFile={receiptFile}
      submitting={submitting}
      selectedWalletSnapshot={selectedWalletSnapshot}
      balanceTransactions={balanceTransactions}
      onAmountChange={setAmount}
      onCategoryChange={setCategoryId}
      onWalletChange={setWalletId}
      onTypeChange={handleTypeChange}
      onNoteChange={setNote}
      onReceiptChange={setReceiptFile}
      onTransactionDateChange={setTransactionDate}
      onSubmit={handleSubmit}
      onSaveLines={handleSaveLines}
      onClose={onClose}
      onCategoryCreated={ingestCategory}
    />
  );
}

function DashboardAddExpenseFlow({
  onFinished,
  initialMethod = "chooser",
}: {
  onFinished: () => void;
  initialMethod?: "chooser" | "manual";
}) {
  const page = useExpensesPage();
  const entry = useAddTransactionEntry(page.categories);
  const [sessionStarted, setSessionStarted] = useState(false);

  const selectMethodRef = useRef(entry.selectMethod);
  const openChooserRef = useRef(entry.openChooser);
  selectMethodRef.current = entry.selectMethod;
  openChooserRef.current = entry.openChooser;

  useEffect(() => {
    if (initialMethod === "manual") {
      selectMethodRef.current("manual");
    } else {
      openChooserRef.current();
    }
    const timer = window.setTimeout(() => setSessionStarted(true), 0);
    return () => window.clearTimeout(timer);
  }, [initialMethod]);

  const sessionActive =
    entry.chooserOpen ||
    entry.voiceOpen ||
    entry.imageOpen ||
    entry.formOpen ||
    Boolean(entry.unresolvedName);

  useEffect(() => {
    if (sessionStarted && !sessionActive) {
      onFinished();
    }
  }, [sessionStarted, sessionActive, onFinished]);

  return (
    <>
      <AddTransactionCaptureHost
        entry={entry}
        categories={page.categories}
        wallets={page.wallets}
        onCategoryCreated={page.ingestCategory}
      />

      {entry.formOpen ? (
        <DashboardAddExpenseModal onClose={entry.closeForm} seed={entry.seed} page={page} />
      ) : null}
    </>
  );
}

export default function DashboardAddExpenseButton() {
  const t = useTranslations();
  const [quickOpen, setQuickOpen] = useState(false);
  const [presetCategoryId, setPresetCategoryId] = useState<string | null>(null);
  const [flowOpen, setFlowOpen] = useState(false);
  const [flowMethod, setFlowMethod] = useState<"chooser" | "manual">("chooser");

  useEffect(() => {
    function handleQuickAdd(event: Event) {
      const categoryId = (event as CustomEvent<{ categoryId?: string }>).detail?.categoryId ?? null;
      setPresetCategoryId(categoryId);
      setFlowOpen(false);
      setQuickOpen(true);
    }

    window.addEventListener(QUICK_ADD_EVENT, handleQuickAdd);
    return () => window.removeEventListener(QUICK_ADD_EVENT, handleQuickAdd);
  }, []);

  function closeQuickAdd() {
    setQuickOpen(false);
    setPresetCategoryId(null);
  }

  return (
    <>
      <button
        type="button"
        data-tour="fab-add-expense"
        onClick={() => {
          closeQuickAdd();
          setFlowMethod("chooser");
          setFlowOpen(true);
        }}
        aria-label={t("expenses.addExpense")}
        title={t("expenses.addExpense")}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xl font-light leading-none text-white transition hover:bg-emerald-700"
      >
        <span aria-hidden>+</span>
      </button>

      {quickOpen ? (
        <QuickAddExpenseSheet
          initialCategoryId={presetCategoryId}
          onClose={closeQuickAdd}
          onOpenFullForm={() => {
            closeQuickAdd();
            setFlowMethod("manual");
            setFlowOpen(true);
          }}
        />
      ) : null}

      {flowOpen ? (
        <DashboardAddExpenseFlow
          key={flowMethod}
          initialMethod={flowMethod}
          onFinished={() => setFlowOpen(false)}
        />
      ) : null}
    </>
  );
}
