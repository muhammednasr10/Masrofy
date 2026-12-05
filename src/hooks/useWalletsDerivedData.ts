"use client";

import { useMemo } from "react";
import type { CustodyAllocation } from "@/lib/custody/balance";
import type { Investment, Transaction, Wallet, WalletReconciliation } from "@/lib/types/database";
import {
  buildWalletDisplayRows,
  buildWalletTableRows,
  getLatestReconciliationsByWallet,
  getOperationalWallets,
  getParentWallets,
  getReconcilableWallets,
  getTransferableWallets,
  summarizePortfolioWealth,
} from "@/lib/wallets";

export function useWalletsDerivedData(
  wallets: Wallet[],
  transactions: Transaction[],
  investments: Investment[],
  reconciliations: WalletReconciliation[],
  editingWalletId: string | null,
  custodyAllocations: CustodyAllocation[] = [],
) {
  const operationalWallets = useMemo(() => getOperationalWallets(wallets), [wallets]);
  const defaultWalletId = useMemo(
    () =>
      operationalWallets.find((wallet) => wallet.is_default)?.id ??
      operationalWallets[0]?.id ??
      "",
    [operationalWallets],
  );

  const walletSortContext = useMemo(
    () => ({ transactions, investments }),
    [transactions, investments],
  );

  const walletRows = useMemo(
    () => buildWalletDisplayRows(operationalWallets),
    [operationalWallets],
  );
  const tableRows = useMemo(
    () => buildWalletTableRows(operationalWallets, walletSortContext),
    [operationalWallets, walletSortContext],
  );
  const parentWallets = useMemo(
    () => getParentWallets(operationalWallets),
    [operationalWallets],
  );
  const reconcilableWalletIds = useMemo(
    () => new Set(getReconcilableWallets(operationalWallets).map((wallet) => wallet.id)),
    [operationalWallets],
  );
  const latestReconciliations = useMemo(
    () => getLatestReconciliationsByWallet(reconciliations),
    [reconciliations],
  );
  const portfolioSummary = useMemo(
    () =>
      summarizePortfolioWealth(
        operationalWallets,
        transactions,
        investments,
        custodyAllocations,
      ),
    [custodyAllocations, operationalWallets, transactions, investments],
  );
  const takenInvestmentIds = useMemo(
    () =>
      new Set(
        wallets
          .filter((wallet) => wallet.investment_id && wallet.id !== editingWalletId)
          .map((wallet) => wallet.investment_id as string),
      ),
    [wallets, editingWalletId],
  );
  const transferableWallets = useMemo(() => getTransferableWallets(wallets), [wallets]);
  const transferableWalletIds = useMemo(
    () => transferableWallets.map((wallet) => wallet.id),
    [transferableWallets],
  );

  return {
    defaultWalletId,
    walletRows,
    tableRows,
    parentWallets,
    reconcilableWalletIds,
    latestReconciliations,
    portfolioSummary,
    takenInvestmentIds,
    transferableWallets,
    transferableWalletIds,
  };
}
