import { loadSignedAttachmentUrls } from "@/lib/attachments";
import { loadExpensesCache, saveExpensesCache } from "@/lib/offline";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, Transaction, Wallet } from "@/lib/types/database";
import { isDateInMonthRange, normalizeMonthStartDay } from "@/lib/calendar";
import type { ExpensesPageSnapshot } from "@/lib/expenses/append-transaction";
import { normalizeWallets } from "@/lib/wallets/normalize";
import { deleteBalanceAdjustmentTransactions } from "@/lib/wallets/set-current-balance";
import { sortTransactionsNewestFirst } from "@/lib/expenses/sort-transactions";
import {
  BALANCE_TRANSACTION_COLUMNS,
  TRANSACTION_LIST_HARD_LIMIT,
  transactionListLowerBound,
} from "@/lib/transactions/query-bounds";

function sliceExpensesSnapshot(
  snapshot: ExpensesPageSnapshot,
  monthStart: string,
  monthEnd: string,
): ExpensesPageSnapshot {
  return {
    ...snapshot,
    monthTransactions: snapshot.transactions.filter((transaction) =>
      isDateInMonthRange(transaction.transaction_date, { start: monthStart, end: monthEnd }),
    ),
  };
}

export type LoadExpensesPageResult =
  | { kind: "success"; snapshot: ExpensesPageSnapshot; attachmentUrls: Record<string, string> }
  | { kind: "offline-missing"; message: string }
  | { kind: "offline-cache"; snapshot: ExpensesPageSnapshot }
  | { kind: "error"; message: string; fallbackSnapshot?: ExpensesPageSnapshot };

export async function loadExpensesPageData(
  supabase: SupabaseClient,
  userId: string,
  monthStart: string,
  monthEnd: string,
  options?: { useNetwork?: boolean },
): Promise<LoadExpensesPageResult> {
  const useNetwork = options?.useNetwork ?? true;

  if (!useNetwork) {
    const cached = await loadExpensesCache(userId);

    if (!cached) {
      return {
        kind: "offline-missing",
        message: "لا توجد بيانات محفوظة محلياً. اتصل بالإنترنت مرة واحدة على الأقل.",
      };
    }

    return { kind: "offline-cache", snapshot: sliceExpensesSnapshot(cached, monthStart, monthEnd) };
  }

  try {
    try {
      await deleteBalanceAdjustmentTransactions(supabase);
    } catch {
      // Non-fatal — page still loads.
    }

    const listFrom = transactionListLowerBound(monthStart);

    const [
      { data: profile },
      { data: categoryRows },
      { data: walletRows },
      { data: transactionRows },
      { data: balanceRows },
    ] = await Promise.all([
      supabase.from("profiles").select("currency, default_wallet_id, month_start_day").maybeSingle(),
      supabase.from("categories").select("*").order("sort_order", { ascending: true }),
      supabase.from("wallets").select("*").order("sort_order", { ascending: true }),
      supabase
        .from("transactions")
        .select("*, categories(name, icon, color), wallets(name, icon, color)")
        .gte("transaction_date", listFrom)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(TRANSACTION_LIST_HARD_LIMIT),
      // Full lean history kept for accurate balances + local append/delete.
      supabase.from("transactions").select(BALANCE_TRANSACTION_COLUMNS),
    ]);

    const monthStartDay = normalizeMonthStartDay(profile?.month_start_day);
    const month = { start: monthStart, end: monthEnd };
    // Include transfers/custody as list rows (budget-neutral in summaries).
    const expenseTransactions = sortTransactionsNewestFirst(
      (transactionRows ?? []) as Transaction[],
    );
    const attachmentUrls = await loadSignedAttachmentUrls(
      supabase,
      expenseTransactions.map((transaction) => transaction.id),
    );
    const typedWallets = normalizeWallets((walletRows ?? []) as Wallet[]);
    const monthTransactions = expenseTransactions.filter((transaction) =>
      isDateInMonthRange(transaction.transaction_date, month),
    );
    const balanceTransactions = (balanceRows ?? []) as Pick<
      Transaction,
      "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
    >[];

    const snapshot: ExpensesPageSnapshot = {
      currency: profile?.currency ?? "EGP",
      monthStartDay,
      categories: (categoryRows ?? []) as Category[],
      wallets: typedWallets,
      transactions: expenseTransactions,
      monthTransactions,
      balanceTransactions,
    };

    await saveExpensesCache({
      userId,
      cachedAt: new Date().toISOString(),
      currency: snapshot.currency,
      categories: snapshot.categories,
      wallets: snapshot.wallets,
      transactions: snapshot.transactions,
      monthTransactions: snapshot.monthTransactions,
      balanceTransactions: snapshot.balanceTransactions,
      monthStart: month.start,
      monthEnd: month.end,
    });

    return { kind: "success", snapshot, attachmentUrls };
  } catch (loadFailure) {
    const cached = await loadExpensesCache(userId);

    if (cached) {
      return {
        kind: "error",
        message: "تعذر الاتصال — تم عرض آخر نسخة محفوظة محلياً.",
        fallbackSnapshot: sliceExpensesSnapshot(cached, monthStart, monthEnd),
      };
    }

    return {
      kind: "error",
      message: loadFailure instanceof Error ? loadFailure.message : "تعذر تحميل المصروفات.",
    };
  }
}
