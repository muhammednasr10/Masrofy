"use client";

import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyFormState } from "@/lib/custody/form-state";
import type { Transaction, Wallet } from "@/lib/types/database";

export default function CustodyAttachFields({
  form,
  wallets,
  expensesOnWallet,
  showExpensePicker,
  onChange,
}: {
  form: CustodyFormState;
  wallets: Wallet[];
  expensesOnWallet: Array<
    Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">
  >;
  showExpensePicker: boolean;
  onChange: (form: CustodyFormState) => void;
}) {
  const t = useTranslations();

  return (
    <>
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

      {showExpensePicker ? (
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("custody.attachPickExpense")}
          </span>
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
    </>
  );
}
