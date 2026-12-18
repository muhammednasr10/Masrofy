"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { InternalWalletTransfer, Wallet } from "@/lib/types/database";
import { formatCurrency, formatDate } from "@/lib/utils/format";

type InternalTransfersListProps = {
  transfers: InternalWalletTransfer[];
  wallets: Wallet[];
  currency: string;
};

function getWalletLabel(wallets: Wallet[], walletId: string, fallback: string) {
  const wallet = wallets.find((item) => item.id === walletId);
  return wallet ? `${wallet.icon} ${wallet.name}` : fallback;
}

export default function InternalTransfersList({
  transfers,
  wallets,
  currency,
}: InternalTransfersListProps) {
  const t = useTranslations();

  if (transfers.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-xl font-semibold text-slate-900">{t("wallets.internalTransfersTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("wallets.internalTransfersDesc")}</p>

      <ul className="mt-4 space-y-3">
        {transfers.map((transfer) => (
          <li
            key={transfer.id}
            className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-4"
          >
            <div className="min-w-0">
              <p className="font-medium text-slate-900">
                {getWalletLabel(wallets, transfer.from_wallet_id, t("wallets.unknownWallet"))} →{" "}
                {getWalletLabel(wallets, transfer.to_wallet_id, t("wallets.unknownWallet"))}
              </p>
              <p className="text-sm text-slate-500">
                {formatDate(transfer.transaction_date)}
                {transfer.note ? ` • ${transfer.note}` : ""}
              </p>
            </div>
            <p className="shrink-0 font-semibold text-indigo-700">
              {formatCurrency(Number(transfer.amount), currency)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
