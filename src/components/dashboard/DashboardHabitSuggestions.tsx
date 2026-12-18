"use client";

import { useMemo } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { buildHabitSuggestions } from "@/lib/expenses/habit-suggestions";
import { requestQuickAdd } from "@/lib/expenses/quick-add";
import type { DashboardData } from "@/lib/dashboard";

export default function DashboardHabitSuggestions({ data }: { data: DashboardData }) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const suggestions = useMemo(() => {
    const categories = new Map<string, { id: string; name: string; icon: string }>();
    for (const row of data.monthTransactions ?? []) {
      if (!row.category_id || !row.categories) {
        continue;
      }
      categories.set(row.category_id, {
        id: row.category_id,
        name: row.categories.name,
        icon: row.categories.icon,
      });
    }

    return buildHabitSuggestions(data.monthTransactions ?? [], [...categories.values()], 3);
  }, [data.monthTransactions]);

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <section className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{t("dashboard.habitsTitle")}</h2>
        <p className="text-xs text-slate-500">{t("dashboard.habitsSubtitle")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.id}
            type="button"
            onClick={() => requestQuickAdd(suggestion.categoryId)}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 transition hover:bg-emerald-100"
          >
            <span aria-hidden>{suggestion.categoryIcon}</span>
            <span>
              {suggestion.categoryName} · {formatCurrency(suggestion.amount, data.currency)}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
