"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";

export type AdminAddonDraft = {
  price: string;
  requiresPurchase: boolean;
  isActive: boolean;
};

type AdminAddonRowProps = {
  addon: SubscriptionAddon;
  draft: AdminAddonDraft;
  currency: string;
  busy: boolean;
  onChange: (patch: Partial<AdminAddonDraft>) => void;
  onSave: () => void;
};

export default function AdminAddonRow({
  addon,
  draft,
  currency,
  busy,
  onChange,
  onSave,
}: AdminAddonRowProps) {
  const t = useTranslations();
  const { formatCurrency, locale } = useFormat();

  return (
    <article className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-medium text-slate-900">
            {addonTitle(addon, locale === "en" ? "en" : "ar")}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
            {addon.route_path}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          {formatCurrency(Number(draft.price) || 0, currency)}
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600">{t("admin.addonsPrice")}</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={draft.price}
            onChange={(event) => onChange({ price: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
        </label>

        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={draft.requiresPurchase}
            onChange={(event) => onChange({ requiresPurchase: event.target.checked })}
          />
          {t("admin.addonsRequiresPurchase")}
        </label>

        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={draft.isActive}
            onChange={(event) => onChange({ isActive: event.target.checked })}
          />
          {t("admin.addonsActive")}
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="self-end rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {busy ? t("admin.pricingSaving") : t("common.save")}
        </button>
      </div>
    </article>
  );
}
