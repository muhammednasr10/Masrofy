import type { RecurringTransaction } from "@/lib/types/database";
import { sortRecurringsByDue, upsertSortedRecurring } from "@/lib/recurring/mutations";

export function upsertRecurringInList(
  current: RecurringTransaction[],
  saved: RecurringTransaction,
  editingId: string | null,
) {
  return upsertSortedRecurring(current, saved, editingId);
}

export function replaceRecurringInList(
  current: RecurringTransaction[],
  recurringId: string,
  updated: RecurringTransaction,
) {
  return current.map((item) => (item.id === recurringId ? updated : item));
}

export function dropRecurringFromList(current: RecurringTransaction[], id: string) {
  return current.filter((item) => item.id !== id);
}

export function applyDueResultToList(
  current: RecurringTransaction[],
  recurringId: string,
  updatedRecurring: RecurringTransaction,
) {
  return sortRecurringsByDue(
    current.map((item) => (item.id === recurringId ? updatedRecurring : item)),
  );
}