import { removeTransactionFromSnapshot } from "@/lib/expenses/append-transaction";
import { deleteTransactionAttachments } from "@/lib/attachments";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { isBrowserOnline } from "@/lib/offline";
import { saveOfflineTransactionDeletes } from "@/lib/expenses/expense-offline";
import {
  applyExpenseSnapshot,
  type ExpenseTransactionCommandContext,
} from "@/lib/expenses/commands/context";

export async function deleteExpenseTransaction(
  id: string,
  context: ExpenseTransactionCommandContext,
) {
  return deleteExpenseTransactions([id], context);
}

export async function deleteExpenseTransactions(
  ids: string[],
  context: ExpenseTransactionCommandContext,
) {
  context.clearFeedback();

  const uniqueIds = [...new Set(ids.filter(Boolean))];

  if (uniqueIds.length === 0) {
    return;
  }

  const locked = uniqueIds.some((id) => {
    const transaction = context.data.transactions.find((row) => row.id === id);
    return transaction?.type === "transfer" || transaction?.type === "custody";
  });

  if (locked) {
    context.setError("حذف التحويلات وحركات الأمانة يتم من صفحة المحافظ.");
    return;
  }

  const supabase = createClient();

  try {
    const user = await requireAuthenticatedUser(supabase);

    if (!isBrowserOnline()) {
      const offlineSnapshot = await saveOfflineTransactionDeletes({
        userId: user.id,
        transactionIds: uniqueIds,
        snapshot: context.data,
      });

      applyExpenseSnapshot(context, offlineSnapshot);
      context.setAttachmentUrls((current) => {
        const next = { ...current };
        for (const id of uniqueIds) {
          delete next[id];
        }
        return next;
      });
      context.setMessage(
        uniqueIds.length === 1
          ? "اتحذف محلياً — هيتزامن عند عودة الإنترنت."
          : `اتحذف ${uniqueIds.length} عمليات محلياً — هيتزامنوا عند عودة الإنترنت.`,
      );
      return;
    }

    for (const id of uniqueIds) {
      await deleteTransactionAttachments(supabase, id);
    }

    const { error: deleteError } = await supabase.from("transactions").delete().in("id", uniqueIds);

    if (deleteError) {
      throw deleteError;
    }

    let nextSnapshot = context.data;

    for (const id of uniqueIds) {
      nextSnapshot = removeTransactionFromSnapshot(nextSnapshot, id);
    }

    applyExpenseSnapshot(context, nextSnapshot);
    context.setAttachmentUrls((current) => {
      const next = { ...current };
      for (const id of uniqueIds) {
        delete next[id];
      }
      return next;
    });

    context.setMessage(
      uniqueIds.length === 1 ? "تم حذف العملية." : `تم حذف ${uniqueIds.length} عمليات مجمّعة.`,
    );
    context.router.refresh();
  } catch (deleteFailure) {
    context.setError(deleteFailure instanceof Error ? deleteFailure.message : "تعذر حذف العملية.");
  }
}
