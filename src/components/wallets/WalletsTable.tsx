"use client";

import { useMemo, useState } from "react";
import EmptyState from "@/components/ui/EmptyState";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import WalletDetailModal from "@/components/wallets/WalletDetailModal";
import WalletListItem from "@/components/wallets/WalletListItem";
import WalletParentCard from "@/components/wallets/WalletParentCard";
import { useSelectedMonth } from "@/components/month/SelectedMonthProvider";
import type { CustodyAllocation } from "@/lib/custody/balance";
import type { Investment, Transaction, Wallet, WalletReconciliation } from "@/lib/types/database";
import type { WalletDisplayRow } from "@/lib/wallets/hierarchy";
import { getVisibleWalletTableRows } from "@/lib/wallets";
import { getWalletParentId } from "@/lib/wallets/normalize";
import type { WalletsView } from "@/lib/wallets/view-prefs";

type WalletsTableProps = {
  view: WalletsView;
  rows: WalletDisplayRow[];
  wallets: Wallet[];
  transactions: Transaction[];
  monthTransactions: Transaction[];
  monthStartDay: number;
  investments?: Investment[];
  currency: string;
  custodyAllocations?: CustodyAllocation[];
  reconcilableWalletIds: Set<string>;
  latestReconciliations: Map<string, WalletReconciliation>;
  onAddSubWallet: (parentWalletId: string) => void;
  onInventoryWallet: (walletId: string) => void;
  onEditWallet: (wallet: Wallet) => void;
  onDeleteWallet: (walletId: string) => void;
  onSetDefault: (walletId: string) => void;
};

export default function WalletsTable({
  view,
  rows,
  wallets,
  transactions,
  monthTransactions,
  monthStartDay,
  investments = [],
  currency,
  custodyAllocations = [],
  reconcilableWalletIds,
  latestReconciliations,
  onAddSubWallet,
  onInventoryWallet,
  onEditWallet,
  onDeleteWallet,
  onSetDefault,
}: WalletsTableProps) {
  const t = useTranslations();
  const { month, referenceDate } = useSelectedMonth();
  const monthLabel = month.label;
  const [expandedParents, setExpandedParents] = useState<Set<string>>(() => new Set());
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);

  const parentRows = useMemo(
    () => rows.filter((row) => getWalletParentId(row.wallet) === null),
    [rows],
  );

  const visibleListRows = useMemo(
    () => getVisibleWalletTableRows(rows, expandedParents),
    [expandedParents, rows],
  );

  const selectedRow = useMemo(
    () => (selectedWalletId ? rows.find((row) => row.wallet.id === selectedWalletId) : undefined),
    [rows, selectedWalletId],
  );

  function toggleParent(parentId: string) {
    setExpandedParents((current) => {
      const next = new Set(current);
      if (next.has(parentId)) {
        next.delete(parentId);
      } else {
        next.add(parentId);
      }
      return next;
    });
  }

  function handleAddSubWallet(parentWalletId: string) {
    setExpandedParents((current) => new Set(current).add(parentWalletId));
    onAddSubWallet(parentWalletId);
  }

  if (rows.length === 0) {
    return <EmptyState message={t("wallets.empty")} className="mt-6 py-8" />;
  }

  return (
    <>
      {view === "cards" ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {parentRows.map((row) => (
            <WalletParentCard
              key={row.wallet.id}
              wallet={row.wallet}
              wallets={wallets}
              transactions={transactions}
              investments={investments}
              currency={currency}
              custodyAllocations={custodyAllocations}
              onOpenDetails={setSelectedWalletId}
              onSetDefault={onSetDefault}
            />
          ))}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-100">
          <table className="w-full table-fixed text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-slate-500">
                <th className="px-3 py-2 text-start font-medium">{t("wallets.walletColumn")}</th>
                <th className="w-32 px-3 py-2 text-end font-medium sm:w-40">
                  {t("wallets.balanceLabel")}
                </th>
                <th className="w-12 px-2 py-2 text-end font-medium">
                  <span className="sr-only">{t("wallets.defaultWallet")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleListRows.map((row) => (
                <WalletListItem
                  key={row.wallet.id}
                  row={row}
                  wallets={wallets}
                  transactions={transactions}
                  investments={investments}
                  currency={currency}
                  custodyAllocations={custodyAllocations}
                  expandedParents={expandedParents}
                  onToggleExpand={toggleParent}
                  onOpenDetails={setSelectedWalletId}
                  onSetDefault={onSetDefault}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedRow ? (
        <WalletDetailModal
          wallet={selectedRow.wallet}
          wallets={wallets}
          transactions={transactions}
          monthTransactions={monthTransactions}
          monthLabel={monthLabel}
          monthStartDay={monthStartDay}
          referenceDate={referenceDate}
          investments={investments}
          currency={currency}
          hasChildren={selectedRow.hasChildren}
          isReconcilable={reconcilableWalletIds.has(selectedRow.wallet.id)}
          lastReconciliation={latestReconciliations.get(selectedRow.wallet.id)}
          onClose={() => setSelectedWalletId(null)}
          onAddSubWallet={handleAddSubWallet}
          onInventoryWallet={onInventoryWallet}
          onEditWallet={onEditWallet}
          onDeleteWallet={onDeleteWallet}
        />
      ) : null}
    </>
  );
}
