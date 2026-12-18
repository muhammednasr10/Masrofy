import { appendTransactionToSnapshot } from "@/lib/expenses/append-transaction";
import { uploadTransactionReceipt } from "@/lib/attachments";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Transaction } from "@/lib/types/database";
import { isBrowserOnline } from "@/lib/offline";
import { saveOfflineTransactionInserts } from "@/lib/expenses/expense-offline";
import { syncMonthStartFromCategoryTransaction } from "@/lib/calendar";
import { spendCustodyTowardExpense } from "@/lib/custody/commands";
import { isCustodyLinkedCategory } from "@/lib/custody/custody-categories";
import { applyCustodyCategoryTransaction } from "@/lib/custody/custody-from-transaction";
import { isLoanLinkedCategory } from "@/lib/debts/loan-categories";
import { applyLoanCategoryTransaction } from "@/lib/debts/loan-from-transaction";
import type { ReadyTransactionDraft } from "@/lib/expenses/batch-draft";
import {
  applyExpenseSnapshot,
  type ExpenseTransactionCommandContext,
} from "@/lib/expenses/commands/context";
import {
  runBatchCashSpendPreflight,
  runBatchCustodyFundingPreflight,
} from "@/lib/expenses/commands/spend-preflight";

export async function saveExpenseLines(
  lines: ReadyTransactionDraft[],
  context: ExpenseTransactionCommandContext,
) {
  context.setSubmitting(true);
  context.clearFeedback();

  if (!context.walletId) {
    context.setError("expenses.errWalletRequired");
    context.setSubmitting(false);
    return;
  }

  const supabase = createClient();

  try {
    const user = await requireAuthenticatedUser(supabase);
    const categoryById = new Map(context.categories.map((category) => [category.id, category]));

    for (const line of lines) {
      const category = line.categoryId ? categoryById.get(line.categoryId) : null;
      if (isLoanLinkedCategory(category) && !line.note?.trim()) {
        context.setError("expenses.errPartyRequired");
        context.setSubmitting(false);
        return;
      }
      if (isCustodyLinkedCategory(category) && !line.note?.trim()) {
        context.setError("expenses.errCustodyPartyRequired");
        context.setSubmitting(false);
        return;
      }
      if (isCustodyLinkedCategory(category) && (line.custodyFunding?.length ?? 0) > 0) {
        context.setError("expenses.errCustodyFundingOnCustodyCategory");
        context.setSubmitting(false);
        return;
      }
    }

    const hasLoanLine = lines.some((line) => {
      const category = line.categoryId ? categoryById.get(line.categoryId) : null;
      return isLoanLinkedCategory(category);
    });
    const hasCustodyCategoryLine = lines.some((line) => {
      const category = line.categoryId ? categoryById.get(line.categoryId) : null;
      return isCustodyLinkedCategory(category);
    });

    const payloads = lines.map((line) => ({
      wallet_id: line.walletId || context.walletId,
      category_id: line.categoryId,
      amount: line.amount,
      type: line.type,
      note: line.note,
      transaction_date: line.transactionDate || context.transactionDate,
    }));

    if (!runBatchCashSpendPreflight({ context, lines, categoryById })) {
      context.setSubmitting(false);
      return;
    }

    const hasCustodyFunding = lines.some((line) => (line.custodyFunding?.length ?? 0) > 0);

    if (!isBrowserOnline()) {
      if (hasLoanLine) {
        context.setError("expenses.errLoanNeedsOnline");
        return;
      }

      if (hasCustodyCategoryLine) {
        context.setError("expenses.errCustodyNeedsOnline");
        return;
      }

      if (hasCustodyFunding) {
        context.setError("expenses.errFundingNeedsOnline");
        return;
      }

      if (context.receiptFile && payloads.length === 1) {
        context.setError("expenses.errAttachmentsNeedOnline");
        return;
      }

      const offlineSnapshot = await saveOfflineTransactionInserts({
        userId: user.id,
        payloads,
        categories: context.categories,
        snapshot: context.data,
      });

      applyExpenseSnapshot(context, offlineSnapshot);
      context.resetTransactionForm();
      context.setMessage(
        payloads.length === 1
          ? "expenses.msgSavedOffline"
          : `expenses.msgSavedOfflineBatch|${payloads.length}`,
      );
      return;
    }

    // Always check personal available (funded and unfunded) so reserved custody cash
    // cannot be spent silently on plain expense lines.
    {
      const ok = await runBatchCustodyFundingPreflight({
        supabase,
        context,
        lines,
        categoryById,
      });
      if (!ok) {
        context.setSubmitting(false);
        return;
      }
    }

    // Save one-by-one so a mid-batch failure can report saved vs failed without re-saving successes.
    const savedTransactions: Transaction[] = [];
    const failedIndexes: number[] = [];
    let nextSnapshot = context.data;

    for (let index = 0; index < payloads.length; index += 1) {
      const payload = payloads[index];
      const sourceLine = lines[index];
      const sourceCategory = sourceLine?.categoryId
        ? categoryById.get(sourceLine.categoryId) ?? null
        : null;

      let savedTransaction: Transaction | null = null;

      if (
        sourceCategory &&
        isCustodyLinkedCategory(sourceCategory) &&
        sourceLine &&
        (sourceLine.type === "expense" || sourceLine.type === "income")
      ) {
        try {
          savedTransaction = await applyCustodyCategoryTransaction(supabase, {
            category: sourceCategory,
            type: sourceLine.type,
            amount: sourceLine.amount,
            partyName: sourceLine.note ?? "",
            walletId: sourceLine.walletId || context.walletId,
            transactionDate: sourceLine.transactionDate || context.transactionDate,
            note: sourceLine.note,
          });
        } catch (custodyError) {
          failedIndexes.push(index);
          context.setError(
            custodyError instanceof Error ? custodyError.message : "expenses.errCustodyMovementFailed",
          );
          continue;
        }
      } else {
        const { data: insertedRows, error: insertError } = await supabase
          .from("transactions")
          .insert({ user_id: user.id, ...payload })
          .select("*, categories(name, icon, color, special_key), wallets(name, icon, color)");

        if (insertError || !insertedRows?.[0]) {
          failedIndexes.push(index);
          continue;
        }

        savedTransaction = insertedRows[0] as Transaction;

        if (sourceLine?.type === "expense" && sourceLine.custodyFunding?.length) {
          try {
            await spendCustodyTowardExpense(supabase, {
              expenseTransactionId: savedTransaction.id,
              walletId: savedTransaction.wallet_id ?? context.walletId,
              movementDate: savedTransaction.transaction_date,
              note: savedTransaction.note,
              lines: sourceLine.custodyFunding,
            });
          } catch (fundingError) {
            await supabase.from("transactions").delete().eq("id", savedTransaction.id);
            failedIndexes.push(index);
            context.setError(
              fundingError instanceof Error
                ? fundingError.message
                : "expenses.errFundingFailed",
            );
            continue;
          }
        }
      }

      if (!savedTransaction) {
        failedIndexes.push(index);
        continue;
      }

      savedTransactions.push(savedTransaction);

      await syncMonthStartFromCategoryTransaction(
        supabase,
        user.id,
        savedTransaction.category_id,
        savedTransaction.transaction_date,
      );

      const category =
        (savedTransaction.category_id
          ? categoryById.get(savedTransaction.category_id)
          : null) ??
        (savedTransaction.categories
          ? {
              id: savedTransaction.category_id ?? "",
              name: savedTransaction.categories.name,
              special_key: (savedTransaction.categories as { special_key?: string | null })
                .special_key,
            }
          : null);

      if (
        category &&
        isLoanLinkedCategory(category) &&
        (savedTransaction.type === "expense" || savedTransaction.type === "income")
      ) {
        try {
          await applyLoanCategoryTransaction(supabase, {
            category,
            type: savedTransaction.type,
            amount: Number(savedTransaction.amount),
            partyName: savedTransaction.note ?? "",
            walletId: savedTransaction.wallet_id ?? context.walletId,
            transactionDate: savedTransaction.transaction_date,
            transactionId: savedTransaction.id,
          });
        } catch (loanError) {
          await supabase.from("transactions").delete().eq("id", savedTransaction.id);
          failedIndexes.push(index);
          context.setError(
            loanError instanceof Error ? loanError.message : "expenses.errSaveFailed",
          );
          savedTransactions.pop();
          continue;
        }
      }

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

    if (context.receiptFile && savedTransactions.length === 1 && failedIndexes.length === 0) {
      const signedUrl = await uploadTransactionReceipt(
        supabase,
        user.id,
        savedTransactions[0].id,
        context.receiptFile,
      );

      if (signedUrl) {
        context.setAttachmentUrls((current) => ({
          ...current,
          [savedTransactions[0].id]: signedUrl,
        }));
      }
    }

    if (savedTransactions.length > 0) {
      applyExpenseSnapshot(context, nextSnapshot);
    }

    if (failedIndexes.length > 0 && savedTransactions.length > 0) {
      context.resetTransactionForm();
      context.setMessage(`expenses.msgPartialSave|${savedTransactions.length}|${failedIndexes.length}`);
      context.setError(`expenses.errPartialSave|${failedIndexes.length}`);
      context.router.refresh();
      return;
    }

    if (failedIndexes.length > 0) {
      throw new Error(`expenses.errPartialSave|${failedIndexes.length}`);
    }

    context.resetTransactionForm();
    if (savedTransactions.length === 1) {
      context.setMessage(
        hasLoanLine
          ? "expenses.msgSavedDebts"
          : hasCustodyCategoryLine
            ? "expenses.msgSavedCustody"
            : "expenses.msgSaved",
      );
    } else {
      const hint = hasLoanLine ? "debts" : hasCustodyCategoryLine ? "custody" : "none";
      context.setMessage(`expenses.msgSavedBatch|${savedTransactions.length}|${hint}`);
    }
    context.router.refresh();
  } catch (submitError) {
    context.setError(submitError instanceof Error ? submitError.message : "expenses.errSaveFailed");
  } finally {
    context.setSubmitting(false);
  }
}
