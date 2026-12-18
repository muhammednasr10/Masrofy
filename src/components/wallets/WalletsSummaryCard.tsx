"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { ParentWalletBalanceSummary } from "@/lib/wallets/hierarchy";

export default function WalletsSummaryCard({
  summary,
  currency,
}: {
  summary: ParentWalletBalanceSummary;
  currency: string;
}) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();

  return (
    <section data-tour="wallets-summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <article className="rounded-3xl border border-white bg-gradient-to-br from-emerald-50 to-white p-5 shadow-sm">
        <p className="text-sm text-emerald-700">{t("wallets.liquidWealth")}</p>
        <p className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
          {formatCurrency(summary.liquidTotal, currency)}
        </p>
      </article>

      <article className="rounded-3xl border border-white bg-gradient-to-br from-sky-50 to-white p-5 shadow-sm">
        <p className="text-sm text-sky-700">{t("wallets.custodyTotal")}</p>
        <p className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
          {formatCurrency(summary.custodyTotal, currency)}
        </p>
      </article>

      <article
        className={`rounded-3xl border p-5 shadow-sm ${
          summary.personalAvailable < 0
            ? "border-rose-200 bg-gradient-to-br from-rose-50 to-white"
            : "border-white bg-gradient-to-br from-teal-50 to-white"
        }`}
      >
        <p className={`text-sm ${summary.personalAvailable < 0 ? "text-rose-700" : "text-teal-700"}`}>
          {t("wallets.personalAvailable")}
        </p>
        <p
          className={`mt-2 text-2xl font-semibold sm:text-3xl ${
            summary.personalAvailable < 0 ? "text-rose-700" : "text-slate-900"
          }`}
        >
          {formatCurrency(summary.personalAvailable, currency)}
        </p>
        {summary.personalAvailable < 0 ? (
          <p className="mt-2 text-xs text-rose-700">{t("custody.deficitBannerTitle")}</p>
        ) : null}
      </article>

      <article className="rounded-3xl border border-white bg-gradient-to-br from-rose-50 to-white p-5 shadow-sm">
        <p className="text-sm text-rose-700">{t("wallets.creditTotal")}</p>
        <p className="mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl">
          {formatCurrency(summary.creditTotal, currency)}
        </p>
      </article>
    </section>
  );
}
