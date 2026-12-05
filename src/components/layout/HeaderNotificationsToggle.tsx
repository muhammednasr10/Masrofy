"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  areDueNotificationsOptedOut,
  setDueNotificationsOptOut,
} from "@/hooks/useDueRecurringNotifications";
import {
  getNotificationPermission,
  requestNotificationPermission,
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} from "@/lib/notifications/permission";

function BellOnIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path
        d="M6 9a6 6 0 1 1 12 0c0 3.2 1.2 4.6 1.8 5.2.4.4.2 1.3-.5 1.3H4.7c-.7 0-.9-.9-.5-1.3C4.8 13.6 6 12.2 6 9Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M10 18a2 2 0 0 0 4 0"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BellOffIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path
        d="M6 9a6 6 0 0 1 10.5-3.9M18 13.2V9c0-.7-.1-1.3-.3-1.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M4.7 15.5c-.4.4-.2 1.3.5 1.3h11.3M10 18a2 2 0 0 0 4 0M4 4l16 16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const iconButtonClass =
  "relative flex h-10 w-10 items-center justify-center rounded-2xl border transition disabled:opacity-60";

export default function HeaderNotificationsToggle() {
  const t = useTranslations();
  const [permission, setPermission] = useState<ReturnType<typeof getNotificationPermission>>("unsupported");
  const [optedOut, setOptedOut] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPermission(getNotificationPermission());
    setOptedOut(areDueNotificationsOptedOut());
  }, []);

  if (permission === "unsupported") {
    return null;
  }

  const enabled = permission === "granted" && !optedOut;
  const blocked = permission === "denied";

  async function handleToggle() {
    if (blocked || busy) {
      return;
    }

    setBusy(true);

    try {
      if (enabled) {
        setDueNotificationsOptOut(true);
        setOptedOut(true);
        await unsubscribeFromPushNotifications();
      } else {
        const nextPermission = await requestNotificationPermission();
        setPermission(nextPermission);
        setDueNotificationsOptOut(false);
        setOptedOut(false);

        if (nextPermission === "granted") {
          await subscribeToPushNotifications();
        }
      }
    } finally {
      setBusy(false);
    }
  }

  const label = blocked
    ? t("account.notificationsBlocked")
    : enabled
      ? t("account.notificationsDisable")
      : t("account.notificationsEnable");

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={busy || blocked}
      aria-pressed={enabled}
      aria-label={label}
      title={label}
      className={`${iconButtonClass} ${
        enabled
          ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          : blocked
            ? "border-amber-200 bg-amber-50 text-amber-700"
            : "border-slate-200 text-slate-600 hover:bg-slate-50"
      }`}
    >
      {enabled ? <BellOnIcon className="h-5 w-5" /> : <BellOffIcon className="h-5 w-5" />}
    </button>
  );
}
