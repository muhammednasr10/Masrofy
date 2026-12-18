import type { SupabaseClient } from "@supabase/supabase-js";
import type { Transaction } from "@/lib/types/database";
import { BALANCE_TRANSACTION_COLUMNS } from "@/lib/transactions/query-bounds";
import { formatLocalDate } from "@/lib/calendar/dates";

export type BalanceTransactionRow = Pick<
  Transaction,
  "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
>;

type WalletNetRow = {
  wallet_id: string;
  net: number | string;
};

/**
 * Encode an aggregated wallet net as a single synthetic balance row so
 * existing calculateWalletBalance / getWalletTransactionNet keep working.
 */
export function syntheticBalanceRowsFromNets(
  nets: WalletNetRow[],
  asOf = formatLocalDate(new Date()),
): BalanceTransactionRow[] {
  const rows: BalanceTransactionRow[] = [];

  for (const entry of nets) {
    if (!entry.wallet_id) continue;
    const net = Number(entry.net);
    if (!Number.isFinite(net) || net === 0) continue;

    if (net > 0) {
      rows.push({
        id: `net:${entry.wallet_id}`,
        wallet_id: entry.wallet_id,
        amount: net,
        type: "income",
        transfer_role: null,
        transaction_date: asOf,
      });
    } else {
      rows.push({
        id: `net:${entry.wallet_id}`,
        wallet_id: entry.wallet_id,
        amount: Math.abs(net),
        type: "expense",
        transfer_role: null,
        transaction_date: asOf,
      });
    }
  }

  return rows;
}

/**
 * Prefer server-side aggregation; fall back to a lean full select when the
 * RPC is not deployed yet.
 */
export async function loadBalanceTransactions(
  supabase: SupabaseClient,
  options?: { asOf?: string },
): Promise<BalanceTransactionRow[]> {
  const asOf = options?.asOf ?? formatLocalDate(new Date());
  const { data, error } = await supabase.rpc("get_my_wallet_transaction_nets", {
    as_of: asOf,
  });

  if (!error && data) {
    return syntheticBalanceRowsFromNets(data as WalletNetRow[], asOf);
  }

  const { data: rows } = await supabase
    .from("transactions")
    .select(BALANCE_TRANSACTION_COLUMNS);

  return (rows ?? []) as BalanceTransactionRow[];
}
