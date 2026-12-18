"use client";

import InvestmentMobileCard from "@/components/investments/InvestmentMobileCard";
import InvestmentTableRow from "@/components/investments/InvestmentTableRow";
import type { InvestmentRow, InvestmentRowHandlers } from "@/components/investments/investment-row";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import EmptyState from "@/components/ui/EmptyState";
import type { InvestmentProfitEntry } from "@/lib/types/database";

type InvestmentsTableProps = {
  rows: InvestmentRow[];
  currency: string;
  profitEntriesByInvestment: Record<string, InvestmentProfitEntry[]>;
  reorderingId: string | null;
  onMoveInvestment: (investmentId: string, direction: "up" | "down") => void;
} & InvestmentRowHandlers;

export default function InvestmentsTable({
  rows,
  currency,
  profitEntriesByInvestment,
  reorderingId,
  onMoveInvestment,
  onEditInvestment,
  onLogProfit,
  onUpdateValue,
  onViewHistory,
  onDeleteInvestment,
}: InvestmentsTableProps) {
  const t = useTranslations();
  if (rows.length === 0) {
    return <EmptyState message={t("investments.empty")} />;
  }

  const sharedProps = {
    currency,
    profitEntriesByInvestment,
    reorderingId,
    onMoveInvestment,
    onEditInvestment,
    onLogProfit,
    onUpdateValue,
    onViewHistory,
    onDeleteInvestment,
  };

  return (
    <>
      <div className="mt-4 space-y-3 md:hidden">
        {rows.map((row, index) => (
          <InvestmentMobileCard
            key={row.investment.id}
            row={row}
            index={index}
            totalRows={rows.length}
            {...sharedProps}
          />
        ))}
      </div>

      <div className="mt-4 hidden x-scroll md:block">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="px-3 py-3 text-right font-medium">{t("investments.colOrder")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colName")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colType")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colCost")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colCurrentExpected")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colCollection")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colProfit")}</th>
              <th className="px-3 py-3 text-right font-medium">{t("investments.colActions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <InvestmentTableRow
                key={row.investment.id}
                row={row}
                index={index}
                totalRows={rows.length}
                currency={currency}
                profitEntries={profitEntriesByInvestment[row.investment.id] ?? []}
                reorderingId={reorderingId}
                onMoveInvestment={onMoveInvestment}
                onEditInvestment={onEditInvestment}
                onLogProfit={onLogProfit}
                onUpdateValue={onUpdateValue}
                onViewHistory={onViewHistory}
                onDeleteInvestment={onDeleteInvestment}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
