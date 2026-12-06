"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import AddonPackCompareMatrix from "@/components/subscriptions/AddonPackCompareMatrix";
import { useSubscriptionAddonCatalog } from "@/hooks/useSubscriptionAddonCatalog";
import {
  packDescription,
  packTitle,
} from "@/lib/subscriptions/addon-packs";

export default function RegisterAddonPacksPreview({ currency }: { currency: string }) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const lang = locale === "en" ? "en" : "ar";
  const { packs, addons } = useSubscriptionAddonCatalog({ activePacksOnly: true });

  if (packs.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 space-y-4 rounded-3xl border border-slate-100 bg-slate-50/80 p-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{t("subscription.registerPacksTitle")}</h2>
        <p className="mt-1 text-xs text-slate-500">{t("subscription.registerPacksDesc")}</p>
      </div>
      <ul className="space-y-2">
        {packs.map((pack) => (
          <li
            key={pack.pack_key}
            className="rounded-2xl border border-white bg-white px-3 py-3 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-slate-900">{packTitle(pack, lang)}</p>
                <p className="mt-0.5 text-xs text-slate-500">{packDescription(pack, lang)}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-emerald-800">
                {formatCurrency(pack.price, currency)}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <AddonPackCompareMatrix
        addons={addons}
        packs={packs}
        currency={currency}
        compact
      />
    </div>
  );
}
