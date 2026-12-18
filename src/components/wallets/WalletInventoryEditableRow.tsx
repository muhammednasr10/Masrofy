"use client";

import WalletInventoryDifferencePrompt from "@/components/wallets/WalletInventoryDifferencePrompt";
import { DifferenceBadge } from "@/components/wallets/WalletReconciliationHistory";
import { useFormat } from "@/hooks/useFormat";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { getWalletCustodyTotal } from "@/lib/custody/balance";
import { inventoryBelowCustodyClaim } from "@/lib/custody/deficit";
import type { CustodyAllocation } from "@/lib/custody/balance";
import type { Category, Wallet } from "@/lib/types/database";
import {
  getActualBalanceLabelKey,
  getRecordedBalanceLabelKey,
  isCreditWallet,
} from "@/lib/wallets";
import { getBalanceDifferenceKind } from "@/lib/wallets/reconciliation-labels";
import type {
  DifferenceClassification,
  WalletInventoryPreview,
} from "@/hooks/useWalletInventory";

type WalletInventoryEditableRowProps = {
  wallet: Wallet;
  depth: number;
  parentName: string | null;
  preview: WalletInventoryPreview;
  actualBalanceInput: string;
  currency: string;
  categories: Category[];
  classification: DifferenceClassification;
  categoryId: string;
  custodyAllocations?: CustodyAllocation[];
  onActualBalanceChange: (walletId: string, value: string) => void;
  onClassificationChange: (walletId: string, value: DifferenceClassification) => void;
  onCategoryChange: (walletId: string, categoryId: string) => void;
};

export default function WalletInventoryEditableRow({
  wallet,
  depth,
  parentName,
  preview,
  actualBalanceInput,
  currency,
  categories,
  classification,
  categoryId,
  custodyAllocations = [],
  onActualBalanceChange,
  onClassificationChange,
  onCategoryChange,
}: WalletInventoryEditableRowProps) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const actualBalanceLabel = t(getActualBalanceLabelKey(wallet));
  const isCredit = isCreditWallet(wallet);
  const differenceKind = getBalanceDifferenceKind(preview.difference, isCredit);
  const custodyOnWallet = getWalletCustodyTotal(wallet.id, custodyAllocations);
  const custodyWarn = inventoryBelowCustodyClaim({
    actualBalance: Number(actualBalanceInput) || 0,
    custodyOnWallet,
  });

  return (
    <article
      className="rounded-2xl border-2 border-emerald-100 bg-emerald-50/40 p-4"
      style={{ marginRight: `${depth * 0.75}rem` }}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
          {wallet.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-900">{wallet.name}</p>
          {parentName ? (
            <p className="mt-0.5 text-xs text-emerald-700">
              {t("wallets.inventoryUnderParent", { name: parentName })}
            </p>
          ) : null}
          <p className="mt-0.5 text-xs text-slate-500">{t(getRecordedBalanceLabelKey(wallet))}</p>
        </div>
      </div>

      <label className="mt-4 block space-y-2">
        <span className="text-sm font-semibold text-emerald-900">{actualBalanceLabel}</span>
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          required
          value={actualBalanceInput}
          onChange={(event) => onActualBalanceChange(wallet.id, event.target.value)}
          placeholder="0.00"
          className="w-full rounded-2xl border-2 border-emerald-200 bg-white px-4 py-3.5 text-lg font-semibold text-slate-900 outline-none focus:border-emerald-500"
        />
        <span className="block text-xs leading-6 text-slate-600">
          {isCredit ? t("wallets.inventoryCreditHint") : t("wallets.inventoryCashHint")}
        </span>
      </label>

      {custodyWarn ? (
        <p className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
          {t("custody.inventoryCustodyWarn", {
            actual: formatCurrency(custodyWarn.actual, currency),
            custody: formatCurrency(custodyWarn.custody, currency),
            shortfall: formatCurrency(custodyWarn.shortfall, currency),
          })}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-3 text-sm">
        <div>
          <p className="text-xs text-slate-500">{t("wallets.inventoryRecordedInApp")}</p>
          <p className="mt-1 font-medium text-slate-700">
            {formatCurrency(preview.recordedBalance, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">{t("wallets.inventoryDifference")}</p>
          <div className="mt-1">
            <DifferenceBadge difference={preview.difference} currency={currency} />
          </div>
        </div>
      </div>

      {differenceKind ? (
        <WalletInventoryDifferencePrompt
          kind={differenceKind}
          classification={classification}
          categoryId={categoryId}
          categories={categories}
          onClassificationChange={(value) => onClassificationChange(wallet.id, value)}
          onCategoryChange={(nextCategoryId) => onCategoryChange(wallet.id, nextCategoryId)}
        />
      ) : null}
    </article>
  );
}
