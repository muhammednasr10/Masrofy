"use client";

import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyFormState } from "@/lib/custody/form-state";
import type { Wallet } from "@/lib/types/database";

export default function CustodyReceiveAllocateFields({
  form,
  wallets,
  onChange,
}: {
  form: CustodyFormState;
  wallets: Wallet[];
  onChange: (form: CustodyFormState) => void;
}) {
  const t = useTranslations();

  return (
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
  );
}
