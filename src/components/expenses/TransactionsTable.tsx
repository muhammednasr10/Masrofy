"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CategorySearchSelect from "@/components/categories/CategorySearchSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import IconActionButton from "@/components/ui/IconActionButton";
import WalletSelect from "@/components/wallets/WalletSelect";
import { useFormat } from "@/hooks/useFormat";
import { getTransactionWalletDisplay } from "@/lib/expenses/display";
import type { TransactionFilters } from "@/lib/expenses/filters";
import { groupIdenticalTransactions } from "@/lib/expenses/group-transactions";
import {
  readExpensesShowFilters,
  writeExpensesShowFilters,
} from "@/lib/expenses/log-disclosure";
import { getTransactionCategoryColumns } from "@/lib/expenses/transaction-display";
import { resolveCustodyLabelForGroup } from "@/lib/custody/transaction-labels";
import type { OfflineTransaction } from "@/lib/offline/types";
import type { Category, Wallet } from "@/lib/types/database";
import { getVirtualWindow } from "@/lib/ui/virtual-window";

const VIRTUALIZE_AFTER = 60;
const VIRTUAL_ROW_HEIGHT = 56;

function getWalletLabel(
  wallets: Wallet[],
  transaction: OfflineTransaction & {
    transferPair?: {
      fromWalletLabel: string;
      toWalletLabel: string;
    };
  },
  noWalletLabel: string,
  transferArrowLabel: string,
) {
  if (transaction.transferPair) {
    return `${transaction.transferPair.fromWalletLabel} ${transferArrowLabel} ${transaction.transferPair.toWalletLabel}`;
  }

  const walletDisplay = getTransactionWalletDisplay(wallets, transaction.wallet_id);

  if (!walletDisplay) {
    return `${transaction.wallets?.icon ?? ""} ${transaction.wallets?.name ?? noWalletLabel}`.trim();
  }

  return `${walletDisplay.wallet.icon} ${walletDisplay.wallet.name}`;
}

function MetaIcon({
  icon,
  label,
  active,
  detail,
  href,
}: {
  icon: string;
  label: string;
  active: boolean;
  detail?: string | null;
  href?: string;
}) {
  const title = active && detail ? detail : label;
  const className = `relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm transition ${
    active
      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
      : "bg-slate-50 text-slate-300"
  }`;
  const badge = active ? (
    <span
      className="absolute end-0 top-0 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white"
      aria-hidden
    />
  ) : null;

  if (href && active) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={className}
        aria-label={label}
        title={title}
      >
        <span aria-hidden>{icon}</span>
        {badge}
      </a>
    );
  }

  return (
    <span className={className} aria-label={label} title={title}>
      <span aria-hidden>{icon}</span>
      {badge}
    </span>
  );
}

function TransactionActions({
  canEdit,
  canDelete,
  hasNote,
  note,
  hasAttachment,
  attachmentUrl,
  noteLabel,
  attachmentLabel,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  canEdit: boolean;
  canDelete: boolean;
  hasNote: boolean;
  note: string | null;
  hasAttachment: boolean;
  attachmentUrl?: string;
  noteLabel: string;
  attachmentLabel: string;
  editLabel: string;
  deleteLabel: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="inline-flex flex-nowrap items-center justify-end gap-1">
      <MetaIcon icon="📝" label={noteLabel} active={hasNote} detail={note} />
      <MetaIcon
        icon="📎"
        label={attachmentLabel}
        active={hasAttachment}
        href={attachmentUrl}
      />
      {canEdit ? (
        <IconActionButton icon="✏️" label={editLabel} onClick={onEdit} tone="slate" />
      ) : (
        <span className="inline-block h-8 w-8 shrink-0" aria-hidden />
      )}
      {canDelete ? (
        <IconActionButton icon="🗑️" label={deleteLabel} onClick={onDelete} tone="red" />
      ) : (
        <span className="inline-block h-8 w-8 shrink-0" aria-hidden />
      )}
    </div>
  );
}

const filterClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-700 outline-none focus:border-emerald-500";

const desktopFilterClass =
  "mt-1 w-full rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-normal text-slate-700 outline-none focus:border-emerald-500 md:text-xs";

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
  const { formatCurrency, formatDate } = useFormat();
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
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={filters.search}
          onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
          placeholder={t("expenses.searchPlaceholder")}
          aria-label={t("expenses.searchLabel")}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
        />
        <button
          type="button"
          onClick={() => {
            const next = !showFilters;
            setShowFilters(next);
            writeExpensesShowFilters(next);
          }}
          className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:text-sm"
        >
          {showFilters ? t("expenses.hideFilters") : t("expenses.showFilters")}
        </button>
        {showFilters ? (
          <button
            type="button"
            onClick={resetFilters}
            className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 sm:text-sm"
          >
            {t("expenses.filtersReset")}
          </button>
        ) : null}
      </div>

      {showFilters ? (
      <div className="grid gap-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 md:hidden">
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-500">{t("expenses.dateFrom")}</span>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(event) =>
                onFiltersChange({ ...filters, dateFrom: event.target.value })
              }
              className={filterClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-500">{t("expenses.dateTo")}</span>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(event) => onFiltersChange({ ...filters, dateTo: event.target.value })}
              className={filterClass}
            />
          </label>
        </div>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-500">{t("expenses.tableCategory")}</span>
          <CategorySearchSelect
            categories={categories}
            value={filters.categoryId}
            onChange={(categoryId) => onFiltersChange({ ...filters, categoryId })}
            allowEmpty
            emptyLabel={t("expenses.allCategories")}
            className={filterClass}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-500">{t("expenses.tableType")}</span>
            <select
              value={filters.type}
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  type: event.target.value as TransactionFilters["type"],
                })
              }
              className={filterClass}
            >
              <option value="all">{t("expenses.typeAll")}</option>
              <option value="expense">{t("expenses.typeExpense")}</option>
              <option value="income">{t("expenses.typeIncome")}</option>
              <option value="transfer">{t("expenses.typeTransfer")}</option>
              <option value="custody">{t("custody.typeBadge")}</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-500">{t("expenses.tableWallet")}</span>
            <WalletSelect
              wallets={wallets}
              value={filters.walletId}
              onChange={(walletId) => onFiltersChange({ ...filters, walletId })}
              allowEmpty
              emptyLabel={t("expenses.allWallets")}
              className={filterClass}
            />
          </label>
        </div>
      </div>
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
                <div className="mt-1 hidden space-y-1 md:block">
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(event) =>
                      onFiltersChange({ ...filters, dateFrom: event.target.value })
                    }
                    aria-label={t("expenses.dateFrom")}
                    className={`${desktopFilterClass} mt-0`}
                  />
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(event) =>
                      onFiltersChange({ ...filters, dateTo: event.target.value })
                    }
                    aria-label={t("expenses.dateTo")}
                    className={`${desktopFilterClass} mt-0`}
                  />
                </div>
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableCategory")}
                {showFilters ? (
                <div className="mt-1 hidden md:block">
                  <CategorySearchSelect
                    categories={categories}
                    value={filters.categoryId}
                    onChange={(categoryId) => onFiltersChange({ ...filters, categoryId })}
                    allowEmpty
                    emptyLabel={t("expenses.allCategories")}
                    className={desktopFilterClass}
                  />
                </div>
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableType")}
                {showFilters ? (
                <select
                  value={filters.type}
                  onChange={(event) =>
                    onFiltersChange({
                      ...filters,
                      type: event.target.value as TransactionFilters["type"],
                    })
                  }
                  aria-label={t("expenses.type")}
                  className={`hidden ${desktopFilterClass} md:block`}
                >
                  <option value="all">{t("expenses.typeAll")}</option>
                  <option value="expense">{t("expenses.typeExpense")}</option>
                  <option value="income">{t("expenses.typeIncome")}</option>
                  <option value="transfer">{t("expenses.typeTransfer")}</option>
                  <option value="custody">{t("custody.typeBadge")}</option>
                </select>
                ) : null}
              </th>
              <th className="px-1.5 py-2 text-start align-top font-medium">
                {t("expenses.tableWallet")}
                {showFilters ? (
                <div className="mt-1 hidden md:block">
                  <WalletSelect
                    wallets={wallets}
                    value={filters.walletId}
                    onChange={(walletId) => onFiltersChange({ ...filters, walletId })}
                    allowEmpty
                    emptyLabel={t("expenses.allWallets")}
                    className={desktopFilterClass}
                  />
                </div>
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
              {visibleTransactions.map((transaction) => {
                const walletLabel = getWalletLabel(
                  wallets,
                  transaction,
                  t("expenses.noWallet"),
                  t("expenses.transferArrow"),
                );
                const custodyLabel = resolveCustodyLabelForGroup(
                  transaction.groupIds,
                  custodyLabelsByTx,
                );
                const { mainLabel, subLabel } = getTransactionCategoryColumns(
                  transaction,
                  categories,
                  categoryMessages,
                );
                const canEdit =
                  transaction.groupCount === 1 &&
                  transaction.type !== "transfer" &&
                  transaction.type !== "custody" &&
                  !transaction.offlinePending;
                const canDelete = canEdit;
                const note = transaction.note?.trim() || "";
                const hasNote = note.length > 0;
                const attachmentUrl = transaction.groupIds
                  .map((id) => attachmentUrls[id])
                  .find(Boolean);
                const hasAttachment = Boolean(attachmentUrl);
                const isTransferPair =
                  transaction.type === "transfer" && Boolean(transaction.transferPair);
                const isOutflow =
                  !isTransferPair &&
                  (transaction.type === "expense" ||
                    (transaction.type === "custody" && transaction.transfer_role === "out") ||
                    (transaction.type === "transfer" && transaction.transfer_role === "out"));
                const amountText = isTransferPair
                  ? formatCurrency(Number(transaction.amount), currency)
                  : `${isOutflow ? "-" : "+"}${formatCurrency(Number(transaction.amount), currency)}`;
                const typeBadge =
                  transaction.type === "expense"
                    ? { label: t("expenses.typeExpense"), className: "bg-red-50 text-red-700" }
                    : transaction.type === "income"
                      ? { label: t("expenses.typeIncome"), className: "bg-emerald-50 text-emerald-700" }
                      : transaction.type === "custody"
                        ? {
                            label:
                              transaction.transfer_role === "out"
                                ? t("custody.typeBadgeOut")
                                : t("custody.typeBadgeIn"),
                            className: "bg-sky-50 text-sky-800",
                          }
                        : {
                            label: t("expenses.typeTransfer"),
                            className: "bg-indigo-50 text-indigo-700",
                          };

                return (
                  <tr
                    key={transaction.groupIds.join("-")}
                    className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80 md:border-0"
                    style={
                      shouldVirtualize
                        ? { contentVisibility: "auto", containIntrinsicSize: `${VIRTUAL_ROW_HEIGHT}px` }
                        : undefined
                    }
                  >
                    <td
                      data-span
                      className="px-0 py-0 text-slate-700 md:truncate md:px-1.5 md:py-1.5"
                    >
                      <div className="flex items-start justify-between gap-3 md:block">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 md:font-normal md:text-slate-700">
                            {formatDate(transaction.transaction_date)}
                          </p>
                          <p className="mt-1 text-base font-semibold text-slate-900 md:hidden">
                            {mainLabel}
                          </p>
                          {subLabel && subLabel !== "—" ? (
                            <p className="mt-0.5 text-xs text-slate-500 md:hidden">{subLabel}</p>
                          ) : null}
                        </div>
                        <p
                          className={`shrink-0 text-base font-semibold md:hidden ${
                            isTransferPair
                              ? "text-indigo-700"
                              : isOutflow
                                ? "text-red-600"
                                : "text-emerald-600"
                          }`}
                        >
                          {amountText}
                          {!isTransferPair && transaction.groupCount > 1 ? (
                            <span className="ms-1 text-xs font-medium text-slate-400">
                              ×{transaction.groupCount}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </td>
                    <td
                      data-label={t("expenses.tableCategory")}
                      className="max-md:!hidden px-1.5 py-1.5 text-slate-900 md:table-cell"
                    >
                      <span className="block truncate">{mainLabel}</span>
                      {subLabel && subLabel !== "—" ? (
                        <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                          {subLabel}
                        </span>
                      ) : null}
                    </td>
                    <td
                      data-label={t("expenses.tableType")}
                      className="px-0 py-0 md:px-1.5 md:py-1.5"
                    >
                      <span
                        className={`inline-flex max-w-full truncate rounded-full px-2 py-0.5 text-xs font-medium ${typeBadge.className}`}
                      >
                        {typeBadge.label}
                      </span>
                      {transaction.offlinePending ? (
                        <span className="mt-1 block truncate rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          {t("expenses.offlinePending")}
                        </span>
                      ) : null}
                    </td>
                    <td
                      data-label={t("expenses.tableWallet")}
                      className="px-0 py-0 text-slate-600 md:truncate md:px-1.5 md:py-1.5"
                      title={custodyLabel ? `${walletLabel} — ${custodyLabel}` : walletLabel}
                    >
                      <span className="block text-sm md:text-inherit">{walletLabel}</span>
                      {custodyLabel ? (
                        <span className="mt-0.5 block truncate text-[11px] text-amber-700">
                          {custodyLabel}
                        </span>
                      ) : null}
                    </td>
                    <td
                      data-label={t("expenses.tableAmount")}
                      className={`max-md:!hidden font-semibold md:table-cell md:truncate md:px-1.5 md:py-1.5 ${
                        isTransferPair
                          ? "text-indigo-700"
                          : isOutflow
                            ? "text-red-600"
                            : "text-emerald-600"
                      }`}
                      title={
                        !isTransferPair && transaction.groupCount > 1
                          ? t("expenses.groupedCount", { count: transaction.groupCount })
                          : undefined
                      }
                    >
                      {amountText}
                      {!isTransferPair && transaction.groupCount > 1 ? (
                        <span className="ms-1 text-[11px] font-medium text-slate-400">
                          ×{transaction.groupCount}
                        </span>
                      ) : null}
                    </td>
                    <td
                      data-label={t("expenses.tableAction")}
                      className="px-0 py-0 md:w-[1%] md:whitespace-nowrap md:px-1 md:py-1"
                    >
                      <TransactionActions
                        canEdit={canEdit}
                        canDelete={canDelete}
                        hasNote={hasNote}
                        note={note || null}
                        hasAttachment={hasAttachment}
                        attachmentUrl={attachmentUrl}
                        noteLabel={hasNote ? t("expenses.tableNote") : t("expenses.noNote")}
                        attachmentLabel={
                          hasAttachment
                            ? t("expenses.viewAttachment")
                            : t("expenses.noAttachment")
                        }
                        editLabel={t("common.edit")}
                        deleteLabel={t("common.delete")}
                        onEdit={() => onEdit(transaction)}
                        onDelete={() => onDelete(transaction.groupIds)}
                      />
                    </td>
                  </tr>
                );
              })}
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
