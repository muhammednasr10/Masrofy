"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  formatAddonDateTime,
  unlockTargetLabel,
} from "@/lib/subscriptions/addon-display";
import type { AddonUnlockRequestAdminRow } from "@/lib/subscriptions/addon-requests";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

type AdminAddonRequestsPanelProps = {
  requests: AddonUnlockRequestAdminRow[];
  addons: SubscriptionAddon[];
  packs: SubscriptionAddonPack[];
  actingId: string | null;
  error: string | null;
  message: string | null;
  onResolve: (input: { requestId: string; approve: boolean }) => Promise<boolean>;
};

export default function AdminAddonRequestsPanel({
  requests,
  addons,
  packs,
  actingId,
  error,
  message,
  onResolve,
}: AdminAddonRequestsPanelProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { locale: formatLocale } = useFormat();
  const lang = locale === "en" ? "en" : "ar";

  const pending = requests.filter((row) => row.status === "pending");
  const recent = requests.filter((row) => row.status !== "pending").slice(0, 20);

  function labelFor(row: AddonUnlockRequestAdminRow) {
    return unlockTargetLabel(row, addons, packs, lang);
  }

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">{t("admin.requestsTitle")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("admin.requestsDesc")}</p>

        {error ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}
        {message === "request-resolved" ? (
          <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {t("admin.requestsResolved")}
          </p>
        ) : null}

        {pending.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            {t("admin.requestsEmpty")}
          </p>
        ) : (
          <ul className="mt-6 space-y-3">
            {pending.map((row) => {
              const busy = actingId === `request:${row.id}`;
              const target = labelFor(row);
              return (
                <li
                  key={row.id}
                  className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">
                        {row.profile_full_name || row.profile_email || row.user_id}
                      </p>
                      {row.profile_email ? (
                        <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
                          {row.profile_email}
                        </p>
                      ) : null}
                      <p className="mt-2 text-sm text-slate-700">
                        {row.pack_key
                          ? t("admin.requestsPackLabel", { name: target })
                          : t("admin.requestsFeatureLabel", { name: target })}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {formatAddonDateTime(row.created_at, formatLocale)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onResolve({ requestId: row.id, approve: true })}
                        className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {t("admin.requestsApprove")}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onResolve({ requestId: row.id, approve: false })}
                        className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                      >
                        {t("admin.requestsReject")}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {recent.length > 0 ? (
        <div className="rounded-3xl border border-white bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">{t("admin.requestsRecent")}</h3>
          <ul className="mt-4 space-y-2">
            {recent.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 px-4 py-3 text-sm"
              >
                <span className="text-slate-700">
                  {row.profile_full_name || row.profile_email || row.user_id} · {labelFor(row)}
                </span>
                <span
                  className={
                    row.status === "approved" ? "text-emerald-700" : "text-rose-700"
                  }
                >
                  {row.status === "approved"
                    ? t("admin.requestsStatusApproved")
                    : t("admin.requestsStatusRejected")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
