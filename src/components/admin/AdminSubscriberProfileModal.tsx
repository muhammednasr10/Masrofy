"use client";

import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { Profile } from "@/lib/types/database";

export default function AdminSubscriberProfileModal({
  profile,
  onClose,
}: {
  profile: Profile;
  onClose: () => void;
}) {
  const t = useTranslations();
  const { formatDate, locale } = useFormat();

  function formatDateTime(value: string | null | undefined) {
    if (!value) {
      return "—";
    }

    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  }

  const rows = [
    {
      label: t("admin.subscribersColName"),
      value: profile.full_name?.trim() || t("admin.accountsUnnamed"),
    },
    {
      label: t("admin.subscribersPhone"),
      value: profile.phone?.trim() || "—",
    },
    {
      label: t("admin.subscribersColEmail"),
      value: profile.email ?? "—",
    },
    {
      label: t("admin.subscribersColLastSignIn"),
      value: formatDateTime(profile.last_sign_in_at),
    },
    {
      label: t("admin.subscribersColLastSeen"),
      value: formatDateTime(profile.last_seen_at),
    },
    {
      label: t("admin.subscribersColCreated"),
      value: formatDate(profile.created_at),
    },
  ];

  return (
    <ModalShell onClose={onClose} maxWidthClassName="sm:max-w-md" dialog>
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {t("admin.subscribersProfileTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t("admin.subscribersProfileDesc")}</p>
        </div>

        <dl className="space-y-3 rounded-2xl bg-slate-50 p-4">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-3">
              <dt className="text-sm text-slate-500">{row.label}</dt>
              <dd className="text-sm font-medium text-slate-900">{row.value}</dd>
            </div>
          ))}
        </dl>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {t("common.close")}
        </button>
      </div>
    </ModalShell>
  );
}
