"use client";

import { useOfflineSync } from "@/hooks/useOfflineSync";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { OFFLINE_CAPABILITIES, OFFLINE_NOT_YET } from "@/lib/offline/capabilities";

export default function OfflineBanner() {
  const { online, pendingCount, syncing } = useOfflineSync();
  const t = useTranslations();
  const { locale } = useLocale();
  const lang = locale === "en" ? "en" : "ar";

  if (online && pendingCount === 0 && !syncing) {
    return null;
  }

  return (
    <div
      className={`border-b px-4 py-2 text-center text-sm ${
        online
          ? "border-emerald-100 bg-emerald-50 text-emerald-800"
          : "border-amber-100 bg-amber-50 text-amber-900"
      }`}
    >
      {!online ? (
        <div className="mx-auto max-w-3xl space-y-1">
          <p>{t("offline.offlineMessage")}</p>
          <p className="text-xs opacity-90">
            {t("offline.worksLabel")}: {OFFLINE_CAPABILITIES[lang].join(" · ")}
          </p>
          <p className="text-xs opacity-80">
            {t("offline.notYetLabel")}: {OFFLINE_NOT_YET[lang].join(" · ")}
          </p>
        </div>
      ) : syncing ? (
        <p>{t("offline.syncing")}</p>
      ) : pendingCount > 0 ? (
        <p>{t("offline.pending", { count: pendingCount })}</p>
      ) : null}
    </div>
  );
}
