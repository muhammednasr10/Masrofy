import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Custody,
  CustodyMovement,
  CustodyWalletBalance,
  Transaction,
} from "@/lib/types/database";

export type CustodyPageData = {
  custodies: Custody[];
  allocations: CustodyWalletBalance[];
  movements: CustodyMovement[];
  recentExpenses: Array<
    Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">
  >;
  missingTables: boolean;
  error: string | null;
};

function isMissingCustodyTable(error: { code?: string; message?: string } | null) {
  if (!error) {
    return false;
  }
  return (
    error.code === "42P01" ||
    Boolean(error.message?.includes("public.custodies")) ||
    Boolean(error.message?.includes("public.custody_wallet_balances"))
  );
}

/** Load custody rows, allocations, movements, and recent expenses for the wallets page. */
export async function loadCustodyPageData(supabase: SupabaseClient): Promise<CustodyPageData> {
  const [
    { data: custodyRows, error: custodyError },
    { data: balanceRows, error: balanceError },
    { data: movementRows, error: movementError },
    { data: expenseRows },
  ] = await Promise.all([
    supabase.from("custodies").select("*").order("created_at", { ascending: false }),
    supabase
      .from("custody_wallet_balances")
      .select("*, wallets(name, icon, color)")
      .order("created_at", { ascending: true }),
    supabase
      .from("custody_movements")
      .select("*")
      .order("movement_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(80),
    supabase
      .from("transactions")
      .select("id, amount, note, transaction_date, wallet_id")
      .eq("type", "expense")
      .order("transaction_date", { ascending: false })
      .limit(40),
  ]);

  if (isMissingCustodyTable(custodyError) || isMissingCustodyTable(balanceError)) {
    return {
      custodies: [],
      allocations: [],
      movements: [],
      recentExpenses: [],
      missingTables: true,
      error: null,
    };
  }

  if (custodyError || balanceError) {
    return {
      custodies: [],
      allocations: [],
      movements: [],
      recentExpenses: [],
      missingTables: false,
      error:
        custodyError?.message ?? balanceError?.message ?? "custody.errLoadFailed",
    };
  }

  return {
    custodies: (custodyRows ?? []) as Custody[],
    allocations: (balanceRows ?? []) as CustodyWalletBalance[],
    movements: movementError ? [] : ((movementRows ?? []) as CustodyMovement[]),
    recentExpenses: (expenseRows ?? []) as Array<
      Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">
    >,
    missingTables: false,
    error: null,
  };
}
