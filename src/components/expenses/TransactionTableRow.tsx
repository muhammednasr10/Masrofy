import TransactionRowActions from "@/components/expenses/TransactionRowActions";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { resolveCustodyLabelForGroup } from "@/lib/custody/transaction-labels";
import type { GroupedTransactionRow } from "@/lib/expenses/group-transactions";
import { getTransactionCategoryColumns } from "@/lib/expenses/transaction-display";
import { getWalletLabel } from "@/lib/expenses/transaction-wallet-label";
import type { Category, Wallet } from "@/lib/types/database";

export default function TransactionTableRow({
  transaction,
  wallets,
  categories,
  currency,
  attachmentUrls,
  custodyLabelsByTx,
  categoryMessages,
  shouldVirtualize,
  virtualRowHeight,
  onEdit,
  onDelete,
}: {
  transaction: GroupedTransactionRow;
  wallets: Wallet[];
  categories: Category[];
  currency: string;
  attachmentUrls: Record<string, string>;
  custodyLabelsByTx: Record<string, string>;
  categoryMessages: {
    typeIncome: string;
    typeTransfer: string;
    typeCustody: string;
    noCategory: string;
  };
  shouldVirtualize: boolean;
  virtualRowHeight: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations();
  const { formatCurrency, formatDate } = useFormat();

  const walletLabel = getWalletLabel(
    wallets,
    transaction,
    t("expenses.noWallet"),
    t("expenses.transferArrow"),
  );
  const custodyLabel = resolveCustodyLabelForGroup(transaction.groupIds, custodyLabelsByTx);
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
  const isTransferPair = transaction.type === "transfer" && Boolean(transaction.transferPair);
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
      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80 md:border-0"
      style={
        shouldVirtualize
          ? { contentVisibility: "auto", containIntrinsicSize: `${virtualRowHeight}px` }
          : undefined
      }
    >
      <td data-span className="px-0 py-0 text-slate-700 md:truncate md:px-1.5 md:py-1.5">
        <div className="flex items-start justify-between gap-3 md:block">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 md:font-normal md:text-slate-700">
              {formatDate(transaction.transaction_date)}
            </p>
            <p className="mt-1 text-base font-semibold text-slate-900 md:hidden">{mainLabel}</p>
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
          <span className="mt-0.5 block truncate text-[11px] text-slate-500">{subLabel}</span>
        ) : null}
      </td>
      <td data-label={t("expenses.tableType")} className="px-0 py-0 md:px-1.5 md:py-1.5">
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
          <span className="mt-0.5 block truncate text-[11px] text-amber-700">{custodyLabel}</span>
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
        <TransactionRowActions
          canEdit={canEdit}
          canDelete={canDelete}
          hasNote={hasNote}
          note={note || null}
          hasAttachment={hasAttachment}
          attachmentUrl={attachmentUrl}
          noteLabel={hasNote ? t("expenses.tableNote") : t("expenses.noNote")}
          attachmentLabel={
            hasAttachment ? t("expenses.viewAttachment") : t("expenses.noAttachment")
          }
          editLabel={t("common.edit")}
          deleteLabel={t("common.delete")}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </td>
    </tr>
  );
}