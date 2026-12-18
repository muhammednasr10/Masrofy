"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { WalletReconciliation } from "@/lib/types/database";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import { getReconciliationResolutionLabel } from "@/lib/constants/reconciliation-options";

function DifferenceBadge({
  difference,
  currency,
  matchedLabel,
}: {
  difference: number;
  currency: string;
  matchedLabel?: string;
}) {
  const t = useTranslations();
  if (Math.abs(difference) < 0.005) {
    return (
      <span className="font-medium text-emerald-700">
        {matchedLabel ?? t("wallets.reconMatched")}
      </span>
    );
  }

  const formatted = formatCurrency(Math.abs(difference), currency);
  const prefix = difference > 0 ? "+" : "−";

  return (
    <span className="font-medium text-amber-700">
      {prefix}
      {formatted}
    </span>
  );
}

export default function WalletReconciliationHistory({
  reconciliations,
  currency,
}: {
  reconciliations: WalletReconciliation[];
  currency: string;
}) {
  const t = useTranslations();

  if (reconciliations.length === 0) {
    return <p className="mt-4 text-sm text-slate-500">{t("wallets.reconEmpty")}</p>;
  }

  return (
    <div className="mt-4 x-scroll">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="px-3 py-3 text-right font-medium">{t("wallets.reconColDate")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("wallets.reconColWallet")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("wallets.reconColRecorded")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("wallets.reconColActual")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("wallets.reconColDiff")}</th>
            <th className="px-3 py-3 text-right font-medium">{t("wallets.reconColAction")}</th>
          </tr>
        </thead>
        <tbody>
          {reconciliations.map((reconciliation) => (
            <tr key={reconciliation.id} className="border-b border-slate-100 last:border-0">
              <td className="px-3 py-4 text-slate-600">
                {formatDate(reconciliation.reconciled_at)}
              </td>
              <td className="px-3 py-4">
                <span className="font-medium text-slate-900">
                  {reconciliation.wallets?.icon} {reconciliation.wallets?.name ?? "—"}
                </span>
              </td>
              <td className="px-3 py-4 text-slate-700">
                {formatCurrency(Number(reconciliation.recorded_balance), currency)}
              </td>
              <td className="px-3 py-4 text-slate-700">
                {formatCurrency(Number(reconciliation.actual_balance), currency)}
              </td>
              <td className="px-3 py-4">
                <DifferenceBadge
                  difference={Number(reconciliation.difference)}
                  currency={currency}
                  matchedLabel={t("wallets.reconMatched")}
                />
              </td>
              <td className="px-3 py-4 text-slate-600">
                {getReconciliationResolutionLabel(reconciliation.resolution, t)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { DifferenceBadge };
