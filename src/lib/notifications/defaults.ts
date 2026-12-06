import {
  DEFAULT_DAILY_REMINDER,
  loadDailyReminderSettings,
  saveDailyReminderSettings,
} from "@/lib/notifications/daily-reminder";
import {
  getNotificationPermission,
  requestNotificationPermission,
  subscribeToPushNotifications,
} from "@/lib/notifications/permission";
import { setDueNotificationsOptOut } from "@/hooks/useDueRecurringNotifications";

const PENDING_ENABLE_KEY = "masrofy:notifications-pending-enable";

export function applyDefaultNotificationPreferences() {
  setDueNotificationsOptOut(false);

  const reminder = loadDailyReminderSettings();
  saveDailyReminderSettings({
    ...DEFAULT_DAILY_REMINDER,
    ...reminder,
    enabled: true,
  });
}

export function markNotificationsPendingEnable() {
  try {
    window.localStorage.setItem(PENDING_ENABLE_KEY, "1");
  } catch {
    // Ignore storage failures.
  }
}

export function clearNotificationsPendingEnable() {
  try {
    window.localStorage.removeItem(PENDING_ENABLE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function hasNotificationsPendingEnable() {
  try {
    return window.localStorage.getItem(PENDING_ENABLE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Call from a user gesture when possible (e.g. register submit). */
export async function enableNotificationsForNewAccount() {
  applyDefaultNotificationPreferences();

  const permission = getNotificationPermission();

  if (permission === "unsupported") {
    clearNotificationsPendingEnable();
    return { permission, granted: false };
  }

  if (permission === "granted") {
    await subscribeToPushNotifications();
    clearNotificationsPendingEnable();
    return { permission, granted: true };
  }

  if (permission === "denied") {
    markNotificationsPendingEnable();
    return { permission, granted: false };
  }

  const nextPermission = await requestNotificationPermission();

  if (nextPermission === "granted") {
    await subscribeToPushNotifications();
    clearNotificationsPendingEnable();
    return { permission: nextPermission, granted: true };
  }

  markNotificationsPendingEnable();
  return { permission: nextPermission, granted: false };
}
