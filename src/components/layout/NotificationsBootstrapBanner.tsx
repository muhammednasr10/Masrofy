"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  clearNotificationsPendingEnable,
  enableNotificationsForNewAccount,
  hasNotificationsPendingEnable,
} from "@/lib/notifications/defaults";
import { getNotificationPermission } from "@/lib/notifications/permission";

export default function NotificationsBootstrapBanner() {
  const t = useTranslations();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const permission = getNotificationPermission();
    setVisible(hasNotificationsPendingEnable() && permission === "default");
  }, []);

  if (!visible) {
    return null;
  }

  async function handleEnable() {
    setBusy(true);
    const result = await enableNotificationsForNewAccount();
    setBusy(false);

    if (result.granted || result.permission !== "default") {
      setVisible(false);
    }
  }

  function handleDismiss() {
    clearNotificationsPendingEnable();
    setVisible(false);
  }

  return (
    <div className="border-b border-emerald-100 bg-emerald-50 px-4 py-3">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-emerald-900">{t("account.notificationsBootstrapHint")}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleEnable()}
            className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {t("account.notificationsEnable")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDismiss}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
          >
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
