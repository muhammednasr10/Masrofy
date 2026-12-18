"use client";

import ModalShell from "@/components/ui/ModalShell";
import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyFormState, CustodyModalKind, CustodyRow } from "@/hooks/useWalletCustody";
import type { Transaction, Wallet } from "@/lib/types/database";
import { FormEvent } from "react";

type CustodyModalsProps = {
  kind: CustodyModalKind;
  form: CustodyFormState;
  wallets: Wallet[];
  openRows: CustodyRow[];
  recentExpenses?: Array<
    Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">
  >;
  submitting: boolean;
  error?: string | null;
  onChange: (form: CustodyFormState) => void;
  onSubmit: () => void;
  onClose: () => void;
};

export default function CustodyModals({
  kind,
  form,
  wallets,
  openRows,
  recentExpenses = [],
  submitting,
  error,
  onChange,
  onSubmit,
  onClose,
}: CustodyModalsProps) {
  const t = useTranslations();

  if (!kind) {
    return null;
  }

  const selectedCustody = openRows.find((row) => row.id === form.custodyId) ?? null;
  const title =
    kind === "receive"
      ? t("custody.receiveTitle")
      : kind === "allocate"
        ? t("custody.allocateTitle")
        : kind === "return"
          ? t("custody.returnTitle")
          : kind === "attach"
            ? t("custody.attachExpenseTitle")
            : kind === "adjust"
              ? t("custody.adjustTitle")
              : t("custody.transferTitle");
  const description =
    kind === "receive"
      ? t("custody.receiveDesc")
      : kind === "allocate"
        ? t("custody.allocateDesc")
        : kind === "return"
          ? t("custody.returnDesc")
          : kind === "attach"
            ? t("custody.attachExpenseDesc")
            : kind === "adjust"
              ? t("custody.adjustDesc")
              : t("custody.transferDesc");
  const expensesOnWallet = recentExpenses.filter((row) => row.wallet_id === form.walletId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  const custodyWalletOptions =
    selectedCustody?.allocations.map((allocation) => allocation.wallet_id) ?? [];

  return (
    <ModalShell onClose={onClose} maxWidthClassName="sm:max-w-lg">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 transition hover:bg-slate-100"
        >
          {t("common.close")}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        {kind === "receive" || kind === "allocate" ? (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("custody.personName")}</span>
              <input
                type="text"
                required
                value={form.personName}
                onChange={(event) => onChange({ ...form, personName: event.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("custody.purpose")}</span>
              <input
                type="text"
                value={form.purpose}
                onChange={(event) => onChange({ ...form, purpose: event.target.value })}
                placeholder={t("custody.purposePlaceholder")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("custody.wallet")}</span>
              <WalletSelect
                wallets={wallets}
                value={form.walletId}
                onChange={(walletId) => onChange({ ...form, walletId })}
                required
                allowEmpty={!form.walletId}
                emptyLabel={t("custody.pickWallet")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>
          </>
        ) : null}

        {kind === "return" || kind === "transfer" || kind === "attach" || kind === "adjust" ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("custody.pickCustody")}</span>
            <select
              required
              value={form.custodyId}
              onChange={(event) => {
                const next = openRows.find((row) => row.id === event.target.value);
                onChange({
                  ...form,
                  custodyId: event.target.value,
                  walletId:
                    kind === "attach" || kind === "adjust"
                      ? form.walletId
                      : (next?.allocations[0]?.wallet_id ?? form.walletId),
                  fromWalletId: next?.allocations[0]?.wallet_id ?? form.fromWalletId,
                });
              }}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            >
              <option value="">{t("custody.pickCustody")}</option>
              {openRows.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.person_name}
                  {row.purpose ? ` — ${row.purpose}` : ""} ({row.remaining})
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {kind === "attach" || kind === "adjust" ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("custody.wallet")}</span>
            <WalletSelect
              wallets={wallets}
              value={form.walletId}
              onChange={(walletId) => onChange({ ...form, walletId, expenseTransactionId: "" })}
              required
              allowEmpty={!form.walletId}
              emptyLabel={t("custody.pickWallet")}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>
        ) : null}

        {kind === "attach" ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("custody.attachPickExpense")}</span>
            {expensesOnWallet.length === 0 ? (
              <p className="text-sm text-slate-500">{t("custody.attachNoExpenses")}</p>
            ) : (
              <select
                required
                value={form.expenseTransactionId}
                onChange={(event) => {
                  const expense = expensesOnWallet.find((row) => row.id === event.target.value);
                  onChange({
                    ...form,
                    expenseTransactionId: event.target.value,
                    amount: expense ? String(expense.amount) : form.amount,
                    movementDate: expense?.transaction_date ?? form.movementDate,
                  });
                }}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              >
                <option value="">{t("custody.attachPickExpense")}</option>
                {expensesOnWallet.map((expense) => (
                  <option key={expense.id} value={expense.id}>
                    {expense.transaction_date} · {expense.amount}
                    {expense.note ? ` — ${expense.note}` : ""}
                  </option>
                ))}
              </select>
            )}
          </label>
        ) : null}

        {kind === "return" ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("custody.wallet")}</span>
            <WalletSelect
              wallets={wallets.filter(
                (wallet) => custodyWalletOptions.length === 0 || custodyWalletOptions.includes(wallet.id),
              )}
              value={form.walletId}
              onChange={(walletId) => onChange({ ...form, walletId })}
              required
              allowEmpty={!form.walletId}
              emptyLabel={t("custody.pickWallet")}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>
        ) : null}

        {kind === "transfer" ? (
          <>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("custody.fromWallet")}</span>
              <WalletSelect
                wallets={wallets.filter(
                  (wallet) =>
                    custodyWalletOptions.length === 0 || custodyWalletOptions.includes(wallet.id),
                )}
                value={form.fromWalletId}
                onChange={(fromWalletId) => onChange({ ...form, fromWalletId })}
                required
                allowEmpty={!form.fromWalletId}
                emptyLabel={t("custody.pickWallet")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("custody.toWallet")}</span>
              <WalletSelect
                wallets={wallets}
                value={form.toWalletId}
                onChange={(toWalletId) => onChange({ ...form, toWalletId })}
                required
                allowEmpty={!form.toWalletId}
                emptyLabel={t("custody.pickWallet")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              />
            </label>
          </>
        ) : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("custody.amount")}</span>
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
          <span className="text-sm font-medium text-slate-700">{t("custody.date")}</span>
          <input
            type="date"
            required
            value={form.movementDate}
            onChange={(event) => onChange({ ...form, movementDate: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("custody.note")}</span>
          <input
            type="text"
            value={form.note}
            onChange={(event) => onChange({ ...form, note: event.target.value })}
            placeholder={t("common.optional")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {kind === "receive"
            ? t("custody.receiveHint")
            : kind === "allocate"
              ? t("custody.allocateHint")
              : kind === "return"
                ? t("custody.returnHint")
                : kind === "attach"
                  ? t("custody.attachExpenseDesc")
                  : kind === "adjust"
                    ? t("custody.adjustDesc")
                    : t("custody.transferHint")}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting ? t("custody.saving") : t("custody.submit")}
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
