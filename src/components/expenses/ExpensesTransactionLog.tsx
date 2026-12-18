"use client";

import ExpensesToolbar from "@/components/expenses/ExpensesToolbar";
import TransactionsTable from "@/components/expenses/TransactionsTable";
import ContextualTip from "@/components/ui/ContextualTip";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { TransactionFilters } from "@/lib/expenses/filters";
import type { OfflineTransaction } from "@/lib/offline/types";
import type { Category, Wallet } from "@/lib/types/database";

export default function ExpensesTransactionLog({
  transactions,
  wallets,
  categories,
  currency,
  filters,
  monthStart,
  monthEnd,
  attachmentUrls,
  custodyLabelsByTx = {},
  onFiltersChange,
  onAddTransaction,
  onDelete,
  onEdit,
}: {
  transactions: OfflineTransaction[];
  wallets: Wallet[];
  categories: Category[];
  currency: string;
  filters: TransactionFilters;
  monthStart: string;
  monthEnd: string;
  attachmentUrls: Record<string, string>;
  custodyLabelsByTx?: Record<string, string>;
  onFiltersChange: (filters: TransactionFilters) => void;
  onAddTransaction: () => void;
  onDelete: (ids: string[]) => void;
  onEdit: (transaction: OfflineTransaction) => void;
}) {
  const t = useTranslations();

  return (
    <div className="space-y-4">
      <ContextualTip
        tipId="expenses-add"
        title={t("tips.expenses.title")}
        body={t("tips.expenses.body")}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 data-tour="expenses-heading" className="text-base font-semibold text-slate-900">
          {t("expenses.transactionLog")}
        </h2>

        <ExpensesToolbar
          transactions={transactions}
          wallets={wallets}
          categories={categories}
          currency={currency}
          onAddTransaction={onAddTransaction}
        />
      </div>

      <TransactionsTable
        transactions={transactions}
        wallets={wallets}
        categories={categories}
        currency={currency}
        filters={filters}
        defaultDateFrom={monthStart}
        defaultDateTo={monthEnd}
        attachmentUrls={attachmentUrls}
        custodyLabelsByTx={custodyLabelsByTx}
        onFiltersChange={onFiltersChange}
        onDelete={onDelete}
        onEdit={onEdit}
      />
    </div>
  );
}
