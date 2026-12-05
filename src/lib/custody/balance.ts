import type { Custody, CustodyWalletBalance } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";

export type CustodyAllocation = Pick<
  CustodyWalletBalance,
  "custody_id" | "wallet_id" | "amount_remaining"
>;

export function getWalletCustodyTotal(
  walletId: string,
  allocations: CustodyAllocation[],
): number {
  let total = 0;

  for (const allocation of allocations) {
    if (allocation.wallet_id !== walletId) {
      continue;
    }

    total += Number(allocation.amount_remaining);
  }

  return roundMoney(total);
}

export function getWalletPersonalAvailable(actualBalance: number, custodyTotal: number) {
  return roundMoney(Number(actualBalance) - Number(custodyTotal));
}

export function getCustodyRemaining(
  custodyId: string,
  allocations: CustodyAllocation[],
): number {
  let total = 0;

  for (const allocation of allocations) {
    if (allocation.custody_id !== custodyId) {
      continue;
    }

    total += Number(allocation.amount_remaining);
  }

  return roundMoney(total);
}

export function getCustodyWalletRemaining(
  custodyId: string,
  walletId: string,
  allocations: CustodyAllocation[],
): number {
  const row = allocations.find(
    (allocation) =>
      allocation.custody_id === custodyId && allocation.wallet_id === walletId,
  );

  return roundMoney(Number(row?.amount_remaining ?? 0));
}

export function summarizePortfolioCustody(allocations: CustodyAllocation[]) {
  const custodyTotal = roundMoney(
    allocations.reduce((sum, row) => sum + Number(row.amount_remaining), 0),
  );

  return { custodyTotal };
}

export function exceedsPersonalAvailable(amount: number, personalAvailable: number) {
  return roundMoney(amount) > roundMoney(personalAvailable);
}

export function custodyIsClosed(
  custody: Pick<Custody, "status"> | null | undefined,
  remaining: number,
) {
  if (custody?.status === "closed") {
    return true;
  }

  return !(remaining > 0);
}

export function withUpdatedAllocation(
  allocations: CustodyAllocation[],
  custodyId: string,
  walletId: string,
  nextAmount: number,
): CustodyAllocation[] {
  const amount = roundMoney(Math.max(0, nextAmount));
  const index = allocations.findIndex(
    (row) => row.custody_id === custodyId && row.wallet_id === walletId,
  );

  if (index < 0) {
    if (!(amount > 0)) {
      return allocations;
    }

    return [...allocations, { custody_id: custodyId, wallet_id: walletId, amount_remaining: amount }];
  }

  const next = [...allocations];

  if (!(amount > 0)) {
    next.splice(index, 1);
    return next;
  }

  next[index] = { ...next[index]!, amount_remaining: amount };
  return next;
}
