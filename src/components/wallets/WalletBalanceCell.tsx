"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  getWalletCustodyTotal,
  getWalletPersonalAvailable,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import {
  calculateWalletBalance,
  getCreditAvailable,
  getCreditOwed,
  isCreditWallet,
} from "@/lib/wallets/balance";
import type { ParentWalletBalanceSummary } from "@/lib/wallets/hierarchy";
import { isInvestmentWallet } from "@/lib/wallets/investment-link";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";
import { memo } from "react";

type WalletBalanceCellProps = {
  wallet: Wallet;
  transactions: Transaction[];
  investments?: Investment[];
  currency: string;
  aggregatedSummary?: ParentWalletBalanceSummary | null;
  custodyAllocations?: CustodyAllocation[];
  /** List/table view: same font size as surrounding text */
  compact?: boolean;
};

const listAmountClass = "amount-inline text-slate-900";
const detailAmountClass = "amount-text text-slate-900";

function CustodySplitLines({
  personal,
  custody,
  currency,
  alignEnd = false,
}: {
  personal: number;
  custody: number;
  currency: string;
  alignEnd?: boolean;
}) {
  const t = useTranslations();

  if (!(custody > 0)) {
    return null;
  }

  return (
    <div className={`wrap-text space-y-0.5 text-xs text-sky-700 ${alignEnd ? "text-end" : ""}`}>
      <p>
        {t("wallets.personalOnWallet", {
          amount: formatCurrency(personal, currency),
        })}
      </p>
      <p>
        {t("wallets.custodyOnWallet", {
          amount: formatCurrency(custody, currency),
        })}
      </p>
    </div>
  );
}

function WalletBalanceCellComponent({
  wallet,
  transactions,
  investments = [],
  currency,
  aggregatedSummary = null,
  custodyAllocations = [],
  compact = false,
}: WalletBalanceCellProps) {
  const t = useTranslations();
  const amountClass = compact ? listAmountClass : detailAmountClass;

  if (aggregatedSummary) {
    return (
      <div className={compact ? "space-y-1 text-end" : "space-y-1"}>
        <p className={amountClass}>
          {formatCurrency(aggregatedSummary.assetTotal, currency)}
        </p>
        <CustodySplitLines
          personal={aggregatedSummary.personalAvailable}
          custody={aggregatedSummary.custodyTotal}
          currency={currency}
          alignEnd={compact}
        />
        {!compact && aggregatedSummary.parentOwnBalance < 0 ? (
          <p className="wrap-text text-sm leading-6 text-amber-700">
            {t("wallets.parentOwnNegative", {
              amount: formatCurrency(aggregatedSummary.parentOwnBalance, currency),
            })}
          </p>
        ) : null}
      </div>
    );
  }

  if (isCreditWallet(wallet)) {
    const owed = getCreditOwed(wallet, transactions);
    const available = getCreditAvailable(wallet, transactions);

    return (
      <div className={compact ? "space-y-0.5 text-end" : "space-y-1"}>
        <p
          className={`wrap-text ${
            compact ? "amount-inline text-red-600" : "font-semibold text-red-600"
          }`}
        >
          {t("wallets.owedLabel", { amount: formatCurrency(owed, currency) })}
        </p>
        {available != null ? (
          <p className={`wrap-text ${compact ? "text-xs text-emerald-700" : "text-sm text-emerald-700"}`}>
            {t("wallets.availableLabel", { amount: formatCurrency(available, currency) })}
          </p>
        ) : null}
        {!compact && wallet.credit_limit != null ? (
          <p className="wrap-text text-sm text-slate-500">
            {t("wallets.limitLabel", {
              amount: formatCurrency(Number(wallet.credit_limit), currency),
            })}
          </p>
        ) : null}
      </div>
    );
  }

  if (isInvestmentWallet(wallet)) {
    return (
      <div className={compact ? "text-end" : "space-y-1"}>
        <p className={amountClass}>
          {formatCurrency(calculateWalletBalance(wallet, transactions, investments), currency)}
        </p>
        {!compact ? (
          <p className="text-sm text-slate-500">{t("wallets.updatedFromInvestments")}</p>
        ) : null}
      </div>
    );
  }

  const actual = calculateWalletBalance(wallet, transactions, investments);
  const custody = getWalletCustodyTotal(wallet.id, custodyAllocations);
  const personal = getWalletPersonalAvailable(actual, custody);

  return (
    <div className={compact ? "space-y-1 text-end" : "space-y-1"}>
      <p className={amountClass}>{formatCurrency(actual, currency)}</p>
      <CustodySplitLines
        personal={personal}
        custody={custody}
        currency={currency}
        alignEnd={compact}
      />
    </div>
  );
}

export default memo(WalletBalanceCellComponent);
