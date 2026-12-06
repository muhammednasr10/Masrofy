"use client";

import { FormEvent, useEffect, useState } from "react";
import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { AdminSubscriberUpdate } from "@/lib/admin/subscriptions";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  loadProfileAddonUsage,
  loadProfileUnlockedAddons,
} from "@/lib/subscriptions/addons-api";
import type { ProfileAddonUsage } from "@/lib/subscriptions/addon-usage";
import { SUBSCRIPTION_STATUSES } from "@/lib/subscriptions/access";
import { createClient } from "@/lib/supabase/client";
import type { Profile, SubscriptionStatus } from "@/lib/types/database";

export default function AdminSubscriberEditModal({
  profile,
  addons,
  saving,
  actingId,
  onClose,
  onSave,
  onSetProfileAddon,
}: {
  profile: Profile;
  addons: SubscriptionAddon[];
  saving: boolean;
  actingId: string | null;
  onClose: () => void;
  onSave: (input: AdminSubscriberUpdate) => void | Promise<void>;
  onSetProfileAddon: (input: {
    userId: string;
    featureKey: string;
    unlocked: boolean;
  }) => Promise<boolean>;
}) {
  const t = useTranslations();
  const { locale } = useFormat();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [status, setStatus] = useState<SubscriptionStatus>(profile.subscription_status);
  const [startsOn, setStartsOn] = useState(profile.subscription_starts_on?.slice(0, 10) ?? "");
  const [endsOn, setEndsOn] = useState(profile.subscription_ends_on?.slice(0, 10) ?? "");
  const [note, setNote] = useState(profile.subscription_note ?? "");
  const [unlockedKeys, setUnlockedKeys] = useState<Set<string>>(() => new Set());
  const [usageByKey, setUsageByKey] = useState<Record<string, ProfileAddonUsage>>({});
  const [loadingAddons, setLoadingAddons] = useState(true);

  const paidAddons = addons.filter((addon) => addon.is_active && addon.requires_purchase);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const [unlockedResult, usageResult] = await Promise.all([
        loadProfileUnlockedAddons(supabase, profile.id),
        loadProfileAddonUsage(supabase, profile.id),
      ]);
      if (!cancelled) {
        setUnlockedKeys(new Set(unlockedResult.unlocked.map((row) => row.feature_key)));
        const map: Record<string, ProfileAddonUsage> = {};
        for (const row of usageResult.usage) {
          map[row.feature_key] = row;
        }
        setUsageByKey(map);
        setLoadingAddons(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [profile.id]);

  function formatDateTime(value: string) {
    return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  }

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

  async function toggleAddon(featureKey: string, unlocked: boolean) {
    const ok = await onSetProfileAddon({
      userId: profile.id,
      featureKey,
      unlocked,
    });

    if (!ok) {
      return;
    }

    setUnlockedKeys((current) => {
      const next = new Set(current);
      if (unlocked) {
        next.add(featureKey);
      } else {
        next.delete(featureKey);
      }
      return next;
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

        {paidAddons.length > 0 ? (
          <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-600">{t("admin.subscriberAddonsTitle")}</p>
            {loadingAddons ? (
              <p className="text-xs text-slate-500">{t("common.loading")}</p>
            ) : (
              paidAddons.map((addon) => {
                const unlocked = unlockedKeys.has(addon.feature_key);
                const busy = actingId === `profile-addon:${profile.id}:${addon.feature_key}`;
                const usage = usageByKey[addon.feature_key];

                return (
                  <div
                    key={addon.feature_key}
                    className="rounded-xl bg-white px-3 py-2 text-sm"
                  >
                    <label className="flex items-center justify-between gap-3">
                      <span>{addonTitle(addon, locale === "en" ? "en" : "ar")}</span>
                      <input
                        type="checkbox"
                        checked={unlocked}
                        disabled={busy}
                        onChange={(event) =>
                          void toggleAddon(addon.feature_key, event.target.checked)
                        }
                      />
                    </label>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {usage
                        ? t("admin.subscriberAddonUsage", {
                            opens: String(usage.open_count),
                            last: formatDateTime(usage.last_opened_at),
                          })
                        : t("admin.subscriberAddonUsageEmpty")}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        ) : null}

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
