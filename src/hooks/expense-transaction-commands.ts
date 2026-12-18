import type { FormEvent } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  appendTransactionToSnapshot,
  removeTransactionFromSnapshot,
  updateTransactionInSnapshot,
} from "@/lib/expenses";
import type { ReadyTransactionDraft } from "@/lib/expenses/batch-draft";
import type { ParsedImportRow } from "@/lib/expenses/import-csv";
import { deleteTransactionAttachments, uploadTransactionReceipt } from "@/lib/attachments";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Category, Transaction, TransactionType, Wallet } from "@/lib/types/database";
import { isBrowserOnline, type OfflineTransaction } from "@/lib/offline";
import {
  saveOfflineTransactionDeletes,
  saveOfflineTransactionInsert,
  saveOfflineTransactionInserts,
  saveOfflineTransactionUpdate,
} from "@/lib/expenses/expense-offline";
import { syncMonthStartFromCategoryTransaction } from "@/lib/calendar";
import { spendCustodyTowardExpense } from "@/lib/custody/commands";
import {
  getCustodyCategoryKind,
  isCustodyLinkedCategory,
} from "@/lib/custody/custody-categories";
import { applyCustodyCategoryTransaction } from "@/lib/custody/custody-from-transaction";
import {
  buildCustodyFundingOptions,
  personalShareFromFunding,
  sumCustodyFunding,
  type CustodyFundingReadyLine,
} from "@/lib/custody/funding";
import { checkPersonalAvailableSpend } from "@/lib/custody/personal-available-warning";
import { readCustodyHardBlock } from "@/lib/custody/hard-block-prefs";
import { runPersonalAvailableSpendGuard } from "@/lib/custody/run-spend-guard";
import { getLoanCategoryKind, isLoanLinkedCategory } from "@/lib/debts/loan-categories";
import { applyLoanCategoryTransaction } from "@/lib/debts/loan-from-transaction";
import {
  checkCashBalanceSpend,
  runCashBalanceSpendGuard,
} from "@/lib/wallets/cash-balance-guard";
import { formatCurrency } from "@/lib/utils/format";

type BalanceTransaction = Pick<
  Transaction,
  "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
>;

type ExpenseSnapshot = {
  currency: string;
  categories: Category[];
  wallets: Wallet[];
  transactions: OfflineTransaction[];
  monthTransactions: OfflineTransaction[];
  balanceTransactions: BalanceTransaction[];
  monthStart: string;
  monthEnd: string;
};

export type ExpenseTransactionCommandContext = {
  data: ExpenseSnapshot;
  walletId: string;
  categoryId: string;
  amount: string;
  type: TransactionType;
  note: string;
  transactionDate: string;
  receiptFile: File | null;
  editingTransactionId: string | null;
  /** Optional custody funding for single-form create/edit. */
  custodyFunding?: CustodyFundingReadyLine[];
  categories: Category[];
  setSubmitting: Dispatch<SetStateAction<boolean>>;
  clearFeedback: () => void;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  setTransactions: Dispatch<SetStateAction<OfflineTransaction[]>>;
  setMonthTransactions: Dispatch<SetStateAction<OfflineTransaction[]>>;
  setBalanceTransactions: Dispatch<SetStateAction<BalanceTransaction[]>>;
  setAttachmentUrls: Dispatch<SetStateAction<Record<string, string>>>;
  persistSnapshot: (snapshot: {
    transactions: OfflineTransaction[];
    monthTransactions: OfflineTransaction[];
    balanceTransactions: BalanceTransaction[];
  }) => Promise<void>;
  resetTransactionForm: () => void;
  ingestTransaction: (savedTransaction: OfflineTransaction) => void;
  router: { refresh: () => void };
};

function applySnapshot(
  context: ExpenseTransactionCommandContext,
  nextSnapshot: {
    transactions: OfflineTransaction[];
    monthTransactions: OfflineTransaction[];
    balanceTransactions: BalanceTransaction[];
  },
) {
  context.setTransactions(nextSnapshot.transactions);
  context.setMonthTransactions(nextSnapshot.monthTransactions);
  context.setBalanceTransactions(nextSnapshot.balanceTransactions);
  void context.persistSnapshot(nextSnapshot);
}

export async function submitExpenseTransaction(
  event: FormEvent<HTMLFormElement>,
  context: ExpenseTransactionCommandContext,
) {
  event.preventDefault();
  context.setSubmitting(true);
  context.clearFeedback();

  if (!context.walletId) {
    context.setError("يجب اختيار محفظة.");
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
      context.setError("اختَر أو اكتب الجهة.");
      context.setSubmitting(false);
      return;
    }

    if (custodyKind && !partyNote) {
      context.setError("اختَر أو اكتب صاحب الأمانة.");
      context.setSubmitting(false);
      return;
    }

    if ((loanKind || custodyKind) && context.type === "transfer") {
      context.setError("فئات السلفة والأمانة للمصروف أو الإيراد فقط.");
      context.setSubmitting(false);
      return;
    }

    let resolvedFunding: CustodyFundingReadyLine[] = context.custodyFunding ?? [];
    const formatAmount = (value: number) => formatCurrency(value, context.data.currency);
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

      const cashCheck = checkCashBalanceSpend({
        wallet,
        transactions: context.data.balanceTransactions as Transaction[],
        amount: cashSpendAmount,
      });
      if (
        !runCashBalanceSpendGuard({
          check: cashCheck,
          formatAmount,
          locale: "ar",
        })
      ) {
        context.setSubmitting(false);
        return;
      }

      const { data: allocationRows } = await supabase
        .from("custody_wallet_balances")
        .select("custody_id, wallet_id, amount_remaining");
      const { data: custodyRows } = await supabase
        .from("custodies")
        .select("id, person_name, status");
      const allocations = (allocationRows ?? []).map((row) => ({
        custody_id: row.custody_id as string,
        wallet_id: row.wallet_id as string,
        amount_remaining: Number(row.amount_remaining),
      }));
      const personalAmount = personalShareFromFunding(
        Number(context.amount),
        sumCustodyFunding(resolvedFunding),
      );
      const check = checkPersonalAvailableSpend({
        wallet,
        transactions: context.data.balanceTransactions as Transaction[],
        allocations,
        amount: personalAmount,
      });

      if (check.exceeds && resolvedFunding.length === 0) {
        const options = buildCustodyFundingOptions({
          walletId: context.walletId,
          custodies: (custodyRows ?? []) as Array<{
            id: string;
            person_name: string;
            status: string;
          }>,
          allocations,
        });
        const prompted = runPersonalAvailableSpendGuard({
          check,
          options,
          formatAmount,
          locale: "ar",
        });
        if (!prompted.proceed) {
          context.setSubmitting(false);
          return;
        }
        if (prompted.funding.length > 0) {
          resolvedFunding = prompted.funding;
        }
      } else if (check.exceeds && readCustodyHardBlock()) {
        context.setError(
          `المبلغ الشخصي أكبر من المتاح الشخصي (${formatCurrency(check.personalAvailable, context.data.currency)}). المنع الصارم مفعّل.`,
        );
        context.setSubmitting(false);
        return;
      }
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
        context.setError("تعديل عمليات السلفة من هنا مش مدعوم حالياً — عدّل من صفحة الديون.");
        return;
      }

      if (custodyKind) {
        context.setError("تعديل عمليات الأمانة من هنا مش مدعوم — عدّل من صفحة المحافظ.");
        return;
      }

      if (!isBrowserOnline()) {
        if (context.receiptFile) {
          context.setError("رفع المرفقات يحتاج اتصالاً بالإنترنت.");
          return;
        }

        const nextSnapshot = await saveOfflineTransactionUpdate({
          userId: user.id,
          transactionId: context.editingTransactionId!,
          payload,
          categories: context.categories,
          snapshot: context.data,
        });
        applySnapshot(context, nextSnapshot);
        context.resetTransactionForm();
        context.setMessage("تم التعديل محلياً — هيترفع عند عودة الإنترنت.");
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

      if (resolvedFunding.length > 0 && updatedTransaction.type === "expense") {
        await spendCustodyTowardExpense(supabase, {
          expenseTransactionId: updatedTransaction.id,
          walletId: updatedTransaction.wallet_id ?? context.walletId,
          movementDate: updatedTransaction.transaction_date,
          lines: resolvedFunding,
        });
      }

      applySnapshot(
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
          ? "تم تحديث العملية وربط التمويل من الأمانة."
          : "تم تحديث العملية بنجاح.",
      );
      context.router.refresh();
      return;
    }

    if (!isBrowserOnline()) {
      if (loanKind) {
        context.setError("فئات السلفة تحتاج إنترنت عشان تتسجل في الديون.");
        return;
      }

      if (custodyKind) {
        context.setError("فئات الأمانة تحتاج إنترنت عشان تتسجل في الأمانات.");
        return;
      }

      if (context.receiptFile) {
        context.setError("رفع المرفقات يحتاج اتصالاً بالإنترنت.");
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
      context.setMessage("تم الحفظ محلياً — سيتم رفع العملية عند عودة الإنترنت.");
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
      context.setMessage("تم حفظ العملية وتحديث الأمانات.");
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
      await applyLoanCategoryTransaction(supabase, {
        category: selectedCategory,
        type: payload.type,
        amount: payload.amount,
        partyName: partyNote,
        walletId: payload.wallet_id,
        transactionDate: payload.transaction_date,
        transactionId: savedTransaction.id,
      });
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
      await spendCustodyTowardExpense(supabase, {
        expenseTransactionId: savedTransaction.id,
        walletId: savedTransaction.wallet_id ?? context.walletId,
        movementDate: savedTransaction.transaction_date,
        lines: resolvedFunding,
      });
    }

    context.ingestTransaction(savedTransaction);
    context.resetTransactionForm();
    context.setMessage(
      loanKind
        ? "تم حفظ العملية وتحديث الديون."
        : resolvedFunding.length > 0
          ? "تم حفظ العملية وربط التمويل من الأمانة."
          : "تم حفظ العملية بنجاح.",
    );
    context.router.refresh();
  } catch (submitError) {
    context.setError(submitError instanceof Error ? submitError.message : "تعذر حفظ العملية.");
  } finally {
    context.setSubmitting(false);
  }
}

export async function saveExpenseLines(
  lines: ReadyTransactionDraft[],
  context: ExpenseTransactionCommandContext,
) {
  context.setSubmitting(true);
  context.clearFeedback();

  if (!context.walletId) {
    context.setError("يجب اختيار محفظة.");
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
        context.setError("اختَر أو اكتب الجهة لفئة السلفة.");
        context.setSubmitting(false);
        return;
      }
      if (isCustodyLinkedCategory(category) && !line.note?.trim()) {
        context.setError("اختَر أو اكتب صاحب الأمانة.");
        context.setSubmitting(false);
        return;
      }
      if (isCustodyLinkedCategory(category) && (line.custodyFunding?.length ?? 0) > 0) {
        context.setError("فئة الأمانة بتتسجل في الأمانات مباشرة — شيل تمويل الأمانة من السطر.");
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

    const spendByWallet = new Map<string, number>();
    for (const line of lines) {
      if (line.type !== "expense") {
        continue;
      }
      const category = line.categoryId ? categoryById.get(line.categoryId) : null;
      if (isCustodyLinkedCategory(category)) {
        continue;
      }
      const walletId = line.walletId || context.walletId;
      spendByWallet.set(walletId, (spendByWallet.get(walletId) ?? 0) + Number(line.amount));
    }
    for (const [walletId, spendAmount] of spendByWallet) {
      const wallet = context.data.wallets.find((row) => row.id === walletId) ?? null;
      const cashCheck = checkCashBalanceSpend({
        wallet,
        transactions: context.data.balanceTransactions as Transaction[],
        amount: spendAmount,
      });
      if (
        !runCashBalanceSpendGuard({
          check: cashCheck,
          formatAmount: (value) => formatCurrency(value, context.data.currency),
          locale: "ar",
        })
      ) {
        context.setSubmitting(false);
        return;
      }
    }

    const hasCustodyFunding = lines.some((line) => (line.custodyFunding?.length ?? 0) > 0);

    if (!isBrowserOnline()) {
      if (hasLoanLine) {
        context.setError("فئات السلفة تحتاج إنترنت عشان تتسجل في الديون.");
        return;
      }

      if (hasCustodyCategoryLine) {
        context.setError("فئات الأمانة تحتاج إنترنت عشان تتسجل في الأمانات.");
        return;
      }

      if (hasCustodyFunding) {
        context.setError("تمويل المعاملة من الأمانة يحتاج إنترنت.");
        return;
      }

      if (context.receiptFile && payloads.length === 1) {
        context.setError("رفع المرفقات يحتاج اتصالاً بالإنترنت.");
        return;
      }

      const offlineSnapshot = await saveOfflineTransactionInserts({
        userId: user.id,
        payloads,
        categories: context.categories,
        snapshot: context.data,
      });

      applySnapshot(context, offlineSnapshot);
      context.resetTransactionForm();
      context.setMessage(
        payloads.length === 1
          ? "تم الحفظ محلياً — سيتم رفع العملية عند عودة الإنترنت."
          : `تم حفظ ${payloads.length} عمليات محلياً — سيتم رفعها عند عودة الإنترنت.`,
      );
      return;
    }

    if (hasCustodyFunding) {
      const { data: balanceRows } = await supabase
        .from("custody_wallet_balances")
        .select("custody_id, wallet_id, amount_remaining");
      const allocations = (balanceRows ?? []).map((row) => ({
        custody_id: row.custody_id as string,
        wallet_id: row.wallet_id as string,
        amount_remaining: Number(row.amount_remaining),
      }));

      for (const line of lines) {
        if (line.type !== "expense" || !line.custodyFunding?.length) {
          continue;
        }

        const wallet =
          context.data.wallets.find((row) => row.id === (line.walletId || context.walletId)) ??
          null;
        const personalAmount = personalShareFromFunding(
          line.amount,
          sumCustodyFunding(line.custodyFunding),
        );
        const check = checkPersonalAvailableSpend({
          wallet,
          transactions: context.data.balanceTransactions as Transaction[],
          allocations,
          amount: personalAmount,
        });

        if (check.exceeds) {
          const prompted = runPersonalAvailableSpendGuard({
            check,
            options: [],
            formatAmount: (value) => formatCurrency(value, context.data.currency),
            locale: "ar",
          });
          if (!prompted.proceed) {
            context.setSubmitting(false);
            return;
          }
        }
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
            custodyError instanceof Error ? custodyError.message : "تعذر تسجيل حركة الأمانة.",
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
                : "تعذر خصم التمويل من الأمانة.",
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
        await applyLoanCategoryTransaction(supabase, {
          category,
          type: savedTransaction.type,
          amount: Number(savedTransaction.amount),
          partyName: savedTransaction.note ?? "",
          walletId: savedTransaction.wallet_id ?? context.walletId,
          transactionDate: savedTransaction.transaction_date,
          transactionId: savedTransaction.id,
        });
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
      applySnapshot(context, nextSnapshot);
    }

    if (failedIndexes.length > 0 && savedTransactions.length > 0) {
      context.resetTransactionForm();
      context.setMessage(`اتحفظ ${savedTransactions.length}. فشل ${failedIndexes.length}.`);
      context.setError(`تعذر حفظ ${failedIndexes.length} سطر.`);
      context.router.refresh();
      return;
    }

    if (failedIndexes.length > 0) {
      throw new Error(`تعذر حفظ ${failedIndexes.length} سطر.`);
    }

    context.resetTransactionForm();
    const mixedHint = hasLoanLine
      ? "وتحديث الديون"
      : hasCustodyCategoryLine
        ? "وتحديث الأمانات"
        : "";
    context.setMessage(
      savedTransactions.length === 1
        ? mixedHint
          ? `تم حفظ العملية ${mixedHint}.`
          : "تم حفظ العملية بنجاح."
        : mixedHint
          ? `تم حفظ ${savedTransactions.length} عمليات ${mixedHint}.`
          : `تم حفظ ${savedTransactions.length} عمليات.`,
    );
    context.router.refresh();
  } catch (submitError) {
    context.setError(submitError instanceof Error ? submitError.message : "تعذر حفظ العمليات.");
  } finally {
    context.setSubmitting(false);
  }
}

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

    applySnapshot(context, nextSnapshot);
    context.setMessage(`تم استيراد ${(insertedRows ?? []).length} عملية بنجاح.`);
    context.router.refresh();
  } catch (importError) {
    context.setError(importError instanceof Error ? importError.message : "تعذر استيراد العمليات.");
  } finally {
    context.setSubmitting(false);
  }
}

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

      applySnapshot(context, offlineSnapshot);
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

    applySnapshot(context, nextSnapshot);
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
