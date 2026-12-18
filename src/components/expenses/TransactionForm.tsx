"use client";

import Link from "@/components/router/Link";
import { FormEvent, useMemo, useState } from "react";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import DebtPartySelect from "@/components/debts/DebtPartySelect";
import ExpenseFundingEditor from "@/components/expenses/ExpenseFundingEditor";
import WalletSelect from "@/components/wallets/WalletSelect";
import CategorySearchSelect from "@/components/categories/CategorySearchSelect";
import SelectedWalletPanel from "@/components/expenses/SelectedWalletPanel";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useCategoryForm } from "@/hooks/useCategoryForm";
import { useExpenseCustodyOptions } from "@/hooks/useExpenseCustodyOptions";
import { getCustodyCategoryKind } from "@/lib/custody/custody-categories";
import type { CustodyFundingDraftLine } from "@/lib/custody/funding";
import { withCustodyWalletSnapshot } from "@/lib/custody/wallet-snapshot";
import {
  categoryMatchesTransactionFlow,
  getLoanCategoryKind,
} from "@/lib/debts/loan-categories";
import type { Category, TransactionType, Wallet } from "@/lib/types/database";
import type { getSelectedWalletSnapshot } from "@/lib/expenses/display";

type WalletSnapshot = ReturnType<typeof getSelectedWalletSnapshot>;

type TransactionFormProps = {
  categories: Category[];
  wallets: Wallet[];
  currency: string;
  amount: string;
  categoryId: string;
  walletId: string;
  type: TransactionType;
  note: string;
  debtParties?: string[];
  transactionDate: string;
  receiptFile: File | null;
  submitting: boolean;
  selectedWalletSnapshot: WalletSnapshot;
  formId?: string;
  mode?: "add" | "edit";
  showSubmit?: boolean;
  custodyFunding?: CustodyFundingDraftLine[];
  onCustodyFundingChange?: (next: CustodyFundingDraftLine[]) => void;
  onAmountChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onWalletChange: (value: string) => void;
  onTypeChange: (value: TransactionType) => void;
  onNoteChange: (value: string) => void;
  onReceiptChange: (file: File | null) => void;
  onTransactionDateChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCategoryCreated?: (category: Category) => void;
};

export default function TransactionForm({
  categories,
  wallets,
  currency,
  amount,
  categoryId,
  walletId,
  type,
  note,
  debtParties = [],
  transactionDate,
  receiptFile,
  submitting,
  selectedWalletSnapshot,
  formId = "transaction-form",
  mode = "add",
  showSubmit = true,
  custodyFunding = [],
  onCustodyFundingChange,
  onAmountChange,
  onCategoryChange,
  onWalletChange,
  onTypeChange,
  onNoteChange,
  onReceiptChange,
  onTransactionDateChange,
  onSubmit,
  onCategoryCreated,
}: TransactionFormProps) {
  const t = useTranslations();
  const [typedCategoryName, setTypedCategoryName] = useState("");
  const [custodyFundingOpen, setCustodyFundingOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(mode === "edit");
  const categoryForm = useCategoryForm(categories, onCategoryCreated);
  const custody = useExpenseCustodyOptions(walletId);
  const selectedCategory = categories.find((category) => category.id === categoryId) ?? null;
  const loanKind = getLoanCategoryKind(selectedCategory);
  const custodyKind = getCustodyCategoryKind(selectedCategory);
  const partyKind = loanKind || custodyKind;
  const showFunding =
    type === "expense" && !custodyKind && custody.options.length > 0 && Boolean(onCustodyFundingChange);
  const walletSnapshot = useMemo(
    () => withCustodyWalletSnapshot(selectedWalletSnapshot, walletId, custody.allocations),
    [custody.allocations, selectedWalletSnapshot, walletId],
  );
  const selectableCategories = useMemo(
    () =>
      categories.filter((category) =>
        categoryMatchesTransactionFlow(
          category,
          type === "income" ? "income" : "expense",
        ),
      ),
    [categories, type],
  );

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
      <form id={formId} onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("expenses.formWallet")}</span>
            <WalletSelect
              wallets={wallets}
              value={walletId}
              onChange={onWalletChange}
              required
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>
          <SelectedWalletPanel
            snapshot={walletSnapshot}
            type={type}
            currency={currency}
            custodyFundingAvailable={showFunding}
            custodyFundingOpen={custodyFundingOpen}
            custodyFundingLabel={t("expenses.fundingTitle")}
            onCustodyFundingToggle={() => {
              setCustodyFundingOpen((open) => !open);
              setDetailsOpen(true);
            }}
          />
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("expenses.formAmount")}</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(event) => onAmountChange(event.target.value)}
            className="amount-text w-full rounded-2xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-emerald-500"
          />
        </label>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-700">
              {type === "income" ? t("expenses.formCategoryOptional") : t("expenses.formCategory")}
            </span>
            <button
              type="button"
              onClick={() => categoryForm.openForm(null, typedCategoryName)}
              className="text-sm font-medium text-emerald-700 transition hover:text-emerald-800"
            >
              {t("expenses.addCategory")}
            </button>
          </div>
          <CategorySearchSelect
            categories={selectableCategories}
            value={categoryId}
            onChange={onCategoryChange}
            onQueryChange={setTypedCategoryName}
            onCreateNew={(name) => categoryForm.openForm(null, name)}
            allowEmpty={type === "income"}
            required={type === "expense"}
            listInFlow
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus-within:border-emerald-500"
          />
        </div>

        <div
          data-tour="expense-type"
          className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1"
          role="group"
          aria-label={t("expenses.formType")}
        >
          <button
            type="button"
            onClick={() => onTypeChange("expense")}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              type === "expense"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t("expenses.typeExpense")}
          </button>
          <button
            type="button"
            onClick={() => onTypeChange("income")}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              type === "income"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t("expenses.typeIncome")}
          </button>
        </div>

        {partyKind ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {custodyKind ? t("expenses.formCustodyParty") : t("expenses.formParty")}
            </span>
            <DebtPartySelect
              value={note}
              parties={debtParties}
              onChange={onNoteChange}
              placeholder={
                custodyKind
                  ? t("expenses.formCustodyPartyPlaceholder")
                  : t("expenses.formPartyPlaceholder")
              }
            />
            <span className="block text-xs text-slate-500">
              {custodyKind ? t("expenses.formCustodyPartyHint") : t("expenses.formPartyHint")}
            </span>
          </label>
        ) : null}

        <button
          type="button"
          onClick={() => setDetailsOpen((open) => !open)}
          className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {detailsOpen ? t("expenses.hideDetails") : t("expenses.showDetails")}
        </button>

        {detailsOpen ? (
          <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("expenses.formDate")}</span>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(event) => onTransactionDateChange(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>

            {showFunding && custodyFundingOpen && onCustodyFundingChange ? (
              <ExpenseFundingEditor
                expenseAmount={Number(amount) || 0}
                currency={currency}
                options={custody.options}
                funding={custodyFunding}
                onChange={onCustodyFundingChange}
              />
            ) : null}

            {!partyKind ? (
              <label className="block space-y-2">
                <span className="text-sm font-medium text-slate-700">{t("expenses.formNote")}</span>
                <input
                  type="text"
                  value={note}
                  onChange={(event) => onNoteChange(event.target.value)}
                  placeholder={t("expenses.formNoteOptional")}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
                />
              </label>
            ) : null}

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("expenses.formReceipt")}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                onChange={(event) => onReceiptChange(event.target.files?.[0] ?? null)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none file:me-3 file:rounded-xl file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-700 focus:border-emerald-500"
              />
              {receiptFile ? (
                <span className="block text-xs text-slate-500">{receiptFile.name}</span>
              ) : null}
            </label>
          </div>
        ) : (
          <input type="hidden" value={transactionDate} readOnly />
        )}

        {showSubmit ? (
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-emerald-600 px-4 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting
              ? t("expenses.formSaving")
              : mode === "edit"
                ? t("expenses.formSaveChanges")
                : t("expenses.formSave")}
          </button>
        ) : null}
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
    </>
  );
}
