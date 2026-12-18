import { appendTransactionToSnapshot } from "@/lib/expenses/append-transaction";
import type { ParsedImportRow } from "@/lib/expenses/import-csv";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Transaction } from "@/lib/types/database";
import { isBrowserOnline } from "@/lib/offline";
import {
  applyExpenseSnapshot,
  type ExpenseSnapshot,
  type ExpenseTransactionCommandContext,
} from "@/lib/expenses/commands/context";

export async function importExpenseTransactions(
  rows: ParsedImportRow[],
  importWalletId: string,
  context: ExpenseTransactionCommandContext,
) {
  context.clearFeedback();

  if (!importWalletId) {
    context.setError("يجب اختيار محفظة للاستيراد.");
    return;
  }

  if (!isBrowserOnline()) {
    context.setError("استيراد العمليات يحتاج اتصالاً بالإنترنت.");
    return;
  }

  if (rows.length === 0) {
    context.setError("لا توجد عمليات صالحة للاستيراد.");
    return;
  }

  context.setSubmitting(true);
  const supabase = createClient();

  try {
    const user = await requireAuthenticatedUser(supabase);

    const inserts = rows.map((row) => ({
      user_id: user.id,
      wallet_id: importWalletId,
      category_id:
        row.categoryName != null
          ? context.categories.find(
              (category) =>
                category.name.trim().toLowerCase() === row.categoryName?.trim().toLowerCase(),
            )?.id ?? null
          : null,
      amount: row.amount,
      type: row.type,
      note: row.note,
      transaction_date: row.transaction_date,
    }));

    const { data: insertedRows, error: insertError } = await supabase
      .from("transactions")
      .insert(inserts)
      .select("*, categories(name, icon, color), wallets(name, icon, color)");

    if (insertError) {
      throw insertError;
    }

    let nextSnapshot: ExpenseSnapshot = { ...context.data };

    for (const savedTransaction of (insertedRows ?? []) as Transaction[]) {
      nextSnapshot = {
        ...nextSnapshot,
        ...appendTransactionToSnapshot(
          nextSnapshot,
          savedTransaction,
          context.data.monthStart,
          context.data.monthEnd,
        ),
      };
    }

    applyExpenseSnapshot(context, nextSnapshot);
    context.setMessage(`تم استيراد ${(insertedRows ?? []).length} عملية بنجاح.`);
    context.router.refresh();
  } catch (importError) {
    context.setError(importError instanceof Error ? importError.message : "تعذر استيراد العمليات.");
  } finally {
    context.setSubmitting(false);
  }
}
