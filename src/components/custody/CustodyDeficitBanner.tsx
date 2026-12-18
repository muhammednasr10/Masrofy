"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { WalletCustodyDeficit } from "@/lib/custody/deficit";

export default function CustodyDeficitBanner({
  deficits,
  currency,
  onAttach,
  onAdjust,
}: {
  deficits: WalletCustodyDeficit[];
  currency: string;
  onAttach: (walletId: string) => void;
  onAdjust: (walletId: string) => void;
}) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();

  if (deficits.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-950">
      <p className="font-semibold">{t("custody.deficitBannerTitle")}</p>
      <p className="mt-1 text-xs text-rose-800">{t("custody.deficitBannerDesc")}</p>
      <ul className="mt-3 space-y-2">
        {deficits.map((row) => (
          <li
            key={row.walletId}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/70 px-3 py-2"
          >
            <p>
              {row.walletIcon}{" "}
              {t("custody.deficitWalletLine", {
                name: row.walletName,
                amount: formatCurrency(row.deficit, currency),
              })}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onAttach(row.walletId)}
                className="rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
              >
                {t("custody.attachExpenseAction")}
              </button>
              <button
                type="button"
                onClick={() => onAdjust(row.walletId)}
                className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-50"
              >
                {t("custody.adjustClaimAction")}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-rose-800">{t("custody.deficitFixHint")}</p>
    </div>
  );
}
