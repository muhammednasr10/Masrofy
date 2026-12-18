"use client";

import ModalShell from "@/components/ui/ModalShell";
import WalletSelect from "@/components/wallets/WalletSelect";
import CustodyAttachFields from "@/components/custody/CustodyAttachFields";
import CustodyCommonFields from "@/components/custody/CustodyCommonFields";
import CustodyPickFields from "@/components/custody/CustodyPickFields";
import CustodyReceiveAllocateFields from "@/components/custody/CustodyReceiveAllocateFields";
import CustodyTransferFields from "@/components/custody/CustodyTransferFields";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyRow } from "@/hooks/useWalletCustody";
import {
  custodyModalCopyKey,
  type CustodyFormState,
  type CustodyModalKind,
} from "@/lib/custody/form-state";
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
  const copy = custodyModalCopyKey(kind);
  const title = t(copy.title);
  const description = t(copy.description);
  const hint = t(copy.hint);
  const expensesOnWallet = recentExpenses.filter((row) => row.wallet_id === form.walletId);
  const custodyWalletOptions =
    selectedCustody?.allocations.map((allocation) => allocation.wallet_id) ?? [];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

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
          <CustodyReceiveAllocateFields form={form} wallets={wallets} onChange={onChange} />
        ) : null}

        {kind === "return" || kind === "transfer" || kind === "attach" || kind === "adjust" ? (
          <CustodyPickFields kind={kind} form={form} openRows={openRows} onChange={onChange} />
        ) : null}

        {kind === "attach" || kind === "adjust" ? (
          <CustodyAttachFields
            form={form}
            wallets={wallets}
            expensesOnWallet={expensesOnWallet}
            showExpensePicker={kind === "attach"}
            onChange={onChange}
          />
        ) : null}

        {kind === "return" ? (
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("custody.wallet")}</span>
            <WalletSelect
              wallets={wallets.filter(
                (wallet) =>
                  custodyWalletOptions.length === 0 || custodyWalletOptions.includes(wallet.id),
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
          <CustodyTransferFields
            form={form}
            wallets={wallets}
            custodyWalletOptions={custodyWalletOptions}
            onChange={onChange}
          />
        ) : null}

        <CustodyCommonFields
          form={form}
          hint={hint}
          submitting={submitting}
          onChange={onChange}
          onClose={onClose}
        />
      </form>
    </ModalShell>
  );
}
