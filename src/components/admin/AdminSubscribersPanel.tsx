"use client";

import { useState } from "react";
import AdminSubscriberEditModal from "@/components/admin/AdminSubscriberEditModal";
import AdminSubscriberProfileModal from "@/components/admin/AdminSubscriberProfileModal";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { isSubscriberInactiveOverMonth } from "@/lib/admin/subscriber-activity";
import type { AdminSubscriberUpdate } from "@/lib/admin/subscriptions";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import { resolveSubscriptionStatus } from "@/lib/subscriptions/access";
import type { Profile } from "@/lib/types/database";

type AdminSubscribersPanelProps = {
  profiles: Profile[];
  query: string;
  onQueryChange: (value: string) => void;
  actingId: string | null;
  error: string | null;
  message: string | null;
  addons: SubscriptionAddon[];
  onSave: (input: AdminSubscriberUpdate) => Promise<boolean>;
  onDelete: (userId: string) => void;
  onSetProfileAddon: (input: {
    userId: string;
    featureKey: string;
    unlocked: boolean;
  }) => Promise<boolean>;
};

const statusTone = {
  trial: "bg-sky-100 text-sky-800",
  active: "bg-emerald-100 text-emerald-800",
  suspended: "bg-amber-100 text-amber-900",
  expired: "bg-rose-100 text-rose-800",
} as const;

export default function AdminSubscribersPanel({
  profiles,
  query,
  onQueryChange,
  actingId,
  error,
  message,
  addons,
  onSave,
  onDelete,
  onSetProfileAddon,
}: AdminSubscribersPanelProps) {
  const t = useTranslations();
  const { formatDate, locale } = useFormat();
  const [profileId, setProfileId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  const viewing = profiles.find((profile) => profile.id === profileId) ?? null;
  const editing = profiles.find((profile) => profile.id === editId) ?? null;

  function formatDateTime(value: string | null | undefined) {
    if (!value) {
      return "—";
    }

    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t("admin.subscribersTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("admin.subscribersDesc")}</p>
        </div>
        <label className="block w-full sm:max-w-xs">
          <span className="sr-only">{t("admin.subscribersSearch")}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t("admin.subscribersSearch")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
          />
        </label>
      </div>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error.startsWith("admin.") || error === "not_authenticated"
            ? t(error === "not_authenticated" ? "admin.errLoginRequired" : error)
            : error}
        </p>
      ) : null}
      {message === "saved" ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("admin.subscribersSaved")}
        </p>
      ) : null}
      {message === "deleted" ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("admin.subscribersDeleted")}
        </p>
      ) : null}

      {profiles.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t("admin.subscribersEmpty")}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersColName")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersColEmail")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersColStatus")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersColLastSignIn")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersColLastSeen")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersStartsOn")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersEndsOnLabel")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersNote")}</th>
                <th className="px-2 py-3 text-center font-medium">{t("admin.subscribersColActions")}</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((profile) => {
                const effective = resolveSubscriptionStatus(profile);
                const busy = actingId === profile.id;
                const inactive = isSubscriberInactiveOverMonth(profile);

                return (
                  <tr
                    key={profile.id}
                    className={`border-b border-slate-100 last:border-0 ${
                      inactive ? "bg-rose-50 text-rose-900" : ""
                    }`}
                  >
                    <td className="px-2 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setProfileId(profile.id)}
                        className={`font-medium underline-offset-2 hover:underline ${
                          inactive ? "text-rose-800" : "text-emerald-700"
                        }`}
                      >
                        {profile.full_name?.trim() || t("admin.accountsUnnamed")}
                      </button>
                    </td>
                    <td
                      className={`px-2 py-3 text-center ${inactive ? "text-rose-800" : "text-slate-600"}`}
                    >
                      {profile.email ?? "—"}
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[effective]}`}
                      >
                        {t(`admin.subscriptionStatus.${effective}`)}
                      </span>
                    </td>
                    <td
                      className={`px-2 py-3 text-center ${inactive ? "text-rose-800" : "text-slate-600"}`}
                    >
                      {formatDateTime(profile.last_sign_in_at)}
                    </td>
                    <td
                      className={`px-2 py-3 text-center font-medium ${
                        inactive ? "text-rose-700" : "text-slate-600"
                      }`}
                    >
                      {formatDateTime(profile.last_seen_at)}
                    </td>
                    <td
                      className={`px-2 py-3 text-center ${inactive ? "text-rose-800" : "text-slate-600"}`}
                    >
                      {profile.subscription_starts_on
                        ? formatDate(profile.subscription_starts_on)
                        : "—"}
                    </td>
                    <td
                      className={`px-2 py-3 text-center ${inactive ? "text-rose-800" : "text-slate-600"}`}
                    >
                      {profile.subscription_ends_on
                        ? formatDate(profile.subscription_ends_on)
                        : "—"}
                    </td>
                    <td
                      className={`max-w-[12rem] truncate px-2 py-3 text-center ${
                        inactive ? "text-rose-700" : "text-slate-500"
                      }`}
                    >
                      {profile.subscription_note?.trim() || "—"}
                    </td>
                    <td className="px-2 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          title={t("common.edit")}
                          aria-label={t("common.edit")}
                          disabled={busy}
                          onClick={() => setEditId(profile.id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-base hover:bg-slate-50 disabled:opacity-50"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          title={t("common.delete")}
                          aria-label={t("common.delete")}
                          disabled={busy || profile.is_admin}
                          onClick={() => {
                            if (
                              window.confirm(
                                t("admin.subscribersDeleteConfirm", {
                                  name:
                                    profile.full_name?.trim() ||
                                    profile.email ||
                                    t("admin.accountsUnnamed"),
                                }),
                              )
                            ) {
                              onDelete(profile.id);
                            }
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 text-base hover:bg-rose-50 disabled:opacity-50"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {viewing ? (
        <AdminSubscriberProfileModal profile={viewing} onClose={() => setProfileId(null)} />
      ) : null}

      {editing ? (
        <AdminSubscriberEditModal
          profile={editing}
          addons={addons}
          saving={actingId === editing.id}
          actingId={actingId}
          onClose={() => setEditId(null)}
          onSave={async (input) => {
            const ok = await onSave(input);
            if (ok) {
              setEditId(null);
            }
          }}
          onSetProfileAddon={onSetProfileAddon}
        />
      ) : null}
    </section>
  );
}
