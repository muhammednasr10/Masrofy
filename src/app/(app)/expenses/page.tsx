"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "@/lib/router/navigation";
import ExpensesCategoryBreakdown from "@/components/expenses/ExpensesCategoryBreakdown";
import ExpensesTransactionLog from "@/components/expenses/ExpensesTransactionLog";
import MonthDailySummaryPanel from "@/components/expenses/MonthDailySummaryPanel";
import TransactionFormModal from "@/components/expenses/TransactionFormModal";
import VoiceExpenseCaptureModal from "@/components/expenses/VoiceExpenseCaptureModal";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useExpensesPage } from "@/hooks/useExpensesPage";
import { useVoiceExpenseCapture } from "@/hooks/useVoiceExpenseCapture";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";
import { ADD_EXPENSE_QUERY } from "@/lib/expenses/navigation";

type ExpensesTab = "log" | "daily" | "categories";

function ExpensesPageContent() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [expensesTab, setExpensesTab] = useState<ExpensesTab>("log");
  const [voiceDraftLines, setVoiceDraftLines] = useState<TransactionDraftLine[] | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const wasSubmittingRef = useRef(false);
  const openedFromQueryRef = useRef(false);

  const {
    loading,
    categories,
    wallets,
    transactions,
    monthTransactions,
    monthSummary,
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
    attachmentUrls,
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
    setTransactionDate,
    handleSubmit,
    handleSaveLines,
    handleDelete,
    openEditTransaction,
    closeTransactionModal,
    editingTransactionId,
    ingestCategory,
  } = useExpensesPage();

  const voice = useVoiceExpenseCapture(categories);

  useEffect(() => {
    if (openedFromQueryRef.current || loading) {
      return;
    }

    if (searchParams.get(ADD_EXPENSE_QUERY) === "1") {
      openedFromQueryRef.current = true;
      setShowTransactionModal(true);
      router.replace("/expenses", { scroll: false });
    }
  }, [loading, router, searchParams]);

  useEffect(() => {
    if (wasSubmittingRef.current && !submitting && message && !error && showTransactionModal) {
      setShowTransactionModal(false);
      setVoiceDraftLines(null);
      setVoiceTranscript(null);
      closeTransactionModal();
    }

    wasSubmittingRef.current = submitting;
  }, [submitting, message, error, showTransactionModal, closeTransactionModal]);

  function openAddModal(seed?: { drafts: TransactionDraftLine[]; transcript: string }) {
    closeTransactionModal();
    setVoiceDraftLines(seed?.drafts ?? null);
    setVoiceTranscript(seed?.transcript ?? null);
    setShowTransactionModal(true);
  }

  if (loading) {
    return <p className="text-sm text-slate-500">{t("expenses.loading")}</p>;
  }

  return (
    <div className="space-y-6">
      <FeedbackBanner error={error} message={message} />

      <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap gap-2">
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
              onFiltersChange={setFilters}
              onAddTransaction={() => openAddModal()}
              onVoiceCapture={() => voice.openCapture()}
              onDelete={handleDelete}
              onEdit={(transaction) => {
                setVoiceDraftLines(null);
                setVoiceTranscript(null);
                openEditTransaction(transaction);
                setShowTransactionModal(true);
              }}
            />
          ) : null}

          {expensesTab === "daily" ? (
            <MonthDailySummaryPanel
              transactions={monthTransactions}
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
        initialLines={voiceDraftLines}
        voiceTranscript={voiceTranscript}
        transactionDate={transactionDate}
        receiptFile={receiptFile}
        submitting={submitting}
        selectedWalletSnapshot={selectedWalletSnapshot}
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
          setShowTransactionModal(false);
          setVoiceDraftLines(null);
          setVoiceTranscript(null);
          closeTransactionModal();
        }}
        onCategoryCreated={ingestCategory}
      />

      <VoiceExpenseCaptureModal
        open={voice.open}
        phase={voice.phase}
        error={voice.error}
        transcript={voice.transcript}
        elapsedSeconds={voice.elapsedSeconds}
        maxSeconds={voice.maxSeconds}
        drafts={voice.drafts}
        onClose={voice.close}
        onStart={() => void voice.startRecording()}
        onStop={() => void voice.stopAndParse()}
        onUseDrafts={(drafts) => {
          const transcript = voice.transcript;
          voice.close();
          openAddModal({ drafts, transcript });
        }}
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
