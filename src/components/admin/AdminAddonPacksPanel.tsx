"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  packDescription,
  packTitle,
  type SubscriptionAddonPack,
} from "@/lib/subscriptions/addon-packs";

type Draft = { price: string; isActive: boolean };

type AdminAddonPacksPanelProps = {
  packs: SubscriptionAddonPack[];
  currency: string;
  actingId: string | null;
  error: string | null;
  message: string | null;
  onSave: (input: {
    packKey: string;
    price: number;
    isActive: boolean;
  }) => Promise<boolean>;
};

export default function AdminAddonPacksPanel({
  packs,
  currency,
  actingId,
  error,
  message,
  onSave,
}: AdminAddonPacksPanelProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const lang = locale === "en" ? "en" : "ar";
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  useEffect(() => {
    const next: Record<string, Draft> = {};
    for (const pack of packs) {
      next[pack.pack_key] = {
        price: String(pack.price),
        isActive: pack.is_active,
      };
    }
    setDrafts(next);
  }, [packs]);

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{t("admin.packsTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("admin.packsDesc")}</p>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}
      {message === "pack-saved" ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("admin.packsSaved")}
        </p>
      ) : null}

      {packs.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t("admin.packsEmpty")}
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {packs.map((pack) => {
            const draft = drafts[pack.pack_key] ?? {
              price: String(pack.price),
              isActive: pack.is_active,
            };
            const busy = actingId === `pack:${pack.pack_key}`;

            return (
              <article
                key={pack.pack_key}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-slate-900">{packTitle(pack, lang)}</h3>
                    <p className="mt-1 text-xs text-slate-500">{packDescription(pack, lang)}</p>
                    <p className="mt-2 text-xs text-slate-400" dir="ltr">
                      {pack.feature_keys.join(" · ")}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatCurrency(Number(draft.price) || 0, currency)}
                  </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">
                      {t("admin.addonsPrice")}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.price}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [pack.pack_key]: { ...draft, price: event.target.value },
                        }))
                      }
                      className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </label>
                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={draft.isActive}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [pack.pack_key]: { ...draft, isActive: event.target.checked },
                        }))
                      }
                    />
                    {t("admin.addonsActive")}
                  </label>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void onSave({
                        packKey: pack.pack_key,
                        price: Number(draft.price) || 0,
                        isActive: draft.isActive,
                      })
                    }
                    className="self-end rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {busy ? t("admin.pricingSaving") : t("common.save")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
