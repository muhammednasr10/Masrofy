"use client";

import { useEffect, useState } from "react";
import AdminAddonRow, {
  type AdminAddonDraft,
} from "@/components/admin/AdminAddonRow";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

type AdminAddonsPanelProps = {
  addons: SubscriptionAddon[];
  currency: string;
  actingId: string | null;
  error: string | null;
  message: string | null;
  onSave: (input: {
    featureKey: string;
    price: number;
    requiresPurchase: boolean;
    isActive: boolean;
  }) => Promise<boolean>;
};

export default function AdminAddonsPanel({
  addons,
  currency,
  actingId,
  error,
  message,
  onSave,
}: AdminAddonsPanelProps) {
  const t = useTranslations();
  const [drafts, setDrafts] = useState<Record<string, AdminAddonDraft>>({});

  useEffect(() => {
    const next: Record<string, AdminAddonDraft> = {};
    for (const addon of addons) {
      next[addon.feature_key] = {
        price: String(addon.price),
        requiresPurchase: addon.requires_purchase,
        isActive: addon.is_active,
      };
    }
    setDrafts(next);
  }, [addons]);

  function updateDraft(featureKey: string, patch: Partial<AdminAddonDraft>) {
    setDrafts((current) => ({
      ...current,
      [featureKey]: { ...current[featureKey], ...patch },
    }));
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{t("admin.addonsTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("admin.addonsDesc")}</p>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}
      {message === "addon-saved" ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("admin.addonsSaved")}
        </p>
      ) : null}

      {addons.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t("admin.addonsEmpty")}
        </p>
      ) : (
        <div className="mt-6 space-y-4">
          {addons.map((addon) => {
            const draft = drafts[addon.feature_key] ?? {
              price: String(addon.price),
              requiresPurchase: addon.requires_purchase,
              isActive: addon.is_active,
            };

            return (
              <AdminAddonRow
                key={addon.feature_key}
                addon={addon}
                draft={draft}
                currency={currency}
                busy={actingId === `addon:${addon.feature_key}`}
                onChange={(patch) => updateDraft(addon.feature_key, patch)}
                onSave={() =>
                  void onSave({
                    featureKey: addon.feature_key,
                    price: Number(draft.price) || 0,
                    requiresPurchase: draft.requiresPurchase,
                    isActive: draft.isActive,
                  })
                }
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
