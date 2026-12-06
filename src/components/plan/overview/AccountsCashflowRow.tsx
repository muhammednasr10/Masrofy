"use client";

import type { ReactNode } from "react";
import type { AccountsCashflowComparisonRow } from "@/lib/plan/accounts-cashflow";
import { formatCurrency } from "@/lib/utils/format";

function moneyClass(value: number) {
  return value >= 0 ? "text-emerald-700" : "text-red-600";
}

function strongMoneyClass(value: number) {
  return value >= 0 ? "text-emerald-800" : "text-red-700";
}

function DualStack({
  planNode,
  actualNode,
}: {
  planNode: ReactNode;
  actualNode: ReactNode;
}) {
  return (
    <div className="grid grid-rows-2">
      <div className="flex min-h-[1.85rem] items-center justify-center pb-1.5 text-center">
        {planNode}
      </div>
      <div className="flex min-h-[1.85rem] items-center justify-center border-t border-slate-200 pt-1.5 text-center">
        {actualNode}
      </div>
    </div>
  );
}

function MoneyText({
  value,
  currency,
  emphasize,
}: {
  value: number | null;
  currency: string;
  emphasize?: boolean;
}) {
  if (value == null) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <span className={`font-medium ${emphasize ? strongMoneyClass(value) : moneyClass(value)}`}>
      {formatCurrency(value, currency)}
    </span>
  );
}

export default function AccountsCashflowRow({
  row,
  currency,
  editable = false,
  onIncomeChange,
  onExpenseChange,
}: {
  row: AccountsCashflowComparisonRow;
  currency: string;
  editable?: boolean;
  onIncomeChange?: (value: string) => void;
  onExpenseChange?: (value: string) => void;
}) {
  const actual = row.actual;

  return (
    <tr className="border-b-2 border-slate-300 last:border-b-0">
      <td
        data-span
        className="px-4 py-3 text-center align-middle font-medium text-slate-900"
      >
        {row.label}
      </td>
      <td
        data-label="النوع"
        className="w-14 whitespace-nowrap px-2 py-3 text-center text-[11px] text-slate-500"
      >
        <DualStack
          planNode={<span>خطة</span>}
          actualNode={<span>واقع</span>}
        />
      </td>
      <td data-label="أول الشهر" className="px-4 py-3 text-center">
        <DualStack
          planNode={<MoneyText value={row.plan.opening} currency={currency} />}
          actualNode={<MoneyText value={actual?.opening ?? null} currency={currency} />}
        />
      </td>
      <td data-label="الدخل" className="px-4 py-3 text-center">
        <DualStack
          planNode={
            editable && onIncomeChange ? (
              <input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={Number.isFinite(row.plan.income) ? row.plan.income : 0}
                onChange={(event) => onIncomeChange(event.target.value)}
                className="mx-auto w-full min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-center text-emerald-800 outline-none focus:border-emerald-500 md:min-w-[7rem]"
              />
            ) : (
              <MoneyText value={row.plan.income} currency={currency} />
            )
          }
          actualNode={<MoneyText value={actual?.income ?? null} currency={currency} />}
        />
      </td>
      <td data-label="المصروف" className="px-4 py-3 text-center">
        <DualStack
          planNode={
            editable && onExpenseChange ? (
              <input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={Number.isFinite(row.plan.expense) ? row.plan.expense : 0}
                onChange={(event) => onExpenseChange(event.target.value)}
                className="mx-auto w-full min-w-0 rounded-xl border border-red-200 bg-red-50/40 px-3 py-2 text-center text-red-800 outline-none focus:border-red-400 md:min-w-[7rem]"
              />
            ) : (
              <MoneyText value={row.plan.expense} currency={currency} />
            )
          }
          actualNode={<MoneyText value={actual?.expense ?? null} currency={currency} />}
        />
      </td>
      <td data-label="صافي الشهر" className="px-4 py-3 text-center">
        <DualStack
          planNode={<MoneyText value={row.plan.net} currency={currency} />}
          actualNode={<MoneyText value={actual?.net ?? null} currency={currency} />}
        />
      </td>
      <td data-label="المبلغ المتوقع نهاية الشهر" className="px-4 py-3 text-center">
        <DualStack
          planNode={
            <MoneyText value={row.plan.closing} currency={currency} emphasize />
          }
          actualNode={
            <MoneyText value={actual?.closing ?? null} currency={currency} emphasize />
          }
        />
      </td>
    </tr>
  );
}
