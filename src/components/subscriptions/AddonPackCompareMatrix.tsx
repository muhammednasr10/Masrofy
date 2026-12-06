"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { packTitle, type SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  buildPackCompareRows,
  soloTotalForPack,
} from "@/lib/subscriptions/pack-compare";

type AddonPackCompareMatrixProps = {
  addons: SubscriptionAddon[];
  packs: SubscriptionAddonPack[];
  currency: string;
  compact?: boolean;
};

export default function AddonPackCompareMatrix({
  addons,
  packs,
  currency,
  compact = false,
}: AddonPackCompareMatrixProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const lang = locale === "en" ? "en" : "ar";
  const activePacks = packs.filter((pack) => pack.is_active);
  const rows = buildPackCompareRows(addons, activePacks);

  if (rows.length === 0 || activePacks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <div>
        <h3
          className={`font-semibold text-slate-900 ${compact ? "text-sm" : "text-base"}`}
        >
          {t("subscription.packCompareTitle")}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">{t("subscription.packCompareDesc")}</p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
        <table className="w-full min-w-[480px] text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80 text-start text-slate-500">
              <th className="px-3 py-2 font-medium">{t("subscription.packComparePage")}</th>
              <th className="px-3 py-2 font-medium">{t("subscription.packCompareSolo")}</th>
              {activePacks.map((pack) => (
                <th key={pack.pack_key} className="px-3 py-2 font-medium">
                  {packTitle(pack, lang)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.featureKey} className="border-b border-slate-50">
                <td className="px-3 py-2 text-slate-800">
                  {lang === "en" ? row.titleEn : row.titleAr}
                </td>
                <td className="px-3 py-2 text-slate-600">
                  {formatCurrency(row.soloPrice, currency)}
                </td>
                {activePacks.map((pack) => (
                  <td key={pack.pack_key} className="px-3 py-2 text-center">
                    {row.inPacks[pack.pack_key] ? (
                      <span className="text-emerald-700">✓</span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="bg-emerald-50/50 font-medium text-slate-800">
              <td className="px-3 py-2">{t("subscription.packComparePackPrice")}</td>
              <td className="px-3 py-2 text-slate-400">—</td>
              {activePacks.map((pack) => {
                const solo = soloTotalForPack(addons, pack);
                const save = Math.max(0, solo - pack.price);
                return (
                  <td key={pack.pack_key} className="px-3 py-2">
                    <div>{formatCurrency(pack.price, currency)}</div>
                    {save > 0 ? (
                      <div className="text-[10px] font-normal text-emerald-700">
                        {t("subscription.packCompareSave", {
                          amount: formatCurrency(save, currency),
                        })}
                      </div>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
