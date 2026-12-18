import type { Investment, Transaction, Wallet, WalletReconciliation } from "@/lib/types/database";
import {
  getWalletCustodyTotal,
  getWalletPersonalAvailable,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import { roundMoney } from "@/lib/utils/money";
import {
  calculateWalletBalance,
  getCreditAvailable,
  getCreditOwed,
  isCreditWallet,
} from "@/lib/wallets/balance";
import {
  buildWalletDisplayRows,
  getAggregatedSubWalletSummary,
  getWalletDescendantIds,
  type ParentWalletBalanceSummary,
  walletHasChildren,
} from "@/lib/wallets/hierarchy";
import { getOperationalWallets, isInvestmentWallet } from "@/lib/wallets/investment-link";
import { getWalletParentId, normalizeWallets } from "@/lib/wallets/normalize";

export function getRecordedBalanceLabelKey(wallet: Wallet) {
  if (isInvestmentWallet(wallet)) {
    return "wallets.labelRecordedInvestment";
  }

  return isCreditWallet(wallet) ? "wallets.labelRecordedCredit" : "wallets.labelRecordedBalance";
}

export function getActualBalanceLabelKey(wallet: Wallet) {
  if (isInvestmentWallet(wallet)) {
    return "wallets.labelActualInvestment";
  }

  return isCreditWallet(wallet) ? "wallets.labelActualCredit" : "wallets.labelActualBalance";
}

export function getReconcilableWallets(wallets: Wallet[]) {
  return wallets.filter(
    (wallet) => !walletHasChildren(wallet.id, wallets) && !isInvestmentWallet(wallet),
  );
}

export function getReconcilableWalletsForFocus(wallets: Wallet[], focusWalletId: string | null) {
  const reconcilableWallets = getReconcilableWallets(wallets);

  if (!focusWalletId) {
    return reconcilableWallets;
  }

  if (walletHasChildren(focusWalletId, wallets)) {
    const descendantIds = new Set(getWalletDescendantIds(focusWalletId, wallets));
    return reconcilableWallets.filter((wallet) => descendantIds.has(wallet.id));
  }

  return reconcilableWallets.filter((wallet) => wallet.id === focusWalletId);
}

export function buildInventoryDisplayRows(wallets: Wallet[], focusWalletId: string | null = null) {
  const reconcilableIds = new Set(
    getReconcilableWalletsForFocus(wallets, focusWalletId).map((wallet) => wallet.id),
  );
  const allowedIds = focusWalletId
    ? new Set([focusWalletId, ...getWalletDescendantIds(focusWalletId, wallets)])
    : null;

  const parentNameById = new Map(wallets.map((wallet) => [wallet.id, wallet.name]));
  const rows = buildWalletDisplayRows(wallets)
    .filter((row) => (allowedIds ? allowedIds.has(row.wallet.id) : true))
    .map((row) => ({
      ...row,
      editable: reconcilableIds.has(row.wallet.id),
      parentName: parentNameById.get(getWalletParentId(row.wallet) ?? "") ?? null,
    }));

  const seenIds = new Set(rows.map((row) => row.wallet.id));

  for (const wallet of getOperationalWallets(wallets)) {
    if (seenIds.has(wallet.id) || (allowedIds && !allowedIds.has(wallet.id))) {
      continue;
    }

    rows.push({
      wallet,
      depth: getWalletParentId(wallet) ? 1 : 0,
      editable: reconcilableIds.has(wallet.id),
      parentName: parentNameById.get(getWalletParentId(wallet) ?? "") ?? null,
    });
  }

  return rows;
}

export function buildReconciliationPreview(
  wallet: Wallet,
  transactions: Transaction[],
  actualBalance: number,
  investments: Investment[] = [],
) {
  const recordedBalance = calculateWalletBalance(wallet, transactions, investments);
  const roundedActual = roundMoney(actualBalance);
  const difference = roundMoney(roundedActual - recordedBalance);

  return {
    recordedBalance,
    actualBalance: roundedActual,
    difference,
    isMatched: Math.abs(difference) < 0.005,
  };
}

export function getReconciliationWealthDelta(wallet: Pick<Wallet, "card_kind">, difference: number) {
  return isCreditWallet(wallet) ? -difference : difference;
}

export function getInventoryNetAdjustment(
  previews: Array<{ wallet: Pick<Wallet, "card_kind">; difference: number }>,
) {
  return previews.reduce(
    (total, preview) => total + getReconciliationWealthDelta(preview.wallet, preview.difference),
    0,
  );
}

export function getLatestReconciliationsByWallet(reconciliations: WalletReconciliation[]) {
  const latest = new Map<string, WalletReconciliation>();

  for (const reconciliation of reconciliations) {
    if (!latest.has(reconciliation.wallet_id)) {
      latest.set(reconciliation.wallet_id, reconciliation);
    }
  }

  return latest;
}

export function summarizePortfolioWealth(
  wallets: Wallet[],
  transactions: Transaction[],
  investments: Investment[] = [],
  allocations: CustodyAllocation[] = [],
): ParentWalletBalanceSummary {
  const creditNotes: ParentWalletBalanceSummary["creditNotes"] = [];
  let liquidTotal = 0;
  let investmentTotal = 0;
  let custodyTotal = 0;
  let parentOwnBalance = 0;

  for (const wallet of getOperationalWallets(normalizeWallets(wallets))) {
    const parentId = getWalletParentId(wallet);

    if (parentId && walletHasChildren(parentId, wallets)) {
      continue;
    }

    if (walletHasChildren(wallet.id, wallets)) {
      const summary = getAggregatedSubWalletSummary(
        wallet.id,
        wallets,
        transactions,
        investments,
        allocations,
      );
      liquidTotal += summary.liquidTotal;
      investmentTotal += summary.investmentTotal;
      custodyTotal += summary.custodyTotal;
      parentOwnBalance += summary.parentOwnBalance;
      creditNotes.push(...summary.creditNotes);
      continue;
    }

    if (isCreditWallet(wallet)) {
      creditNotes.push({
        walletName: wallet.name,
        owed: getCreditOwed(wallet, transactions),
        available: getCreditAvailable(wallet, transactions),
        limit: wallet.credit_limit != null ? Number(wallet.credit_limit) : null,
      });
      continue;
    }

    liquidTotal += calculateWalletBalance(wallet, transactions, investments);
    custodyTotal += getWalletCustodyTotal(wallet.id, allocations);
  }

  const creditTotal = creditNotes.reduce((total, note) => total + note.owed, 0);
  custodyTotal = roundMoney(custodyTotal);

  return {
    liquidTotal,
    investmentTotal,
    creditTotal,
    assetTotal: liquidTotal + investmentTotal,
    custodyTotal,
    personalAvailable: getWalletPersonalAvailable(liquidTotal, custodyTotal),
    parentOwnBalance,
    creditNotes,
  };
}

export function summarizeWalletBalances(
  wallets: Wallet[],
  transactions: Transaction[],
  investments: Investment[] = [],
) {
  const rows = buildWalletDisplayRows(wallets);
  const portfolio = summarizePortfolioWealth(wallets, transactions, investments);
  const balances = rows.map(({ wallet, depth }) => ({
    wallet,
    depth,
    balance: calculateWalletBalance(wallet, transactions, investments),
    creditAvailable: getCreditAvailable(wallet, transactions),
  }));

  return {
    balances,
    totalBalance: portfolio.assetTotal,
    creditNotes: portfolio.creditNotes,
  };
}
