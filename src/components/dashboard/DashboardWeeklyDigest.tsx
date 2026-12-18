"use client";

import { useMemo } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { buildWeeklyDigest } from "@/lib/dashboard/weekly-digest";
import type { DashboardData } from "@/lib/dashboard";

export default function DashboardWeeklyDigest({ data }: { data: DashboardData }) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const digest = useMemo(
    () =>
      buildWeeklyDigest(data.monthTransactions ?? [], new Date(), {
        uncategorizedLabel: t("common.uncategorized"),
      }),
    [data.monthTransactions, t],
  );

  if (digest.transactionCount === 0) {
    return null;
  }

  return (
    <section className="space-y-1 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">{t("dashboard.weeklyDigestTitle")}</h2>
      <p className="text-xs text-slate-500">{t("dashboard.weeklyDigestSubtitle")}</p>
      <p className="text-sm text-slate-700">
        {t("dashboard.weeklyDigestLine", {
          expenses: formatCurrency(digest.expenseTotal, data.currency),
          income: formatCurrency(digest.incomeTotal, data.currency),
          count: String(digest.transactionCount),
        })}
      </p>
      {digest.topCategoryName ? (
        <p className="text-xs text-slate-500">
          {t("dashboard.weeklyDigestTop", {
            name: digest.topCategoryName,
            amount: formatCurrency(digest.topCategoryAmount, data.currency),
          })}
        </p>
      ) : null}
    </section>
  );
}
