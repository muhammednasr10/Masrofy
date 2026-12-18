import type { RecurringTransaction } from "@/lib/types/database";
import { buildAddExpenseHref } from "@/lib/expenses/navigation";
import { translatorForLocale } from "@/lib/i18n/locale-translator";

const STORAGE_PREFIX = "masrofy-due-notified:";

function notifiedKey(recurring: RecurringTransaction) {
  return `${STORAGE_PREFIX}${recurring.id}:${recurring.next_due_date}`;
}

function wasNotified(recurring: RecurringTransaction) {
  try {
    return localStorage.getItem(notifiedKey(recurring)) === "1";
  } catch {
    return false;
  }
}

function markNotified(recurring: RecurringTransaction) {
  try {
    localStorage.setItem(notifiedKey(recurring), "1");
  } catch {
    // Ignore quota / private mode failures.
  }
}

export function buildDueExpenseHref(recurring: RecurringTransaction) {
  return buildAddExpenseHref({
    amount: String(recurring.amount),
    categoryId: recurring.category_id,
    note: recurring.title,
    transactionDate: recurring.next_due_date,
  });
}

export function buildDueNotificationCopy(
  recurring: RecurringTransaction,
  locale: "ar" | "en",
) {
  const t = translatorForLocale(locale);
  const bodyKey =
    recurring.type === "income" ? "recurring.dueBodyIncome" : "recurring.dueBodyExpense";

  return {
    title: t("recurring.dueTitle", { title: recurring.title }),
    body: t(bodyKey),
    tag: `due:${recurring.id}:${recurring.next_due_date}`,
    url: buildDueExpenseHref(recurring),
  };
}

export async function notifyDueRecurringTransactions(
  recurrings: RecurringTransaction[],
  locale: "ar" | "en",
) {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const pending = recurrings.filter((item) => !wasNotified(item));

  if (pending.length === 0) {
    return;
  }

  const registration =
    "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;

  await Promise.all(
    pending.map(async (recurring) => {
      const copy = buildDueNotificationCopy(recurring, locale);
      const options: NotificationOptions = {
        body: copy.body,
        tag: copy.tag,
        icon: "/icons/icon-192.png",
        data: { url: copy.url },
      };

      if (registration) {
        await registration.showNotification(copy.title, options);
      } else {
        new Notification(copy.title, options);
      }

      markNotified(recurring);
    }),
  );
}
