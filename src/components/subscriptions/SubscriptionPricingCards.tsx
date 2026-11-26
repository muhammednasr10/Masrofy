"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  ANNUAL_DISCOUNT_RATE,
  type ResolvedSubscriptionPricing,
} from "@/lib/subscriptions/pricing";

export default function SubscriptionPricingCards({
  pricing,
}: {
  pricing: ResolvedSubscriptionPricing;
}) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const discountPercent = Math.round(ANNUAL_DISCOUNT_RATE * 100);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <article className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
        <p className="text-xs text-slate-500">{t("subscription.monthlyLabel")}</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">
          {formatCurrency(pricing.monthlyPrice, pricing.currency)}
        </p>
        <p className="mt-1 text-xs text-slate-500">{t("subscription.monthlyHint")}</p>
      </article>
      <article className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
        <p className="text-xs text-emerald-700">{t("subscription.annualLabel")}</p>
        <p className="mt-1 text-lg font-semibold text-emerald-900">
          {formatCurrency(pricing.annualPrice, pricing.currency)}
        </p>
        <p className="mt-1 text-xs text-emerald-700">
          {t("subscription.annualSave", {
            amount: formatCurrency(pricing.annualSavings, pricing.currency),
            percent: String(discountPercent),
          })}
        </p>
      </article>
    </div>
  );
}
