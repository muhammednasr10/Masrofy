import { formatLocalDate } from "@/lib/calendar/dates";

/** Safety cap for rich list queries (joined rows). */
export const TRANSACTION_LIST_HARD_LIMIT = 2000;

/** How far back rich expense lists load relative to "today". */
export const TRANSACTION_HISTORY_MONTHS = 18;

export const BALANCE_TRANSACTION_COLUMNS =
  "id, wallet_id, amount, type, transfer_role, transaction_date" as const;

/**
 * Lower bound for rich transaction lists. Always includes the selected month
 * start when the user navigates into older history.
 */
export function transactionListLowerBound(
  monthStart: string,
  referenceDate = new Date(),
  monthsBack = TRANSACTION_HISTORY_MONTHS,
): string {
  const floor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() - monthsBack,
    referenceDate.getDate(),
  );
  const floorKey = formatLocalDate(floor);
  return monthStart < floorKey ? monthStart : floorKey;
}
