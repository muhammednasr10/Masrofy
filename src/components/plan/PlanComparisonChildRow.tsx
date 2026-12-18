import { useTranslations } from "@/components/i18n/LocaleProvider";
import { formatCurrency } from "@/lib/utils/format";
import type { PlanComparisonChildRow as PlanComparisonChild } from "@/lib/types/database";

export function PlanComparisonChildRow({
  child,
  parentActual,
  currency,
  plannedDraft,
  onPlannedChange,
}: {
  child: PlanComparisonChild;
  parentActual: number;
  currency: string;
  plannedDraft?: string;
  onPlannedChange?: (value: string) => void;
}) {
  const t = useTranslations();
  const planned = onPlannedChange
    ? Number(plannedDraft || 0)
    : child.planned;
  const share =
    parentActual > 0 && child.actual > 0
      ? `${Math.round((child.actual / parentActual) * 100)}%`
      : "—";

  return (
    <tr className="border-b border-slate-100 bg-slate-50 last:border-0">
      <td data-span className="px-4 py-3 ps-6 text-slate-700 md:ps-14">
        <span className="flex items-center gap-2">
          <span>{child.icon}</span>
          {child.name}
        </span>
      </td>
      <td data-label={t("common.planned")} className="px-4 py-3 text-slate-500">
        {onPlannedChange ? (
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={plannedDraft ?? ""}
            onChange={(event) => onPlannedChange(event.target.value)}
            aria-label={t("plan.plannedForCategoryAria", { name: child.name })}
            placeholder="0"
            className="w-full min-w-0 max-w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 md:w-28"
          />
        ) : child.planned > 0 ? (
          formatCurrency(child.planned, currency)
        ) : (
          "—"
        )}
      </td>
      <td data-label={t("common.actual")} className="px-4 py-3 font-medium text-slate-800">
        {formatCurrency(child.actual, currency)}
      </td>
      <td data-label={t("common.difference")} className="px-4 py-3 text-slate-500">
        {onPlannedChange
          ? formatCurrency(child.actual - planned, currency)
          : "—"}
      </td>
      <td data-label={t("common.progress")} className="px-4 py-3 text-slate-500">{share}</td>
    </tr>
  );
}
