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
    transactionDate: null,
    walletName: null,
  };
}

function totalRow(hit: ReceiptLineHit, hints: ImageCategoryHint[]) {
  return buildRow(hit.amount, hit.label || "إجمالي الفاتورة", hints, true);
}

function dedupeItemRows(itemHits: ReceiptLineHit[], hints: ImageCategoryHint[]) {
  const seen = new Set<string>();
  const rows: ParsedImageTransaction[] = [];

  for (const hit of itemHits) {
    // Bare numbers with no label/currency are usually qty, dates, or OCR junk.
    if (!hasUsefulLabel(hit.label) && !hit.hasCurrency && itemHits.length > 1) {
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

/**
 * Turn scored OCR line hits into expense drafts, preferring clear items
 * and falling back to totals when the receipt text is noisy.
 */
export function selectTransactionsFromHits(
  hits: ReceiptLineHit[],
  hints: ImageCategoryHint[],
): { transactions: ParsedImageTransaction[]; warnings: string[] } {
  const warnings: string[] = [];
  const strongHits = hits.filter((hit) => hit.score >= 2 || hit.isTotal || hit.hasCurrency);
  const workingHits = strongHits.length > 0 ? strongHits : hits;
  const itemHits = workingHits.filter((hit) => !hit.isTotal);
  const totalHits = workingHits.filter((hit) => hit.isTotal);

  let transactions: ParsedImageTransaction[] = [];

  if (itemHits.length >= 1) {
    transactions = dedupeItemRows(itemHits, hints);
    const itemSum = transactions.reduce((sum, row) => sum + (row.amount ?? 0), 0);

    if (transactions.length === 0 && totalHits.length > 0) {
      transactions = [totalRow(pickBestReceiptHit(totalHits), hints)];
      warnings.push("مالقيناش بنود واضحة — استخدمنا الإجمالي. راجعه قبل الحفظ.");
    } else if (transactions.length === 1 && totalHits.length > 0) {
      const bestTotal = pickBestReceiptHit(totalHits);
      if (bestTotal.amount > (transactions[0].amount ?? 0) * 1.5) {
        transactions = [totalRow(bestTotal, hints)];
        warnings.push("استخدمنا مبلغ الإجمالي لأن بنود الفاتورة مش واضحة كفاية.");
      }
    } else if (transactions.length >= 2 && totalHits.length > 0 && itemSum > 0) {
      const bestTotal = pickBestReceiptHit(totalHits);
      const ratio = itemSum / bestTotal.amount;
      const weakLabels = transactions.filter((row) => !hasUsefulLabel(row.note ?? "")).length;

      if (
        (ratio < 0.55 || ratio > 1.45) &&
        (weakLabels >= Math.ceil(transactions.length / 2) || transactions.length >= 6)
      ) {
        transactions = [totalRow(bestTotal, hints)];
        warnings.push("بنود الإيصال مش متطابقة مع الإجمالي — استخدمنا الإجمالي للمراجعة.");
      }
    } else if (transactions.length >= 6) {
      const labeled = transactions.filter((row) => hasUsefulLabel(row.note ?? ""));
      if (labeled.length <= 1) {
        const best = pickBestReceiptHit(workingHits);
        transactions = [buildRow(best.amount, best.label || best.line, hints, true)];
        warnings.push("الصورة فيها أرقام كتير مش واضحة — اخترنا أوضح مبلغ. راجعه قبل الحفظ.");
      }
    }
  } else if (totalHits.length > 0) {
    transactions = [totalRow(pickBestReceiptHit(totalHits), hints)];
    warnings.push("مالقيناش بنود واضحة — استخدمنا الإجمالي. راجعه قبل الحفظ.");
  } else if (workingHits.length > 0) {
    const best = pickBestReceiptHit(workingHits);
    transactions = [buildRow(best.amount, best.label || best.line, hints, true)];
    warnings.push("استخرجنا أوضح مبلغ ظاهر في الصورة. راجعه قبل الحفظ.");
  }

  if (transactions.length === 0) {
    warnings.push("قرأنا نص من الصورة لكن مقدرناش نحدد مبالغ بوضوح.");
  } else if (transactions.some((row) => row.amountNeedsReview || !row.categoryId)) {
    warnings.push("في سطور محتاجة مراجعة (المبلغ أو الفئة).");
  }

  return { transactions, warnings };
}
