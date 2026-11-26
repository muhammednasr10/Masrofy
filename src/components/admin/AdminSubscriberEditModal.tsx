"use client";

import { FormEvent, useState } from "react";
import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { AdminSubscriberUpdate } from "@/lib/admin/subscriptions";
import { SUBSCRIPTION_STATUSES } from "@/lib/subscriptions/access";
import type { Profile, SubscriptionStatus } from "@/lib/types/database";

export default function AdminSubscriberEditModal({
  profile,
  saving,
  onClose,
  onSave,
}: {
  profile: Profile;
  saving: boolean;
  onClose: () => void;
  onSave: (input: AdminSubscriberUpdate) => void | Promise<void>;
}) {
  const t = useTranslations();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [status, setStatus] = useState<SubscriptionStatus>(profile.subscription_status);
  const [startsOn, setStartsOn] = useState(profile.subscription_starts_on?.slice(0, 10) ?? "");
  const [endsOn, setEndsOn] = useState(profile.subscription_ends_on?.slice(0, 10) ?? "");
  const [note, setNote] = useState(profile.subscription_note ?? "");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSave({
      userId: profile.id,
      fullName: fullName.trim(),
      phone: phone.trim(),
      status,
      startsOn: startsOn || null,
      endsOn: endsOn || null,
      note: note.trim() || null,
    });
  }

  return (
    <ModalShell onClose={onClose} maxWidthClassName="sm:max-w-lg" dialog>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{t("admin.subscribersEditTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("admin.subscribersEditDesc")}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">{t("admin.subscribersColName")}</span>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">{t("admin.subscribersPhone")}</span>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              className="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">{t("admin.subscribersColStatus")}</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as SubscriptionStatus)}
              className="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              {SUBSCRIPTION_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {t(`admin.subscriptionStatus.${item}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">{t("admin.subscribersStartsOn")}</span>
            <input
              type="date"
              value={startsOn}
              onChange={(event) => setStartsOn(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">
              {t("admin.subscribersEndsOnLabel")}
            </span>
            <input
              type="date"
              value={endsOn}
              onChange={(event) => setEndsOn(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">{t("admin.subscribersNote")}</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              className="w-full rounded-2xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? t("admin.subscribersSaving") : t("admin.subscribersSave")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t("common.cancel")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
