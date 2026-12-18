import { translateMaybeCustodyMessage } from "@/lib/custody/message-keys";
import { translateMaybeDebtMessage } from "@/lib/debts/message-keys";
import { translateExpenseFeedback } from "@/lib/expenses/message-keys";

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Resolve custody/debt/expense feedback keys for expense command errors. */
export function translateExpenseCommandError(message: string, t: Translate) {
  if (message.startsWith("custody.")) {
    return translateMaybeCustodyMessage(message, t);
  }

  if (message.startsWith("debts.")) {
    return translateMaybeDebtMessage(message, t);
  }

  return translateExpenseFeedback(message, t);
}
