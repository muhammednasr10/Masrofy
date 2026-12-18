import type { Transaction } from "@/lib/types/database";

export type WeeklyDigest = {
  expenseTotal: number;
  incomeTotal: number;
  transactionCount: number;
  topCategoryName: string | null;
  topCategoryAmount: number;
  weekStart: string;
  weekEnd: string;
};

function toDay(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function getCurrentWeekRange(referenceDate = new Date()) {
  const end = new Date(referenceDate);
  end.setHours(12, 0, 0, 0);
  const start = new Date(end);
  const day = start.getDay(); // 0 Sun
  const diffToSaturday = (day + 1) % 7; // week starts Saturday (Egypt-friendly)
  start.setDate(start.getDate() - diffToSaturday);
  return { weekStart: toDay(start), weekEnd: toDay(end) };
}

export function buildWeeklyDigest(
  transactions: Array<Pick<Transaction, "type" | "amount" | "transaction_date" | "category_id"> & {
    categories?: { name?: string | null } | null;
  }>,
  referenceDate = new Date(),
  options?: { uncategorizedLabel?: string },
): WeeklyDigest {
  const uncategorizedLabel = options?.uncategorizedLabel ?? "Category";
  const { weekStart, weekEnd } = getCurrentWeekRange(referenceDate);
  let expenseTotal = 0;
  let incomeTotal = 0;
  let transactionCount = 0;
  const byCategory = new Map<string, { name: string; amount: number }>();

  for (const row of transactions) {
    if (row.transaction_date < weekStart || row.transaction_date > weekEnd) {
      continue;
    }
    if (row.type !== "expense" && row.type !== "income") {
      continue;
    }

    transactionCount += 1;
    const amount = Number(row.amount) || 0;

    if (row.type === "expense") {
      expenseTotal += amount;
      const key = row.category_id ?? "unknown";
      const current = byCategory.get(key) ?? {
        name: row.categories?.name?.trim() || uncategorizedLabel,
        amount: 0,
      };
      current.amount += amount;
      byCategory.set(key, current);
    } else {
      incomeTotal += amount;
    }
  }

  const top = [...byCategory.values()].sort((a, b) => b.amount - a.amount)[0] ?? null;

  return {
    expenseTotal,
    incomeTotal,
    transactionCount,
    topCategoryName: top?.name ?? null,
    topCategoryAmount: top?.amount ?? 0,
    weekStart,
    weekEnd,
  };
}
