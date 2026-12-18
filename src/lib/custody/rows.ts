import { getCustodyRemaining, type CustodyAllocation } from "@/lib/custody/balance";
import type { WalletCustodyDeficit } from "@/lib/custody/deficit";
import type { Custody, CustodyMovement, CustodyWalletBalance } from "@/lib/types/database";

export type CustodyRow = Custody & {
  remaining: number;
  allocations: CustodyWalletBalance[];
};

export function toAllocationSummaries(
  allocations: Array<Pick<CustodyWalletBalance, "custody_id" | "wallet_id" | "amount_remaining">>,
): CustodyAllocation[] {
  return allocations.map((row) => ({
    custody_id: row.custody_id,
    wallet_id: row.wallet_id,
    amount_remaining: Number(row.amount_remaining),
  }));
}

export function buildCustodyRows(
  custodies: Custody[],
  allocations: CustodyWalletBalance[],
  summaries: CustodyAllocation[] = toAllocationSummaries(allocations),
): CustodyRow[] {
  return custodies.map((custody) => ({
    ...custody,
    remaining: getCustodyRemaining(custody.id, summaries),
    allocations: allocations.filter((row) => row.custody_id === custody.id),
  }));
}

export function filterOpenCustodyRows(rows: CustodyRow[]) {
  return rows.filter((row) => row.status === "open" && row.remaining > 0);
}

export function groupMovementsByCustody(movements: CustodyMovement[]) {
  const map = new Map<string, CustodyMovement[]>();
  for (const movement of movements) {
    const list = map.get(movement.custody_id) ?? [];
    list.push(movement);
    map.set(movement.custody_id, list);
  }
  return map;
}

export function seedDeficitRepairForm(input: {
  walletId: string;
  defaultWalletId: string;
  openRows: CustodyRow[];
  deficits: WalletCustodyDeficit[];
  preferCustodyOnWallet?: boolean;
}) {
  const walletId = input.walletId || input.defaultWalletId;
  const deficit = input.deficits.find((row) => row.walletId === walletId)?.deficit;
  const custodyId = input.preferCustodyOnWallet
    ? (input.openRows.find((row) =>
        row.allocations.some((allocation) => allocation.wallet_id === walletId),
      )?.id ??
      input.openRows[0]?.id ??
      "")
    : (input.openRows[0]?.id ?? "");

  return {
    walletId,
    custodyId,
    amount: deficit != null ? String(deficit) : "",
  };
}
