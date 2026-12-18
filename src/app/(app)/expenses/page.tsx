"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "@/lib/router/navigation";
import AddTransactionCaptureHost from "@/components/expenses/AddTransactionCaptureHost";
import ExpensesCategoryBreakdown from "@/components/expenses/ExpensesCategoryBreakdown";
import ExpensesTransactionLog from "@/components/expenses/ExpensesTransactionLog";
import MonthDailySummaryPanel from "@/components/expenses/MonthDailySummaryPanel";
import TransactionFormModal from "@/components/expenses/TransactionFormModal";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useAddTransactionEntry } from "@/hooks/useAddTransactionEntry";
import { useExpensesPage } from "@/hooks/useExpensesPage";
import { ADD_EXPENSE_QUERY, readAddExpensePrefill } from "@/lib/expenses/navigation";
import { recallMerchantCategoryId } from "@/lib/expenses/merchant-memory";

type ExpensesTab = "log" | "daily" | "categories";

function ExpensesPageContent() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [expensesTab, setExpensesTab] = useState<ExpensesTab>("log");
  const wasSubmittingRef = useRef(false);
  const openedFromQueryRef = useRef(false);

  const {
    loading,
    categories,
    wallets,
    transactions,
    monthTransactions,
    monthSummary,
    balanceTransactions,
    filters,
    setFilters,
    monthLabel,
    monthStart,
    monthEnd,
    currency,
    amount,
    categoryId,
    walletId,
    type,
    note,
    debtParties,
    transactionDate,
    receiptFile,
    custodyFunding,
    attachmentUrls,
    custodyLabelsByTx,
    submitting,
    error,
    message,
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
    openEditTransaction,
    closeTransactionModal,
    editingTransactionId,
    ingestCategory,
  } = useExpensesPage();

  const entry = useAddTransactionEntry(categories);
  const showTransactionModal = entry.formOpen || Boolean(editingTransactionId);

  useEffect(() => {
    if (openedFromQueryRef.current || loading) {
      return;
    }

    const prefill = readAddExpensePrefill(searchParams);
    if (!prefill && searchParams.get(ADD_EXPENSE_QUERY) !== "1") {
      return;
    }

    openedFromQueryRef.current = true;

    if (prefill?.amount) {
      setAmount(prefill.amount);
    }
    if (prefill?.categoryId) {
      setCategoryId(prefill.categoryId);
    }
    if (prefill?.note) {
      setNote(prefill.note);
      const remembered = recallMerchantCategoryId(prefill.note);
      if (remembered && !prefill.categoryId) {
        setCategoryId(remembered);
      }
    }
    if (prefill?.transactionDate) {
      setTransactionDate(prefill.transactionDate);
    }

    if (prefill?.amount || prefill?.categoryId || prefill?.note) {
      entry.openFormWithSeed(null);
    } else {
      entry.openChooser();
    }

    router.replace("/expenses", { scroll: false });
  }, [
    entry,
    loading,
    router,
    searchParams,
    setAmount,
    setCategoryId,
    setNote,
    setTransactionDate,
  ]);

  useEffect(() => {
    if (!entry.formOpen || editingTransactionId) {
      return;
    }
    if (entry.seed?.receiptFile) {
      setReceiptFile(entry.seed.receiptFile);
    }
  }, [editingTransactionId, entry.formOpen, entry.seed, setReceiptFile]);

  useEffect(() => {
    if (
      wasSubmittingRef.current &&
      !submitting &&
      message &&
      !error &&
      (entry.formOpen || editingTransactionId)
    ) {
      entry.closeForm();
      closeTransactionModal();
    }

    wasSubmittingRef.current = submitting;
  }, [submitting, message, error, entry, editingTransactionId, closeTransactionModal]);

  if (loading) {
    return <PageLoading label={t("expenses.loading")} />;
  }

  return (
    <div className="space-y-6">
      <FeedbackBanner error={error} message={message} />

      <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
        <div data-tour="expenses-tabs" className="flex flex-wrap gap-2">
          {(
            [
              { id: "log" as const, label: t("expenses.transactionLog") },
              { id: "daily" as const, label: t("expenses.dailySummary") },
              { id: "categories" as const, label: t("dashboard.categoryReportTitle") },
            ] satisfies Array<{ id: ExpensesTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setExpensesTab(tab.id)}
              className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                expensesTab === tab.id
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {expensesTab === "log" ? (
            <ExpensesTransactionLog
              transactions={transactions}
              wallets={wallets}
              categories={categories}
              currency={currency}
              filters={filters}
              monthStart={monthStart}
              monthEnd={monthEnd}
              attachmentUrls={attachmentUrls}
              custodyLabelsByTx={custodyLabelsByTx}
              onFiltersChange={setFilters}
              onAddTransaction={() => {
                closeTransactionModal();
                entry.openChooser();
              }}
              onDelete={handleDelete}
              onEdit={(transaction) => {
                entry.closeForm();
                openEditTransaction(transaction);
              }}
            />
          ) : null}

          {expensesTab === "daily" ? (
            <MonthDailySummaryPanel
              transactions={monthTransactions}
              wallets={wallets}
              balanceTransactions={balanceTransactions}
              monthStart={monthStart}
              monthEnd={monthEnd}
              currency={currency}
            />
          ) : null}

          {expensesTab === "categories" ? (
            <ExpensesCategoryBreakdown
              summary={monthSummary}
              monthTransactions={monthTransactions}
              monthLabel={monthLabel}
              currency={currency}
            />
          ) : null}
        </div>
      </section>

      <AddTransactionCaptureHost
        entry={entry}
        categories={categories}
        wallets={wallets}
        onCategoryCreated={ingestCategory}
      />

      <TransactionFormModal
        open={showTransactionModal}
        mode={editingTransactionId ? "edit" : "add"}
        categories={categories}
        wallets={wallets}
        currency={currency}
        amount={amount}
        categoryId={categoryId}
        walletId={walletId}
        type={type}
        note={note}
        debtParties={debtParties}
        initialLines={editingTransactionId ? null : entry.seed?.drafts ?? null}
        voiceTranscript={editingTransactionId ? null : entry.seed?.transcript ?? null}
        transactionDate={transactionDate}
        receiptFile={receiptFile}
        custodyFunding={custodyFunding}
        onCustodyFundingChange={setCustodyFunding}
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
        onClose={() => {
          entry.closeForm();
          closeTransactionModal();
        }}
        onCategoryCreated={ingestCategory}
      />
    </div>
  );
}

export default function ExpensesPage() {
  const t = useTranslations();

  return (
    <Suspense fallback={<p className="text-sm text-slate-500">{t("expenses.loading")}</p>}>
      <ExpensesPageContent />
    </Suspense>
  );
}
