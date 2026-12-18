"use client";

import type { TransactionType } from "@/lib/types/database";
import { getCreditTransactionHintKey } from "@/lib/expenses/display";
import { useFormat } from "@/hooks/useFormat";
import { useTranslations } from "@/components/i18n/LocaleProvider";

type SelectedWalletSnapshot = {
  wallet: {
    icon: string;
    name: string;
    color: string;
  };
  parent: {
    icon: string;
    name: string;
  } | null;
  typeLabel: string | null;
  isCredit: boolean;
  balance: number;
  custodyTotal?: number;
  personalAvailable?: number;
  creditAvailable: number | null;
};

export default function SelectedWalletPanel({
  snapshot,
  type,
  currency,
  custodyFundingAvailable = false,
  custodyFundingOpen = false,
  custodyFundingLabel,
  onCustodyFundingToggle,
  creditRepayAvailable = false,
  creditRepayLabel,
  onCreditRepay,
}: {
  snapshot: SelectedWalletSnapshot | null;
  type: TransactionType;
  currency: string;
  custodyFundingAvailable?: boolean;
  custodyFundingOpen?: boolean;
  custodyFundingLabel?: string;
  onCustodyFundingToggle?: () => void;
  creditRepayAvailable?: boolean;
  creditRepayLabel?: string;
  onCreditRepay?: () => void;
}) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const fundingLabel = custodyFundingLabel ?? t("expenses.custodyFundingDefault");
  const repayLabel = creditRepayLabel ?? t("expenses.creditRepayDefault");

  if (!snapshot) {
    return null;
  }

  return (
    <div
      className="rounded-2xl border border-slate-100 px-4 py-3"
      style={{ backgroundColor: `${snapshot.wallet.color}10` }}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 items-center justify-center rounded-2xl text-lg"
          style={{ backgroundColor: `${snapshot.wallet.color}25` }}
        >
          {snapshot.wallet.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="min-w-0 truncate font-medium text-slate-900">{snapshot.wallet.name}</p>
            {custodyFundingAvailable && onCustodyFundingToggle ? (
              <button
                type="button"
                onClick={onCustodyFundingToggle}
                aria-pressed={custodyFundingOpen}
                aria-label={fundingLabel}
                title={fundingLabel}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm transition ${
                  custodyFundingOpen
                    ? "border-amber-400 bg-amber-100 text-amber-900"
                    : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                }`}
              >
                <span aria-hidden>🤝</span>
              </button>
            ) : null}
            {creditRepayAvailable && onCreditRepay ? (
              <button
                type="button"
                onClick={onCreditRepay}
                aria-label={repayLabel}
                title={repayLabel}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-sm text-rose-800 transition hover:bg-rose-100"
              >
                <span aria-hidden>💳</span>
              </button>
            ) : null}
          </div>
          {snapshot.parent ? (
            <p className="text-xs text-slate-500">
              {snapshot.parent.icon} {snapshot.parent.name}
            </p>
          ) : null}
          {snapshot.typeLabel ? (
            <p className="text-xs text-slate-500">
              {snapshot.typeLabel.startsWith("wallets.")
                ? t(snapshot.typeLabel)
                : snapshot.typeLabel}
            </p>
          ) : null}
          {snapshot.isCredit ? (
            <>
              <p className="mt-1 text-sm font-semibold text-red-600">
                {t("expenses.walletDue", {
                  amount: formatCurrency(snapshot.balance, currency),
                })}
              </p>
              {snapshot.creditAvailable != null ? (
                <p className="text-xs text-emerald-700">
                  {t("expenses.walletAvailable", {
                    amount: formatCurrency(snapshot.creditAvailable, currency),
                  })}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-amber-700">{t(getCreditTransactionHintKey(type))}</p>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {t("expenses.walletBalance", {
                  amount: formatCurrency(snapshot.balance, currency),
                })}
              </p>
              {(snapshot.custodyTotal ?? 0) > 0 ? (
                <div className="mt-1 space-y-0.5 text-xs">
                  <p className="text-sky-800">
                    {t("expenses.walletCustody", {
                      amount: formatCurrency(snapshot.custodyTotal ?? 0, currency),
                    })}
                  </p>
                  <p
                    className={
                      (snapshot.personalAvailable ?? 0) < 0
                        ? "font-medium text-rose-700"
                        : "text-teal-800"
                    }
                  >
                    {t("expenses.walletPersonal", {
                      amount: formatCurrency(
                        snapshot.personalAvailable ?? snapshot.balance,
                        currency,
                      ),
                    })}
                  </p>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
