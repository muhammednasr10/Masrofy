import { findBestCategoryInText } from "@/lib/expenses/voice-parse-match";
import type {
  ImageCategoryHint,
  ParsedImageTransaction,
} from "@/lib/expenses/image-parse-types";
import {
  pickBestReceiptHit,
  type ReceiptLineHit,
} from "@/lib/expenses/image-receipt-amount";
import { hasUsefulLabel, stripCurrencyMarkers } from "@/lib/expenses/image-receipt-text";

function buildRow(
  amount: number,
  label: string,
  hints: ImageCategoryHint[],
  needsReview: boolean,
  transactionDate: string | null = null,
): ParsedImageTransaction {
  const note = stripCurrencyMarkers(label);
  const category = findBestCategoryInText(note || label, hints);

  return {
    type: "expense",
    amount,
    amountNeedsReview: needsReview || !category,
    categoryId: category?.id ?? null,
    categoryName: category?.name ?? null,
    note: note || null,
    transactionDate,
    walletName: null,
  };
}

function totalRow(hit: ReceiptLineHit, hints: ImageCategoryHint[]) {
  return buildRow(hit.amount, hit.label || "إجمالي الفاتورة", hints, true);
}

function dedupeLabeledItems(itemHits: ReceiptLineHit[], hints: ImageCategoryHint[]) {
  const seen = new Set<string>();
  const rows: ParsedImageTransaction[] = [];

  for (const hit of itemHits) {
    if (!hasUsefulLabel(hit.label) && !hit.hasCurrency) {
      continue;
    }

    // Currency-only lines without letters are usually a lone total already handled separately.
    if (!hasUsefulLabel(hit.label) && hit.hasCurrency) {
      continue;
    }

    const key = `${hit.amount}|${hit.label.toLowerCase()}`;
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    rows.push(buildRow(hit.amount, hit.label, hints, hit.score < 3));
  }

  return rows;
}

function amountsMatchTotal(itemSum: number, total: number) {
  if (!(total > 0) || !(itemSum > 0)) {
    return false;
  }

  const ratio = itemSum / total;
  return ratio >= 0.9 && ratio <= 1.1;
}

/**
 * Prefer a clear receipt total unless labeled line items add up to that total.
 * This keeps noisy Tesseract output usable for Egyptian receipts.
 */
function applyReceiptCategoryFallback(
  transactions: ParsedImageTransaction[],
  hints: ImageCategoryHint[],
  receiptText?: string,
) {
  const fallbackText = receiptText?.trim();
  if (!fallbackText) {
    return transactions;
  }

  const fallback = findBestCategoryInText(fallbackText, hints);
  if (!fallback) {
    return transactions;
  }

  return transactions.map((row) =>
    row.categoryId
      ? row
      : {
          ...row,
          categoryId: fallback.id,
          categoryName: fallback.name,
        },
  );
}

export function selectTransactionsFromHits(
  hits: ReceiptLineHit[],
  hints: ImageCategoryHint[],
  receiptText?: string,
): { transactions: ParsedImageTransaction[]; warnings: string[] } {
  const warnings: string[] = [];
  const strongHits = hits.filter((hit) => hit.score >= 2 || hit.isTotal || hit.hasCurrency);
  const workingHits = strongHits.length > 0 ? strongHits : hits;
  const itemHits = workingHits.filter((hit) => !hit.isTotal);
  const totalHits = workingHits.filter((hit) => hit.isTotal);
  const labeledRows = dedupeLabeledItems(itemHits, hints);
  const itemSum = labeledRows.reduce((sum, row) => sum + (row.amount ?? 0), 0);

  let transactions: ParsedImageTransaction[] = [];

  if (totalHits.length > 0) {
    const bestTotal = pickBestReceiptHit(totalHits);

    if (labeledRows.length >= 2 && amountsMatchTotal(itemSum, bestTotal.amount)) {
      transactions = labeledRows;
    } else if (labeledRows.length === 1 && amountsMatchTotal(itemSum, bestTotal.amount)) {
      transactions = labeledRows;
    } else {
      transactions = [totalRow(bestTotal, hints)];
      if (labeledRows.length > 0) {
        warnings.push("استخدمنا إجمالي الفاتورة لأن البنود مش متطابقة بوضوح. عدّل المبلغ لو محتاج.");
      } else {
        warnings.push("استخدمنا إجمالي الفاتورة من الصورة. راجعه وعدّله لو محتاج.");
      }
    }
  } else if (labeledRows.length > 0) {
    transactions = labeledRows;
  } else if (workingHits.length > 0) {
    const best = pickBestReceiptHit(workingHits);
    transactions = [buildRow(best.amount, best.label || best.line, hints, true)];
    warnings.push("استخرجنا أوضح مبلغ ظاهر في الصورة. راجعه قبل الحفظ.");
  }

  transactions = applyReceiptCategoryFallback(transactions, hints, receiptText);

  if (transactions.length === 0) {
    warnings.push("قرأنا نص من الصورة لكن مقدرناش نحدد مبالغ بوضوح.");
  } else if (transactions.some((row) => row.amountNeedsReview || !row.categoryId)) {
    warnings.push("عدّل المبلغ أو الفئة تحت لو محتاج قبل ما تكمل.");
  }

  return { transactions, warnings };
}
