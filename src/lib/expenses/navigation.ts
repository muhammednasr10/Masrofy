export const ADD_EXPENSE_QUERY = "add";
export const ADD_AMOUNT_QUERY = "amount";
export const ADD_CATEGORY_QUERY = "category";
export const ADD_NOTE_QUERY = "note";
export const ADD_DATE_QUERY = "date";

export type AddExpensePrefill = {
  amount?: string | null;
  categoryId?: string | null;
  note?: string | null;
  transactionDate?: string | null;
};

export function buildAddExpenseHref(prefill: AddExpensePrefill = {}) {
  const params = new URLSearchParams();
  params.set(ADD_EXPENSE_QUERY, "1");

  if (prefill.amount) {
    params.set(ADD_AMOUNT_QUERY, prefill.amount);
  }
  if (prefill.categoryId) {
    params.set(ADD_CATEGORY_QUERY, prefill.categoryId);
  }
  if (prefill.note) {
    params.set(ADD_NOTE_QUERY, prefill.note);
  }
  if (prefill.transactionDate) {
    params.set(ADD_DATE_QUERY, prefill.transactionDate);
  }

  return `/expenses?${params.toString()}`;
}

export function readAddExpensePrefill(searchParams: URLSearchParams): AddExpensePrefill | null {
  if (searchParams.get(ADD_EXPENSE_QUERY) !== "1") {
    return null;
  }

  return {
    amount: searchParams.get(ADD_AMOUNT_QUERY),
    categoryId: searchParams.get(ADD_CATEGORY_QUERY),
    note: searchParams.get(ADD_NOTE_QUERY),
    transactionDate: searchParams.get(ADD_DATE_QUERY),
  };
}
