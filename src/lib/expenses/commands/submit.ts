import type { FormEvent } from "react";
import { updateTransactionInSnapshot } from "@/lib/expenses/append-transaction";
import { uploadTransactionReceipt } from "@/lib/attachments";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Transaction } from "@/lib/types/database";
import { isBrowserOnline } from "@/lib/offline";
import {
  saveOfflineTransactionInsert,
  saveOfflineTransactionUpdate,
} from "@/lib/expenses/expense-offline";
import { syncMonthStartFromCategoryTransaction } from "@/lib/calendar";
import { spendCustodyTowardExpense } from "@/lib/custody/commands";
import { getCustodyCategoryKind } from "@/lib/custody/custody-categories";
import { applyCustodyCategoryTransaction } from "@/lib/custody/custody-from-transaction";
import type { CustodyFundingReadyLine } from "@/lib/custody/funding";
import { getLoanCategoryKind } from "@/lib/debts/loan-categories";
import { applyLoanCategoryTransaction } from "@/lib/debts/loan-from-transaction";
import {
  applyExpenseSnapshot,
  type ExpenseTransactionCommandContext,
} from "@/lib/expenses/commands/context";
import { runSingleExpenseSpendPreflight } from "@/lib/expenses/commands/spend-preflight";

export async function submitExpenseTransaction(
  event: FormEvent<HTMLFormElement>,
  context: ExpenseTransactionCommandContext,
) {
  event.preventDefault();
  context.setSubmitting(true);
  context.clearFeedback();

  if (!context.walletId) {
    context.setError("expenses.errWalletRequired");
    context.setSubmitting(false);
    return;
  }

  const supabase = createClient();
  const isEditing = Boolean(context.editingTransactionId);

  try {
    const user = await requireAuthenticatedUser(supabase);
    const selectedCategory =
      context.categories.find((category) => category.id === context.categoryId) ?? null;
    const loanKind = getLoanCategoryKind(selectedCategory);
    const custodyKind = getCustodyCategoryKind(selectedCategory);
    const partyNote = context.note.trim();

    if (loanKind && !partyNote) {
      context.setError("expenses.errPartyRequired");
      context.setSubmitting(false);
      return;
    }

    if (custodyKind && !partyNote) {
      context.setError("expenses.errCustodyPartyRequired");
      context.setSubmitting(false);
      return;
    }

    if ((loanKind || custodyKind) && context.type === "transfer") {
      context.setError("expenses.errLoanCustodyTypeOnly");
      context.setSubmitting(false);
      return;
    }

    let resolvedFunding: CustodyFundingReadyLine[] = context.custodyFunding ?? [];
    const wallet = context.data.wallets.find((item) => item.id === context.walletId);

    if (context.type === "expense" && !custodyKind) {
      const editingExpense =
        isEditing && context.editingTransactionId
          ? context.data.transactions.find((row) => row.id === context.editingTransactionId)
          : null;
      let cashSpendAmount = Number(context.amount);
      if (
        editingExpense &&
        editingExpense.type === "expense" &&
        editingExpense.wallet_id === context.walletId
      ) {
        // Balance already includes the old expense — only the delta can deepen a deficit.
        cashSpendAmount = Math.max(0, Number(context.amount) - Number(editingExpense.amount));
      }

      const preflight = await runSingleExpenseSpendPreflight({
        supabase,
        context,
        wallet,
        amount: Number(context.amount),
        cashSpendAmount,
        initialFunding: resolvedFunding,
      });
      if (!preflight.proceed) {
        context.setSubmitting(false);
        return;
      }
      resolvedFunding = preflight.resolvedFunding;
    }

    const payload = {
      wallet_id: context.walletId,
      category_id: context.categoryId || null,
      amount: Number(context.amount),
      type: context.type,
      note: partyNote || null,
      transaction_date: context.transactionDate,
    };

    if (isEditing) {
      if (loanKind) {
        context.setError("expenses.errEditLoanUnsupported");
        return;
      }

      if (custodyKind) {
        context.setError("expenses.errEditCustodyUnsupported");
        return;
      }

      if (!isBrowserOnline()) {
        if (context.receiptFile) {
          context.setError("expenses.errAttachmentsNeedOnline");
          return;
        }

        const nextSnapshot = await saveOfflineTransactionUpdate({
          userId: user.id,
          transactionId: context.editingTransactionId!,
          payload,
          categories: context.categories,
          snapshot: context.data,
        });
        applyExpenseSnapshot(context, nextSnapshot);
        context.resetTransactionForm();
        context.setMessage("expenses.msgUpdatedOffline");
        return;
      }

      const { data: updatedRow, error: updateError } = await supabase
        .from("transactions")
        .update(payload)
        .eq("id", context.editingTransactionId)
        .select("*, categories(name, icon, color), wallets(name, icon, color)")
        .single();

      if (updateError) {
        throw updateError;
      }

      const updatedTransaction = updatedRow as Transaction;
      await syncMonthStartFromCategoryTransaction(
        supabase,
        user.id,
        updatedTransaction.category_id,
        updatedTransaction.transaction_date,
      );

      if (context.receiptFile) {
        const signedUrl = await uploadTransactionReceipt(
          supabase,
          user.id,
          updatedTransaction.id,
          context.receiptFile,
        );

        if (signedUrl) {
          context.setAttachmentUrls((current) => ({
            ...current,
            [updatedTransaction.id]: signedUrl,
          }));
        }
      }

      if (updatedTransaction.type === "expense") {
        try {
          // Always replace so clearing funding restores prior custody claims.
          await spendCustodyTowardExpense(supabase, {
            expenseTransactionId: updatedTransaction.id,
            walletId: updatedTransaction.wallet_id ?? context.walletId,
            movementDate: updatedTransaction.transaction_date,
            lines: resolvedFunding,
            replaceExisting: true,
          });
        } catch (fundingError) {
          throw fundingError instanceof Error
            ? fundingError
            : new Error("expenses.errFundingFailed");
        }
      }

      applyExpenseSnapshot(
        context,
        updateTransactionInSnapshot(
          context.data,
          updatedTransaction,
          context.data.monthStart,
          context.data.monthEnd,
        ),
      );
      context.resetTransactionForm();
      context.setMessage(
        resolvedFunding.length > 0
          ? "expenses.msgUpdatedFunding"
          : "expenses.msgUpdated",
      );
      context.router.refresh();
      return;
    }

    if (!isBrowserOnline()) {
      if (loanKind) {
        context.setError("expenses.errLoanNeedsOnline");
        return;
      }

      if (custodyKind) {
        context.setError("expenses.errCustodyNeedsOnline");
        return;
      }

      if (context.receiptFile) {
        context.setError("expenses.errAttachmentsNeedOnline");
        return;
      }

      context.ingestTransaction(
        await saveOfflineTransactionInsert({
          userId: user.id,
          payload,
          categories: context.categories,
          snapshot: context.data,
        }),
      );
      context.resetTransactionForm();
      context.setMessage("expenses.msgSavedOffline");
      return;
    }

    if (
      selectedCategory &&
      custodyKind &&
      (payload.type === "expense" || payload.type === "income")
    ) {
      const savedTransaction = await applyCustodyCategoryTransaction(supabase, {
        category: selectedCategory,
        type: payload.type,
        amount: payload.amount,
        partyName: partyNote,
        walletId: payload.wallet_id,
        transactionDate: payload.transaction_date,
        note: partyNote,
      });

      context.ingestTransaction(savedTransaction);
      context.resetTransactionForm();
      context.setMessage("expenses.msgSavedCustody");
      context.router.refresh();
      return;
    }

    const { data: insertedRow, error: insertError } = await supabase
      .from("transactions")
      .insert({
        user_id: user.id,
        ...payload,
      })
      .select("*, categories(name, icon, color, special_key), wallets(name, icon, color)")
      .single();

    if (insertError) {
      throw insertError;
    }

    const savedTransaction = insertedRow as Transaction;
    await syncMonthStartFromCategoryTransaction(
      supabase,
      user.id,
      savedTransaction.category_id,
      savedTransaction.transaction_date,
    );

    if (selectedCategory && loanKind && (payload.type === "expense" || payload.type === "income")) {
      try {
        await applyLoanCategoryTransaction(supabase, {
          category: selectedCategory,
          type: payload.type,
          amount: payload.amount,
          partyName: partyNote,
          walletId: payload.wallet_id,
          transactionDate: payload.transaction_date,
          transactionId: savedTransaction.id,
        });
      } catch (loanError) {
        await supabase.from("transactions").delete().eq("id", savedTransaction.id);
        throw loanError;
      }
    }

    if (context.receiptFile) {
      const signedUrl = await uploadTransactionReceipt(
        supabase,
        user.id,
        savedTransaction.id,
        context.receiptFile,
      );

      if (signedUrl) {
        context.setAttachmentUrls((current) => ({
          ...current,
          [savedTransaction.id]: signedUrl,
        }));
      }
    }

    if (resolvedFunding.length > 0 && savedTransaction.type === "expense") {
      try {
        await spendCustodyTowardExpense(supabase, {
          expenseTransactionId: savedTransaction.id,
          walletId: savedTransaction.wallet_id ?? context.walletId,
          movementDate: savedTransaction.transaction_date,
          lines: resolvedFunding,
        });
      } catch (fundingError) {
        await supabase.from("transactions").delete().eq("id", savedTransaction.id);
        throw fundingError instanceof Error
          ? fundingError
          : new Error("expenses.errFundingFailed");
      }
    }

    context.ingestTransaction(savedTransaction);
    context.resetTransactionForm();
    context.setMessage(
      loanKind
        ? "expenses.msgSavedDebts"
        : resolvedFunding.length > 0
          ? "expenses.msgSavedFunding"
          : "expenses.msgSaved",
    );
    context.router.refresh();
  } catch (submitError) {
    context.setError(submitError instanceof Error ? submitError.message : "expenses.errSaveFailed");
  } finally {
    context.setSubmitting(false);
  }
}
