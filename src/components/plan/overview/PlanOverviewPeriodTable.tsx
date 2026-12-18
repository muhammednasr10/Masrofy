"use client";

import type { ReactNode } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { periodColumnLabel, type OverviewView } from "@/lib/plan/overview-rates";

export default function PlanOverviewPeriodTable({
  view,
  children,
}: {
  view: OverviewView;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <div className="rounded-2xl border border-slate-100 md:x-scroll md:overflow-x-auto">
      <table className="stack-table w-full text-sm md:min-w-[40rem]">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <th className="px-4 py-3 text-right font-medium">{t(periodColumnLabel(view))}</th>
            <th className="px-4 py-3 text-right font-medium">{t("common.income")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("plan.colExpense")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("common.difference")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("plan.cumulativeDifference")}</th>
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function PlanOverviewEmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
      {message}
    </p>
  );
}
