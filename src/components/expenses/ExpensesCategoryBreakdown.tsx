"use client";

import { useState } from "react";
import CategoryExpensesModal from "@/components/dashboard/CategoryExpensesModal";
import CategoryBreakdownReport from "@/components/reports/CategoryBreakdownReport";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { OfflineTransaction } from "@/lib/offline/types";
import type { MonthlySummary } from "@/lib/types/database";

export default function ExpensesCategoryBreakdown({
  summary,
  monthTransactions,
  monthLabel,
  currency,
}: {
  summary: MonthlySummary;
  monthTransactions: OfflineTransaction[];
  monthLabel: string;
  currency: string;
}) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const [selectedCategory, setSelectedCategory] = useState<
    MonthlySummary["byCategory"][number] | null
  >(null);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          {t("dashboard.categoryReportTitle")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{monthLabel}</p>
      </div>

      <CategoryBreakdownReport
        summary={summary}
        currency={currency}
        formatAmount={(value) => formatCurrency(value, currency)}
        onCategorySelect={setSelectedCategory}
      />

      {selectedCategory ? (
        <CategoryExpensesModal
          category={selectedCategory}
          transactions={monthTransactions}
          currency={currency}
          monthLabel={monthLabel}
          onClose={() => setSelectedCategory(null)}
        />
      ) : null}
    </div>
  );
}
