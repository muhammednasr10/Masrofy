"use client";

import MonthDailySummaryPanel from "@/components/expenses/MonthDailySummaryPanel";
import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { OfflineTransaction } from "@/lib/offline/types";

type MonthDailySummaryModalProps = {
  transactions: OfflineTransaction[];
  monthStart: string;
  monthEnd: string;
  currency: string;
  onClose: () => void;
};

export default function MonthDailySummaryModal({
  transactions,
  monthStart,
  monthEnd,
  currency,
  onClose,
}: MonthDailySummaryModalProps) {
  const t = useTranslations();

  return (
    <ModalShell onClose={onClose} maxWidthClassName="sm:max-w-2xl" dialog>
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 transition hover:bg-slate-100"
        >
          {t("common.close")}
        </button>
      </div>
      <MonthDailySummaryPanel
        transactions={transactions}
        monthStart={monthStart}
        monthEnd={monthEnd}
        currency={currency}
      />
    </ModalShell>
  );
}
