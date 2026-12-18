import type { DashboardAlert } from "@/lib/alerts/dashboard";
import { readLocalStorageItem, writeLocalStorageItem } from "@/lib/browser/local-storage";

const STORAGE_PREFIX = "masrofy-budget-notified:";

function monthKey(referenceDate = new Date()) {
  return `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, "0")}`;
}

function notifiedKey(alertId: string, referenceDate?: Date) {
  return `${STORAGE_PREFIX}${monthKey(referenceDate)}:${alertId}`;
}

export function buildBudgetNotificationCopy(alert: DashboardAlert, _locale: "ar" | "en" = "ar") {
  return {
    title: alert.title,
    body: alert.description,
    tag: `budget:${alert.id}:${monthKey()}`,
    url: alert.href || "/plan",
  };
}

export function isBudgetAlert(alert: DashboardAlert) {
  return alert.id === "plan-over-budget" || alert.id.startsWith("category-budget-");
}

/** Local (and SW) notifications for near/over-budget alerts — once per alert per month. */
export async function notifyBudgetAlerts(
  alerts: DashboardAlert[],
  locale: "ar" | "en",
  referenceDate = new Date(),
) {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const pending = alerts.filter((alert) => {
    if (!isBudgetAlert(alert)) {
      return false;
    }
    return readLocalStorageItem(notifiedKey(alert.id, referenceDate)) !== "1";
  });

  if (pending.length === 0) {
    return;
  }

  const registration =
    "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;

  await Promise.all(
    pending.map(async (alert) => {
      const copy = buildBudgetNotificationCopy(alert, locale);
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

      writeLocalStorageItem(notifiedKey(alert.id, referenceDate), "1");
    }),
  );
}
