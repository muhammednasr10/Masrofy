import { isLoanLinkedCategory } from "@/lib/debts/loan-categories";
import { activeDrafts } from "@/lib/expenses/draft-category-resolution";
import type { Category, TransactionType } from "@/lib/types/database";

export type TransactionDraftLine = {
  id: string;
  type: Extract<TransactionType, "expense" | "income">;
  categoryId: string;
  amount: string;
  note: string;
  /** Extracted label when categoryId is still unresolved. */
  categoryName?: string | null;
  walletId?: string;
  transactionDate?: string;
  /** Unclear amount from image/voice — must be filled before save. */
  amountNeedsReview?: boolean;
  excluded?: boolean;
};

export type ReadyTransactionDraft = {
  type: TransactionDraftLine["type"];
  categoryId: string | null;
  amount: number;
  note: string | null;
  walletId?: string | null;
  transactionDate?: string | null;
};

export function createTransactionDraftLine(
  type: TransactionDraftLine["type"] = "expense",
): TransactionDraftLine {
  return {
    id: crypto.randomUUID(),
    type,
    categoryId: "",
    amount: "",
    note: "",
  };
}

function isBlankLine(line: TransactionDraftLine) {
  return !line.amount.trim() && !line.note.trim() && !line.categoryId && !line.categoryName;
}

export function summarizeDraftTotals(lines: TransactionDraftLine[]) {
  let expenseTotal = 0;
  let incomeTotal = 0;
  let expenseCount = 0;
  let incomeCount = 0;
  let incompleteCount = 0;

  for (const line of activeDrafts(lines)) {
    if (isBlankLine(line)) {
      continue;
    }

    const amount = Number(line.amount);
    const incomplete =
      Boolean(line.amountNeedsReview) || !Number.isFinite(amount) || amount <= 0;

    if (incomplete) {
      incompleteCount += 1;
      continue;
    }

    if (line.type === "income") {
      incomeTotal += amount;
      incomeCount += 1;
    } else {
      expenseTotal += amount;
      expenseCount += 1;
    }
  }

  return {
    expenseTotal: Math.round(expenseTotal * 100) / 100,
    incomeTotal: Math.round(incomeTotal * 100) / 100,
    expenseCount,
    incomeCount,
    incompleteCount,
    readyCount: expenseCount + incomeCount,
  };
}

export function parseTransactionDrafts(
  lines: TransactionDraftLine[],
  categories: Array<Pick<Category, "id" | "name"> & { special_key?: string | null }> = [],
) {
  const ready: ReadyTransactionDraft[] = [];
  const byId = new Map(categories.map((category) => [category.id, category]));

  for (const line of activeDrafts(lines)) {
    if (isBlankLine(line)) {
      continue;
    }

    if (line.amountNeedsReview) {
      return {
        error: "في مبالغ محتاجة مراجعة قبل الحفظ.",
        lines: [] as ReadyTransactionDraft[],
      };
    }

    const amount = Number(line.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return { error: "اكتب مبلغ أكبر من صفر في كل سطر.", lines: [] as ReadyTransactionDraft[] };
    }

    if (line.type === "expense" && !line.categoryId) {
      return { error: "اختَر فئة لكل مصروف.", lines: [] as ReadyTransactionDraft[] };
    }

    const category = line.categoryId ? byId.get(line.categoryId) : null;
    if (isLoanLinkedCategory(category) && !line.note.trim()) {
      return { error: "اختَر أو اكتب الجهة لفئة السلفة.", lines: [] as ReadyTransactionDraft[] };
    }

    ready.push({
      type: line.type,
      categoryId: line.categoryId || null,
      amount,
      note: line.note.trim() || null,
      walletId: line.walletId || null,
      transactionDate: line.transactionDate || null,
    });
  }

  if (ready.length === 0) {
    return { error: "أضف معاملة واحدة على الأقل.", lines: [] as ReadyTransactionDraft[] };
  }

  return { error: null, lines: ready };
}
