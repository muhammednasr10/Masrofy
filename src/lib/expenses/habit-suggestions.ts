import type { Category, Transaction } from "@/lib/types/database";

export type HabitSuggestion = {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  amount: number;
  count: number;
  note: string | null;
};

function roundAmount(amount: number) {
  return Math.round(amount);
}

/**
 * Suggest frequent expense habits from recent history.
 * Groups by category + rounded amount so "أوبر 50" can surface quickly.
 */
export function buildHabitSuggestions(
  transactions: Array<Pick<Transaction, "id" | "type" | "amount" | "category_id" | "note">>,
  categories: Array<Pick<Category, "id" | "name" | "icon">>,
  limit = 3,
): HabitSuggestion[] {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const counts = new Map<
    string,
    { categoryId: string; amount: number; note: string | null; count: number }
  >();

  for (const row of transactions) {
    if (row.type !== "expense" || !row.category_id || !(row.amount > 0)) {
      continue;
    }

    const amount = roundAmount(Number(row.amount));
    if (!(amount > 0)) {
      continue;
    }

    const key = `${row.category_id}:${amount}`;
    const current = counts.get(key);
    if (current) {
      current.count += 1;
      continue;
    }

    counts.set(key, {
      categoryId: row.category_id,
      amount,
      note: row.note?.trim() || null,
      count: 1,
    });
  }

  return [...counts.values()]
    .filter((entry) => entry.count >= 2)
    .sort((left, right) => right.count - left.count || right.amount - left.amount)
    .slice(0, limit)
    .map((entry) => {
      const category = categoryById.get(entry.categoryId);
      return {
        id: `${entry.categoryId}:${entry.amount}`,
        categoryId: entry.categoryId,
        categoryName: category?.name ?? "فئة",
        categoryIcon: category?.icon ?? "📦",
        amount: entry.amount,
        count: entry.count,
        note: entry.note,
      };
    });
}
