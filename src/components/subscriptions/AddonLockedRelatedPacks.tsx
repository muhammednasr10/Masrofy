"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  packDescription,
  packTitle,
  type SubscriptionAddonPack,
} from "@/lib/subscriptions/addon-packs";

type AddonLockedRelatedPacksProps = {
  packs: SubscriptionAddonPack[];
  currency: string;
  pendingPackKeys: Set<string>;
  busyKey: string | null;
  onRequestPack: (packKey: string) => void;
};

export default function AddonLockedRelatedPacks({
  packs,
  currency,
  pendingPackKeys,
  busyKey,
  onRequestPack,
}: AddonLockedRelatedPacksProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const lang = locale === "en" ? "en" : "ar";

  if (packs.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3 border-t border-slate-100 pt-4">
      <h2 className="text-sm font-semibold text-slate-900">{t("subscription.addonPacksTitle")}</h2>
      <p className="text-xs text-slate-500">{t("subscription.addonPacksDesc")}</p>
      <ul className="space-y-3">
        {packs.map((pack) => {
          const pending = pendingPackKeys.has(pack.pack_key);
          const busy = busyKey === `pack:${pack.pack_key}`;

          return (
            <li
              key={pack.pack_key}
              className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">{packTitle(pack, lang)}</p>
                  <p className="mt-1 text-xs text-slate-500">{packDescription(pack, lang)}</p>
                  <p className="mt-2 text-xs text-slate-400" dir="ltr">
                    {pack.feature_keys.join(" · ")}
                  </p>
                </div>
                <p className="text-sm font-semibold text-emerald-800">
                  {formatCurrency(pack.price, currency)}
                </p>
              </div>
              <button
                type="button"
                disabled={pending || busy}
                onClick={() => onRequestPack(pack.pack_key)}
                className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
              >
                {pending
                  ? t("subscription.addonRequestPending")
                  : t("subscription.addonRequestPack")}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
