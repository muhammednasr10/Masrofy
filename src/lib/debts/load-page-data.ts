import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, Debt, DebtPayment, Wallet } from "@/lib/types/database";

export type DebtsPageLoadBundle = {
  currency: string;
  debts: Debt[];
  payments: DebtPayment[];
  categories: Category[];
  wallets: Wallet[];
  /** Message key or raw error text when debts failed to load. */
  debtError: string | null;
};

function mapDebtLoadError(error: { code?: string; message: string } | null) {
  if (!error) {
    return null;
  }

  if (error.code === "42P01" || error.message.includes("public.debts")) {
    return "debts.errTableMissing";
  }

  return error.message;
}

export async function loadDebtsPageData(
  supabase: SupabaseClient,
): Promise<DebtsPageLoadBundle> {
  const [
    { data: profile },
    { data: debtRows, error: debtError },
    { data: paymentRows },
    { data: categoryRows },
    { data: walletRows },
  ] = await Promise.all([
    supabase.from("profiles").select("currency").maybeSingle(),
    supabase.from("debts").select("*").order("created_at", { ascending: false }),
    supabase.from("debt_payments").select("*"),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("wallets").select("*").order("sort_order", { ascending: true }),
  ]);

  return {
    currency: profile?.currency ?? "EGP",
    debts: debtError ? [] : ((debtRows ?? []) as Debt[]),
    payments: debtError ? [] : ((paymentRows ?? []) as DebtPayment[]),
    categories: (categoryRows ?? []) as Category[],
    wallets: (walletRows ?? []) as Wallet[],
    debtError: mapDebtLoadError(debtError),
  };
}
