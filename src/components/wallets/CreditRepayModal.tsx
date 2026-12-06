"use client";

import ModalShell from "@/components/ui/ModalShell";
import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  getCreditFundingWallets,
  getCreditOwedForWallet,
  getCreditWallets,
} from "@/lib/wallets/credit-repay";
import type { Transaction, Wallet } from "@/lib/types/database";
import type { WalletTransferFormState } from "@/lib/wallets/transfer";
import { FormEvent } from "react";

type CreditRepayModalProps = {
  wallets: Wallet[];
  transactions: Transaction[];
  currency: string;
  form: WalletTransferFormState;
  submitting: boolean;
  error?: string | null;
  onChange: (next: WalletTransferFormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  zIndexClassName?: string;
};

export default function CreditRepayModal({
  wallets,
  transactions,
  currency,
  form,
  submitting,
  error,
  onChange,
  onSubmit,
  onClose,
  zIndexClassName = "z-[80]",
}: CreditRepayModalProps) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const fundingWallets = getCreditFundingWallets(wallets);
  const creditWallets = getCreditWallets(wallets);
  const creditWallet = creditWallets.find((wallet) => wallet.id === form.toWalletId);
  const owed = getCreditOwedForWallet(creditWallet, transactions);

  return (
    <ModalShell
      onClose={onClose}
      dialog
      maxWidthClassName="sm:max-w-lg"
      zIndexClassName={zIndexClassName}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("wallets.creditRepayTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("wallets.creditRepayDesc")}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 transition hover:bg-slate-100"
        >
          {t("common.close")}
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("wallets.creditRepayFrom")}
          </span>
          <WalletSelect
            wallets={fundingWallets}
            value={form.fromWalletId}
            onChange={(fromWalletId) => onChange({ ...form, fromWalletId })}
            required
            allowEmpty={!form.fromWalletId}
            emptyLabel={t("wallets.creditRepayPickWallet")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("wallets.creditRepayTo")}
          </span>
          <WalletSelect
            wallets={creditWallets}
            value={form.toWalletId}
            onChange={(toWalletId) => onChange({ ...form, toWalletId })}
            required
            allowEmpty={!form.toWalletId}
            emptyLabel={t("wallets.creditRepayPickCredit")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
          {creditWallet ? (
            <p className="text-xs text-rose-700">
              {t("wallets.creditRepayOwed", {
                amount: formatCurrency(owed, currency),
              })}
            </p>
          ) : null}
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("wallets.creditRepayAmount")}
          </span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={form.amount}
            onChange={(event) => onChange({ ...form, amount: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
          {owed > 0 ? (
            <button
              type="button"
              onClick={() => onChange({ ...form, amount: String(owed) })}
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              {t("wallets.creditRepayFull")}
            </button>
          ) : null}
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("expenses.formDate")}</span>
          <input
            type="date"
            required
            value={form.transactionDate}
            onChange={(event) => onChange({ ...form, transactionDate: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("expenses.formNote")}</span>
          <input
            type="text"
            value={form.note}
            onChange={(event) => onChange({ ...form, note: event.target.value })}
            placeholder={t("common.optional")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting ? t("wallets.creditRepaySubmitting") : t("wallets.creditRepaySubmit")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            {t("common.cancel")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
