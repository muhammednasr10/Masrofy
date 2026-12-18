"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TransactionTableRow from "@/components/expenses/TransactionTableRow";
import {
  TransactionsTableDesktopCategoryFilter,
  TransactionsTableDesktopDateFilters,
  TransactionsTableDesktopTypeFilter,
  TransactionsTableDesktopWalletFilter,
  TransactionsTableFilterBar,
  TransactionsTableMobileFilters,
} from "@/components/expenses/TransactionsTableFilters";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { groupIdenticalTransactions } from "@/lib/expenses/group-transactions";
import type { TransactionFilters } from "@/lib/expenses/filters";
import {
  readExpensesShowFilters,
  writeExpensesShowFilters,
} from "@/lib/expenses/log-disclosure";
import type { OfflineTransaction } from "@/lib/offline/types";
import type { Category, Wallet } from "@/lib/types/database";
import { getVirtualWindow } from "@/lib/ui/virtual-window";

const VIRTUALIZE_AFTER = 60;
const VIRTUAL_ROW_HEIGHT = 56;

export default function TransactionsTable({
  transactions,
  wallets,
  categories,
  currency,
  filters,
  defaultDateFrom,
  defaultDateTo,
  attachmentUrls,
  custodyLabelsByTx = {},
  onFiltersChange,
  onDelete,
  onEdit,
}: {
  transactions: OfflineTransaction[];
  wallets: Wallet[];
  categories: Category[];
  currency: string;
  filters: TransactionFilters;
  defaultDateFrom: string;
  defaultDateTo: string;
  attachmentUrls: Record<string, string>;
  custodyLabelsByTx?: Record<string, string>;
  onFiltersChange: (filters: TransactionFilters) => void;
  onDelete: (ids: string[]) => void;
  onEdit: (transaction: OfflineTransaction) => void;
}) {
  const t = useTranslations();
  const [showFilters, setShowFilters] = useState(() => readExpensesShowFilters());
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);
  const categoryMessages = {
    typeIncome: t("expenses.typeIncome"),
    typeTransfer: t("wallets.transferTransaction"),
    typeCustody: t("custody.typeBadge"),
    noCategory: t("expenses.noCategory"),
  };
  const filterLabels = {
    searchPlaceholder: t("expenses.searchPlaceholder"),
    searchLabel: t("expenses.searchLabel"),
    showFilters: t("expenses.showFilters"),
    hideFilters: t("expenses.hideFilters"),
    filtersReset: t("expenses.filtersReset"),
    dateFrom: t("expenses.dateFrom"),
    dateTo: t("expenses.dateTo"),
    tableCategory: t("expenses.tableCategory"),
    allCategories: t("expenses.allCategories"),
    tableType: t("expenses.tableType"),
    typeAll: t("expenses.typeAll"),
    typeExpense: t("expenses.typeExpense"),
    typeIncome: t("expenses.typeIncome"),
    typeTransfer: t("expenses.typeTransfer"),
    typeCustody: t("custody.typeBadge"),
    tableWallet: t("expenses.tableWallet"),
    allWallets: t("expenses.allWallets"),
    type: t("expenses.type"),
  };
  const groupedTransactions = useMemo(
    () => groupIdenticalTransactions(transactions),
    [transactions],
  );
  const shouldVirtualize = groupedTransactions.length > VIRTUALIZE_AFTER;
  const virtualWindow = useMemo(
    () =>
      shouldVirtualize
        ? getVirtualWindow({
            scrollTop,
            viewportHeight,
            itemCount: groupedTransactions.length,
            itemHeight: VIRTUAL_ROW_HEIGHT,
            overscan: 8,
          })
        : {
            start: 0,
            end: groupedTransactions.length,
            offsetTop: 0,
            totalHeight: groupedTransactions.length * VIRTUAL_ROW_HEIGHT,
          },
    [groupedTransactions.length, scrollTop, shouldVirtualize, viewportHeight],
  );
  const visibleTransactions = shouldVirtualize
    ? groupedTransactions.slice(virtualWindow.start, virtualWindow.end)
    : groupedTransactions;

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || !shouldVirtualize) {
      return;
    }

    function measure() {
      if (!scrollRef.current) return;
      setViewportHeight(scrollRef.current.clientHeight);
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldVirtualize]);

  function resetFilters() {
    onFiltersChange({
      search: "",
      dateFrom: defaultDateFrom,
      dateTo: defaultDateTo,
      categoryId: "",
      walletId: "",
      type: "all",
    });
  }

  return (
    <div className="mt-3 space-y-3">
      <TransactionsTableFilterBar
        filters={filters}
        onFiltersChange={onFiltersChange}
        categories={categories}
        wallets={wallets}
        showFilters={showFilters}
        onToggleShowFilters={() => {
          const next = !showFilters;
          setShowFilters(next);
          writeExpensesShowFilters(next);
        }}
        onResetFilters={resetFilters}
        labels={filterLabels}
      />

      {showFilters ? (
        <TransactionsTableMobileFilters
          filters={filters}
          onFiltersChange={onFiltersChange}
          categories={categories}
          wallets={wallets}
          labels={filterLabels}
        />
      ) : null}

      <div
        ref={scrollRef}
        onScroll={
          shouldVirtualize
            ? (event) => setScrollTop(event.currentTarget.scrollTop)
            : undefined
        }
        className={`rounded-2xl border border-slate-100 md:overflow-x-auto ${
          shouldVirtualize ? "max-h-[70vh] overflow-y-auto" : ""
        }`}
      >
        <table className="stack-table w-full border-collapse text-sm md:table-fixed">
          <colgroup className="hidden md:table-column-group">
            <col className="w-[15%]" />
            <col className="w-[22%]" />
            <col className="w-[11%]" />
            <col className="w-[18%]" />
            <col className="w-[14%]" />
            <col className="w-[20%]" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableDate")}
                {showFilters ? (
                  <TransactionsTableDesktopDateFilters
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                    labels={filterLabels}
                  />
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableCategory")}
                {showFilters ? (
                  <TransactionsTableDesktopCategoryFilter
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                    categories={categories}
                    wallets={wallets}
                    labels={filterLabels}
                  />
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableType")}
                {showFilters ? (
                  <TransactionsTableDesktopTypeFilter
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                    labels={filterLabels}
                  />
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableWallet")}
                {showFilters ? (
                  <TransactionsTableDesktopWalletFilter
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                    categories={categories}
                    wallets={wallets}
                    labels={filterLabels}
                  />
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableAmount")}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableAction")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white md:divide-y">
            {groupedTransactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-sm text-slate-500">
                  {t("expenses.noResults")}
                </td>
              </tr>
            ) : (
              <>
                {shouldVirtualize && virtualWindow.offsetTop > 0 ? (
                  <tr aria-hidden className="pointer-events-none">
                    <td
                      colSpan={6}
                      style={{ height: virtualWindow.offsetTop, padding: 0, border: 0 }}
                    />
                  </tr>
                ) : null}
                {visibleTransactions.map((transaction) => (
                  <TransactionTableRow
                    key={transaction.groupIds.join("-")}
                    transaction={transaction}
                    wallets={wallets}
                    categories={categories}
                    currency={currency}
                    attachmentUrls={attachmentUrls}
                    custodyLabelsByTx={custodyLabelsByTx}
                    categoryMessages={categoryMessages}
                    shouldVirtualize={shouldVirtualize}
                    virtualRowHeight={VIRTUAL_ROW_HEIGHT}
                    onEdit={() => onEdit(transaction)}
                    onDelete={() => onDelete(transaction.groupIds)}
                  />
                ))}
                {shouldVirtualize ? (
                  <tr aria-hidden className="pointer-events-none">
                    <td
                      colSpan={6}
                      style={{
                        height: Math.max(
                          0,
                          virtualWindow.totalHeight -
                            virtualWindow.offsetTop -
                            visibleTransactions.length * VIRTUAL_ROW_HEIGHT,
                        ),
                        padding: 0,
                        border: 0,
                      }}
                    />
                  </tr>
                ) : null}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}