"use client";

import { FormEvent, useEffect, useState } from "react";
import SubscriptionPricingCards from "@/components/subscriptions/SubscriptionPricingCards";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { buildSubscriptionPricing } from "@/lib/subscriptions/pricing";

type AdminPricingPanelProps = {
  monthlyPrice: number;
  annualDiscountPercent: number;
  currency: string;
  saving: boolean;
  error: string | null;
  message: string | null;
  onSave: (input: {
    monthlyPrice: number;
    annualDiscountPercent: number;
  }) => Promise<boolean>;
};

export default function AdminPricingPanel({
  monthlyPrice,
  annualDiscountPercent,
  currency,
  saving,
  error,
  message,
  onSave,
}: AdminPricingPanelProps) {
  const t = useTranslations();
  const [value, setValue] = useState(String(monthlyPrice));
  const [discount, setDiscount] = useState(String(annualDiscountPercent));

  useEffect(() => {
    setValue(String(monthlyPrice));
    setDiscount(String(annualDiscountPercent));
  }, [annualDiscountPercent, monthlyPrice]);

  const preview = buildSubscriptionPricing(
    Number(value) || 0,
    currency,
    Number(discount) || 0,
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSave({
      monthlyPrice: Number(value) || 0,
      annualDiscountPercent: Number(discount) || 0,
    });
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{t("admin.pricingTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("admin.pricingDesc")}</p>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}
      {message === "pricing-saved" ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("admin.pricingSaved")}
        </p>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("admin.pricingMonthly")}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {t("admin.pricingAnnualDiscount")}
            </span>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
            <span className="block text-xs text-slate-500">{t("admin.pricingAnnualDiscountHint")}</span>
          </label>
        </div>

        <SubscriptionPricingCards pricing={preview} />

        <button
          type="submit"
          disabled={saving}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {saving ? t("admin.pricingSaving") : t("admin.pricingSave")}
        </button>
      </form>
    </section>
  );
}
