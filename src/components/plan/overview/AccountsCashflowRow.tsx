"use client";

import type { AccountsCashflowRow as CashflowRow } from "@/lib/plan/accounts-cashflow";
import { formatCurrency } from "@/lib/utils/format";

export default function AccountsCashflowRow({
  row,
  currency,
  onIncomeChange,
  onExpenseChange,
}: {
  row: CashflowRow;
  currency: string;
  onIncomeChange: (value: string) => void;
  onExpenseChange: (value: string) => void;
}) {
  const closingClass = row.closing >= 0 ? "text-emerald-800" : "text-red-700";
  const netClass = row.net >= 0 ? "text-emerald-700" : "text-red-600";

  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td data-span className="px-4 py-3 font-medium text-slate-900">
        {row.label}
      </td>
      <td data-label="أول الشهر" className="px-4 py-3 text-slate-700">
        {formatCurrency(row.opening, currency)}
      </td>
      <td data-label="الدخل" className="px-4 py-3">
        <input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={Number.isFinite(row.income) ? row.income : 0}
          onChange={(event) => onIncomeChange(event.target.value)}
          className="w-full min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-right text-emerald-800 outline-none focus:border-emerald-500 md:min-w-[7rem]"
        />
      </td>
      <td data-label="المصروف" className="px-4 py-3">
        <input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={Number.isFinite(row.expense) ? row.expense : 0}
          onChange={(event) => onExpenseChange(event.target.value)}
          className="w-full min-w-0 rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-right text-red-800 outline-none focus:border-red-400 md:min-w-[7rem]"
        />
      </td>
      <td data-label="صافي الشهر" className={`px-4 py-3 font-medium ${netClass}`}>
        {formatCurrency(row.net, currency)}
      </td>
      <td data-label="آخر الشهر" className={`px-4 py-3 font-semibold ${closingClass}`}>
        {formatCurrency(row.closing, currency)}
      </td>
      <td data-label="مطلوب للتعويض" className="px-4 py-3">
        {row.fundingNeed > 0 ? (
          <span className="font-semibold text-amber-800">
            {formatCurrency(row.fundingNeed, currency)}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
    </tr>
  );
}
