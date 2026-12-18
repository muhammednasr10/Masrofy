"use client";

import { useMemo } from "react";
import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { getMonthSpendLeft } from "@/lib/dashboard/spend-left";
import { buildSurplusSavingsNudge } from "@/lib/dashboard/surplus-savings";
import type { DashboardData } from "@/lib/dashboard";

export default function DashboardSurplusSavings({ data }: { data: DashboardData }) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const nudge = useMemo(() => {
    const spendLeft = getMonthSpendLeft(data.planComparison);
    return buildSurplusSavingsNudge({
      spendLeft,
      goals: data.savingsGoals ?? [],
    });
  }, [data.planComparison, data.savingsGoals]);

  if (!nudge) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4">
      <p className="text-sm font-medium text-emerald-900">
        {t("dashboard.surplusSavingsTitle", {
          amount: formatCurrency(nudge.amount, data.currency),
        })}
      </p>
      <p className="mt-1 text-xs text-emerald-800">{t("dashboard.surplusSavingsSubtitle")}</p>
      <Link
        href={`/savings?goal=${encodeURIComponent(nudge.goalId)}`}
        className="mt-3 inline-flex rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
      >
        {t("dashboard.surplusSavingsAction")}
      </Link>
    </section>
  );
}
