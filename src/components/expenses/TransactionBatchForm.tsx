"use client";

import Link from "@/components/router/Link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import ExpenseFundingEditor from "@/components/expenses/ExpenseFundingEditor";
import SelectedWalletPanel from "@/components/expenses/SelectedWalletPanel";
import TransactionDraftLineRow from "@/components/expenses/TransactionDraftLineRow";
import CreditRepayModal from "@/components/wallets/CreditRepayModal";
import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useCategoryForm } from "@/hooks/useCategoryForm";
import { useExpenseCustodyOptions } from "@/hooks/useExpenseCustodyOptions";
import { getWalletCustodyTotal } from "@/lib/custody/balance";
import { isCustodyLinkedCategory } from "@/lib/custody/custody-categories";
import { validateCustodyFunding } from "@/lib/custody/funding";
import {
  createTransactionDraftLine,
  parseTransactionDrafts,
  summarizeDraftTotals,
  type ReadyTransactionDraft,
  type TransactionDraftLine,
} from "@/lib/expenses/batch-draft";
import { createSaveGuard, endSave, tryBeginSave } from "@/lib/expenses/save-guard";
import type { getSelectedWalletSnapshot } from "@/lib/expenses/display";
import { createClient } from "@/lib/supabase/client";
import type { Category, Transaction, Wallet } from "@/lib/types/database";
import {
  canRepayCredit,
  getCreditWallets,
  prefillCreditRepayForm,
  validateCreditRepayForm,
} from "@/lib/wallets/credit-repay";
import { isCreditWallet } from "@/lib/wallets/balance";
import {
  executeWalletTransfer,
  getWalletTransferErrorMessage,
} from "@/lib/wallets/transfer-service";
import type { WalletTransferFormState } from "@/lib/wallets/transfer";
import { useFormat } from "@/hooks/useFormat";

type WalletSnapshot = ReturnType<typeof getSelectedWalletSnapshot>;

type TransactionBatchFormProps = {
  categories: Category[];
  wallets: Wallet[];
  currency: string;
  walletId: string;
  transactionDate: string;
  receiptFile: File | null;
  submitting: boolean;
  selectedWalletSnapshot: WalletSnapshot;
  balanceTransactions?: Pick<
    Transaction,
    "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
  >[];
  debtParties?: string[];
  initialLines?: TransactionDraftLine[] | null;
  voiceTranscript?: string | null;
  onWalletChange: (value: string) => void;
  onTransactionDateChange: (value: string) => void;
  onReceiptChange: (file: File | null) => void;
  onCategoryCreated?: (category: Category) => void;
  onSave: (lines: ReadyTransactionDraft[]) => void;
};

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500";

export default function TransactionBatchForm({
  categories,
  wallets,
  currency,
  walletId,
  transactionDate,
  receiptFile,
  submitting,
  selectedWalletSnapshot,
  balanceTransactions = [],
  debtParties = [],
  initialLines = null,
  voiceTranscript = null,
  onWalletChange,
  onTransactionDateChange,
  onReceiptChange,
  onCategoryCreated,
  onSave,
}: TransactionBatchFormProps) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const custody = useExpenseCustodyOptions(walletId);
  const walletSnapshot = useMemo(() => {
    if (!selectedWalletSnapshot) {
      return null;
    }
    const custodyTotal = getWalletCustodyTotal(walletId, custody.allocations);
    return {
      ...selectedWalletSnapshot,
      custodyTotal,
      personalAvailable: selectedWalletSnapshot.balance - custodyTotal,
    };
  }, [custody.allocations, selectedWalletSnapshot, walletId]);
  const [lines, setLines] = useState<TransactionDraftLine[]>(() =>
    initialLines && initialLines.length > 0 ? initialLines : [createTransactionDraftLine()],
  );
  const [focusLineId, setFocusLineId] = useState<string | null>(null);
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [invalidLineId, setInvalidLineId] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<
    "amount" | "category" | "note" | "funding" | null
  >(null);
  const [custodyFundingOpen, setCustodyFundingOpen] = useState(false);
  const [creditRepayOpen, setCreditRepayOpen] = useState(false);
  const [creditRepayForm, setCreditRepayForm] = useState<WalletTransferFormState>(() =>
    prefillCreditRepayForm(wallets, walletId),
  );
  const [creditRepaying, setCreditRepaying] = useState(false);
  const [creditRepayError, setCreditRepayError] = useState<string | null>(null);
  const amountRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const seededKeyRef = useRef<string | null>(null);
  const saveGuardRef = useRef(createSaveGuard());
  const categoryForm = useCategoryForm(categories, (category) => {
    onCategoryCreated?.(category);
    setLines((current) =>
      current.map((line) =>
        line.id === activeLineId ? { ...line, categoryId: category.id, categoryName: null } : line,
      ),
    );
  });

  useEffect(() => {
    if (!initialLines || initialLines.length === 0) {
      return;
    }

    const key = initialLines.map((line) => line.id).join("|");
    if (seededKeyRef.current === key) {
      return;
    }

    seededKeyRef.current = key;
    const seeded = initialLines.filter((line) => !line.excluded);
    setLines(seeded);
    setCustodyFundingOpen(
      seeded.some((line) => (line.custodyFunding?.length ?? 0) > 0),
    );
    setFormError(null);
    setInvalidLineId(null);
    setInvalidField(null);
  }, [initialLines]);

  useEffect(() => {
    if (!submitting) {
      endSave(saveGuardRef.current);
    }
  }, [submitting]);

  const walletIdRef = useRef(walletId);
  useEffect(() => {
    if (walletIdRef.current === walletId) {
      return;
    }

    walletIdRef.current = walletId;
    setCustodyFundingOpen(false);
    setCreditRepayOpen(false);
    setFormMessage(null);
    setLines((current) =>
      current.map((line) =>
        line.custodyFunding?.length ? { ...line, custodyFunding: [] } : line,
      ),
    );
  }, [walletId]);

  const draftSummary = summarizeDraftTotals(lines);
  const readyCount = draftSummary.readyCount;
  const hasCustodyFunding = custody.options.length > 0;
  const selectedWallet = useMemo(
    () => wallets.find((wallet) => wallet.id === walletId) ?? null,
    [walletId, wallets],
  );
  const creditRepayAvailable =
    canRepayCredit(wallets) && Boolean(selectedWallet && !isCreditWallet(selectedWallet));
  const creditRepayTransactions = balanceTransactions as Transaction[];

  function updateLine(lineId: string, patch: Partial<TransactionDraftLine>) {
    if (invalidLineId === lineId) {
      setInvalidLineId(null);
      setInvalidField(null);
      setFormError(null);
    }

    setLines((current) =>
      current.map((line) => (line.id === lineId ? { ...line, ...patch } : line)),
    );
  }

  function highlightInvalidLine(
    lineId: string | null | undefined,
    field: "amount" | "category" | "note" | "funding" | null | undefined,
  ) {
    if (!lineId) {
      setInvalidLineId(null);
      setInvalidField(null);
      return;
    }

    setInvalidLineId(lineId);
    setInvalidField(field ?? "amount");
    window.requestAnimationFrame(() => {
      rowRefs.current[lineId]?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (field == null || field === "amount") {
        amountRefs.current[lineId]?.focus();
      }
    });
  }

  function addLine(afterId?: string) {
    const source = lines.find((line) => line.id === afterId);
    const next = createTransactionDraftLine(source?.type ?? "expense");
    setFocusLineId(next.id);
    setLines((current) => {
      if (!afterId) {
        return [...current, next];
      }

      const index = current.findIndex((line) => line.id === afterId);
      if (index === -1) {
        return [...current, next];
      }

      return [...current.slice(0, index + 1), next, ...current.slice(index + 1)];
    });
  }

  function removeLine(lineId: string) {
    setLines((current) =>
      current.length === 1 ? current : current.filter((line) => line.id !== lineId),
    );
  }

  function focusAmount(lineId: string) {
    window.requestAnimationFrame(() => amountRefs.current[lineId]?.focus());
  }

  function openCreditRepay() {
    setFormError(null);
    setFormMessage(null);
    setCreditRepayError(null);
    setCreditRepayForm(prefillCreditRepayForm(wallets, walletId, getCreditWallets(wallets)[0]?.id));
    setCreditRepayOpen(true);
  }

  async function handleCreditRepaySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreditRepaying(true);
    setCreditRepayError(null);

    try {
      const validationError = validateCreditRepayForm(creditRepayForm, wallets);
      if (validationError) {
        throw new Error(validationError);
      }

      const supabase = createClient();
      await executeWalletTransfer(supabase, creditRepayForm);
      setCreditRepayOpen(false);
      setFormMessage(t("wallets.creditRepayDone"));
    } catch (repayError) {
      setCreditRepayError(getWalletTransferErrorMessage(repayError));
    } finally {
      setCreditRepaying(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !tryBeginSave(saveGuardRef.current)) {
      return;
    }

    const parsed = parseTransactionDrafts(lines, categories);

    if (parsed.error) {
      endSave(saveGuardRef.current);
      setFormError(parsed.error);
      highlightInvalidLine(parsed.errorLineId, parsed.errorField);
      return;
    }

    for (const line of parsed.lines) {
      if (!line.custodyFunding?.length) {
        continue;
      }

      const lineWalletId = line.walletId || walletId;
      const fundingError = validateCustodyFunding({
        expenseAmount: line.amount,
        funding: line.custodyFunding,
        walletId: lineWalletId,
        allocations: custody.allocations,
        options: custody.options,
      });

      if (fundingError) {
        endSave(saveGuardRef.current);
        setFormError(fundingError);
        const sourceLine = lines.find(
          (row) =>
            (row.walletId || walletId) === lineWalletId &&
            Number(row.amount) === line.amount &&
            (row.custodyFunding?.length ?? 0) > 0,
        );
        highlightInvalidLine(sourceLine?.id ?? null, "funding");
        return;
      }
    }

    setFormError(null);
    setInvalidLineId(null);
    setInvalidField(null);
    onSave(parsed.lines);
  }

  if (wallets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-sm text-slate-600">
        <p>{t("expenses.needWallet")}</p>
        <Link href="/wallets" className="mt-3 inline-block font-medium text-emerald-700">
          {t("expenses.manageWallets")}
        </Link>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="compact-fields space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t("expenses.formWallet")}</span>
            <WalletSelect
              wallets={wallets}
              value={walletId}
              onChange={onWalletChange}
              required
              className={fieldClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t("expenses.formDate")}</span>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(event) => onTransactionDateChange(event.target.value)}
              className={fieldClass}
            />
          </label>
        </div>
        <SelectedWalletPanel
          snapshot={walletSnapshot}
          type="expense"
          currency={currency}
          custodyFundingAvailable={hasCustodyFunding}
          custodyFundingOpen={custodyFundingOpen}
          custodyFundingLabel={t("expenses.fundingTitle")}
          onCustodyFundingToggle={() => setCustodyFundingOpen((open) => !open)}
          creditRepayAvailable={creditRepayAvailable}
          creditRepayLabel={t("wallets.creditRepayTitle")}
          onCreditRepay={openCreditRepay}
        />

        {formMessage ? (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {formMessage}
          </p>
        ) : null}

        {voiceTranscript ? (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            <p className="text-xs font-medium text-emerald-700">{t("expenses.voiceTranscript")}</p>
            <p className="mt-1">{voiceTranscript}</p>
          </div>
        ) : null}

        {readyCount > 0 || draftSummary.incompleteCount > 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {t("expenses.draftSummary", {
              count: String(readyCount + draftSummary.incompleteCount),
              expenses: formatCurrency(draftSummary.expenseTotal, currency),
              income: formatCurrency(draftSummary.incomeTotal, currency),
            })}
          </p>
        ) : null}

        <div className="space-y-2">
          {lines.map((line, index) => (
            <div key={line.id} className="space-y-2">
              <TransactionDraftLineRow
                line={line}
                index={index}
                categories={categories}
                fieldClass={fieldClass}
                showRemove={lines.length > 1}
                autoFocus={focusLineId === line.id}
                amountRef={(node) => {
                  amountRefs.current[line.id] = node;
                }}
                rowRef={(node) => {
                  rowRefs.current[line.id] = node;
                }}
                invalid={invalidLineId === line.id}
                invalidField={invalidLineId === line.id ? invalidField : null}
                expenseLabel={t("expenses.typeExpense")}
                incomeLabel={t("expenses.typeIncome")}
                categoryPlaceholder={t("expenses.formCategory")}
                amountLabel={t("expenses.formAmount")}
                noteLabel={t("expenses.formNote")}
                notePlaceholder={t("expenses.formNoteOptional")}
                partyLabel={
                  isCustodyLinkedCategory(
                    categories.find((category) => category.id === line.categoryId) ?? null,
                  )
                    ? t("expenses.formCustodyParty")
                    : t("expenses.formParty")
                }
                partyPlaceholder={
                  isCustodyLinkedCategory(
                    categories.find((category) => category.id === line.categoryId) ?? null,
                  )
                    ? t("expenses.formCustodyPartyPlaceholder")
                    : t("expenses.formPartyPlaceholder")
                }
                debtParties={debtParties}
                removeLabel={t("expenses.removeLine")}
                amountNeedsReviewLabel={t("expenses.amountNeedsReview")}
                onChange={(patch) => updateLine(line.id, patch)}
                onPicked={() => {
                  setFocusLineId(null);
                  focusAmount(line.id);
                }}
                onCreateCategory={(name) => {
                  setActiveLineId(line.id);
                  categoryForm.openForm(null, name);
                }}
                onAddAfter={() => addLine(line.id)}
                onRemove={() => removeLine(line.id)}
              />
              {custodyFundingOpen &&
              hasCustodyFunding &&
              line.type === "expense" &&
              !isCustodyLinkedCategory(
                categories.find((category) => category.id === line.categoryId) ?? null,
              ) ? (
                <ExpenseFundingEditor
                  expenseAmount={Number(line.amount) || 0}
                  currency={currency}
                  options={custody.options}
                  funding={line.custodyFunding ?? []}
                  onChange={(custodyFunding) => updateLine(line.id, { custodyFunding })}
                />
              ) : null}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => addLine(lines[lines.length - 1]?.id)}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 transition hover:bg-emerald-100"
          >
            + {t("expenses.addLine")}
          </button>
          <p className="min-w-0 truncate text-xs text-slate-400">{t("expenses.batchEnterHint")}</p>
        </div>

        {readyCount <= 1 ? (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-slate-700">{t("expenses.formReceipt")}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
              onChange={(event) => onReceiptChange(event.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none file:me-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-emerald-700"
            />
            {receiptFile ? <span className="block text-xs text-slate-500">{receiptFile.name}</span> : null}
          </label>
        ) : null}

        {formError ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-2xl bg-emerald-600 px-4 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {submitting
            ? t("expenses.formSaving")
            : readyCount > 1
              ? t("expenses.formSaveMany", { count: readyCount })
              : t("expenses.formSave")}
        </button>
      </form>

      {categoryForm.form ? (
        <CategoryFormModal
          form={categoryForm.form}
          categories={categories}
          submitting={categoryForm.submitting}
          error={categoryForm.error}
          onChange={categoryForm.setForm}
          onSubmit={categoryForm.handleSubmit}
          onClose={categoryForm.closeForm}
          zIndexClassName="z-[100]"
          compact
        />
      ) : null}

      {creditRepayOpen ? (
        <CreditRepayModal
          wallets={wallets}
          transactions={creditRepayTransactions}
          currency={currency}
          form={creditRepayForm}
          submitting={creditRepaying}
          error={creditRepayError}
          onChange={setCreditRepayForm}
          onSubmit={(event) => void handleCreditRepaySubmit(event)}
          onClose={() => setCreditRepayOpen(false)}
          zIndexClassName="z-[100]"
        />
      ) : null}
    </>
  );
}
