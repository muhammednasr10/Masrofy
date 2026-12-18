import { getWalletCustodyTotal, type CustodyAllocation } from "@/lib/custody/balance";

type WalletSnapshotBase = {
  balance: number;
  custodyTotal?: number;
  personalAvailable?: number;
} | null;

/** Attach custody / personal-available lines onto a selected-wallet snapshot. */
export function withCustodyWalletSnapshot<T extends WalletSnapshotBase>(
  snapshot: T,
  walletId: string,
  allocations: CustodyAllocation[],
): T {
  if (!snapshot) {
    return snapshot;
  }

  const custodyTotal = getWalletCustodyTotal(walletId, allocations);
  return {
    ...snapshot,
    custodyTotal,
    personalAvailable: snapshot.balance - custodyTotal,
  };
}
