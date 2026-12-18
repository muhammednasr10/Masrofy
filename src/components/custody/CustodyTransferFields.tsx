"use client";

import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyFormState } from "@/lib/custody/form-state";
import type { Wallet } from "@/lib/types/database";

export default function CustodyTransferFields({
  form,
  wallets,
  custodyWalletOptions,
  onChange,
}: {
  form: CustodyFormState;
  wallets: Wallet[];
  custodyWalletOptions: string[];
  onChange: (form: CustodyFormState) => void;
}) {
  const t = useTranslations();
  const fromWallets = wallets.filter(
    (wallet) => custodyWalletOptions.length === 0 || custodyWalletOptions.includes(wallet.id),
  );

  return (
    <>
      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("custody.fromWallet")}</span>
        <WalletSelect
          wallets={fromWallets}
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
  );
}
