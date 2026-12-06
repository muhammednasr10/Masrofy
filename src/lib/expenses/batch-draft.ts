import { isCustodyLinkedCategory } from "@/lib/custody/custody-categories";
import { isLoanLinkedCategory } from "@/lib/debts/loan-categories";
import { activeDrafts } from "@/lib/expenses/draft-category-resolution";
import {
  parseCustodyFundingDraft,
  type CustodyFundingDraftLine,
  type CustodyFundingReadyLine,
} from "@/lib/custody/funding";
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
  /** Optional custody portions funding this expense. */
  custodyFunding?: CustodyFundingDraftLine[];
};

export type ReadyTransactionDraft = {
  type: TransactionDraftLine["type"];
  categoryId: string | null;
  amount: number;
  note: string | null;
  walletId?: string | null;
  transactionDate?: string | null;
  custodyFunding?: CustodyFundingReadyLine[];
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

export type DraftParseErrorField = "amount" | "category" | "note" | "funding";

export type DraftParseResult = {
  error: string | null;
  errorLineId?: string | null;
  errorField?: DraftParseErrorField | null;
  lines: ReadyTransactionDraft[];
};

function parseFail(
  error: string,
  lineId: string,
  errorField: DraftParseErrorField,
): DraftParseResult {
  return { error, errorLineId: lineId, errorField, lines: [] };
}

export function parseTransactionDrafts(
  lines: TransactionDraftLine[],
  categories: Array<Pick<Category, "id" | "name"> & { special_key?: string | null }> = [],
): DraftParseResult {
  const ready: ReadyTransactionDraft[] = [];
  const byId = new Map(categories.map((category) => [category.id, category]));

  for (const line of activeDrafts(lines)) {
    if (isBlankLine(line)) {
      continue;
    }

    if (line.amountNeedsReview) {
      return parseFail("في مبالغ محتاجة مراجعة قبل الحفظ.", line.id, "amount");
    }

    const amount = Number(line.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return parseFail("اكتب مبلغ أكبر من صفر في كل سطر.", line.id, "amount");
    }

    if (line.type === "expense" && !line.categoryId) {
      return parseFail("اختَر فئة لكل مصروف.", line.id, "category");
    }

    const category = line.categoryId ? byId.get(line.categoryId) : null;
    if (isLoanLinkedCategory(category) && !line.note.trim()) {
      return parseFail("اختَر أو اكتب الجهة لفئة السلفة.", line.id, "note");
    }

    if (isCustodyLinkedCategory(category) && !line.note.trim()) {
      return parseFail("اختَر أو اكتب صاحب الأمانة لفئة الأمانة.", line.id, "note");
    }

    const funding =
      line.type === "expense"
        ? parseCustodyFundingDraft(line.custodyFunding)
        : { error: null, lines: [] as CustodyFundingReadyLine[] };

    if (funding.error) {
      return parseFail(funding.error, line.id, "funding");
    }

    if (funding.lines.length > 0) {
      const custodyTotal = funding.lines.reduce((sum, row) => sum + row.amount, 0);
      if (custodyTotal > amount + 0.001) {
        return parseFail(
          "مجموع التمويل من الأمانات أكبر من مبلغ المعاملة.",
          line.id,
          "funding",
        );
      }
    }

    ready.push({
      type: line.type,
      categoryId: line.categoryId || null,
      amount,
      note: line.note.trim() || null,
      walletId: line.walletId || null,
      transactionDate: line.transactionDate || null,
      custodyFunding: funding.lines.length > 0 ? funding.lines : undefined,
    });
  }

  if (ready.length === 0) {
    return { error: "أضف معاملة واحدة على الأقل.", errorLineId: null, errorField: null, lines: [] };
  }

  return { error: null, errorLineId: null, errorField: null, lines: ready };
}
