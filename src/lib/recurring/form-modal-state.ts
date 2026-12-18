import {
  emptyRecurringForm,
  recurringToFormState,
  type RecurringFormState,
} from "@/lib/recurring/form";
import type { RecurringTransaction } from "@/lib/types/database";

export function initialRecurringFormState(
  defaultWalletId: string,
  categoryId: string,
): RecurringFormState {
  return emptyRecurringForm(defaultWalletId, categoryId);
}

export function recurringFormModalClosedState(defaultWalletId: string, categoryId: string) {
  return {
    editingId: null as string | null,
    form: emptyRecurringForm(defaultWalletId, categoryId),
  };
}

export function recurringFormModalAddState(defaultWalletId: string, categoryId: string) {
  return recurringFormModalClosedState(defaultWalletId, categoryId);
}

export function recurringFormModalEditState(recurring: RecurringTransaction) {
  return {
    editingId: recurring.id,
    form: recurringToFormState(recurring),
  };
}