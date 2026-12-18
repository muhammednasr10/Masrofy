"use client";

import { FormEvent } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import ModalShell from "@/components/ui/ModalShell";
import WalletSelect from "@/components/wallets/WalletSelect";
import CategorySearchSelect from "@/components/categories/CategorySearchSelect";
import { recurringFrequencyOptions } from "@/lib/constants/recurring-options";
import type { Category, TransactionType, Wallet } from "@/lib/types/database";
import type { RecurringFormState } from "@/lib/recurring";

type RecurringTransactionFormModalProps = {
  mode?: "add" | "edit";
  form: RecurringFormState;
  wallets: Wallet[];
  categories: Category[];
  submitting: boolean;
  onChange: (form: RecurringFormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
};

export default function RecurringTransactionFormModal({
  mode = "add",
  form,
  wallets,
  categories,
  submitting,
  onChange,
  onSubmit,
  onClose,
}: RecurringTransactionFormModalProps) {
  const t = useTranslations();
  const isEdit = mode === "edit";

  return (
    <ModalShell onClose={onClose} maxWidthClassName="sm:max-w-lg" zIndexClassName="z-[60]">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            {isEdit ? t("expenses.recurringEditTitle") : t("expenses.recurringAddTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isEdit ? t("expenses.recurringEditDesc") : t("expenses.recurringAddDesc")}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 transition hover:bg-slate-100"
        >
          {t("recurring.close")}
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("recurring.name")}</span>
          <input
            type="text"
            required
            value={form.title}
            onChange={(event) => onChange({ ...form, title: event.target.value })}
            placeholder={t("recurring.namePlaceholder")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("recurring.type")}</span>
          <select
            value={form.type}
            onChange={(event) =>
              onChange({ ...form, type: event.target.value as TransactionType })
            }
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          >
            <option value="expense">{t("recurring.expense")}</option>
            <option value="income">{t("recurring.income")}</option>
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("recurring.amount")}</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={form.amount}
            onChange={(event) => onChange({ ...form, amount: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("recurring.wallet")}</span>
          <WalletSelect
            wallets={wallets}
            value={form.walletId}
            onChange={(walletId) => onChange({ ...form, walletId })}
            required
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {form.type === "income" ? t("recurring.categoryOptional") : t("recurring.category")}
          </span>
          <CategorySearchSelect
            categories={categories}
            value={form.categoryId}
            onChange={(categoryId) => onChange({ ...form, categoryId })}
            allowEmpty={form.type === "income"}
            required={form.type === "expense"}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus-within:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("recurring.frequency")}</span>
          <select
            value={form.frequency}
            onChange={(event) =>
              onChange({
                ...form,
                frequency: event.target.value as RecurringFormState["frequency"],
              })
            }
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          >
            {recurringFrequencyOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {isEdit ? t("expenses.recurringNextDue") : t("expenses.recurringStartDate")}
            </span>
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(event) => onChange({ ...form, startDate: event.target.value })}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("recurring.endDateOptional")}</span>
            <input
              type="date"
              value={form.endDate}
              onChange={(event) => onChange({ ...form, endDate: event.target.value })}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("recurring.note")}</span>
          <input
            type="text"
            value={form.note}
            onChange={(event) => onChange({ ...form, note: event.target.value })}
            placeholder={t("recurring.noteOptional")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting
              ? t("expenses.formSaving")
              : isEdit
                ? t("expenses.formSaveChanges")
                : t("expenses.formSave")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            {t("recurring.cancel")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
