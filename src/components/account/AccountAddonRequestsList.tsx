"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  formatAddonDateTime,
  unlockTargetLabel,
} from "@/lib/subscriptions/addon-display";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { AddonUnlockRequest } from "@/lib/subscriptions/addon-requests";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

type AccountAddonRequestsListProps = {
  requests: AddonUnlockRequest[];
  addons: SubscriptionAddon[];
  packs: SubscriptionAddonPack[];
};

export default function AccountAddonRequestsList({
  requests,
  addons,
  packs,
}: AccountAddonRequestsListProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { locale: formatLocale } = useFormat();
  const lang = locale === "en" ? "en" : "ar";

  function statusLabel(status: AddonUnlockRequest["status"]) {
    if (status === "pending") {
      return t("account.addonRequestPending");
    }
    if (status === "approved") {
      return t("account.addonRequestApproved");
    }
    return t("account.addonRequestRejected");
  }

  if (requests.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {t("account.addonRequestsEmpty")}
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {requests.map((row) => (
        <li
          key={row.id}
          className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
        >
          <div>
            <p className="font-medium text-slate-900">
              {unlockTargetLabel(row, addons, packs, lang)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {formatAddonDateTime(row.created_at, formatLocale)}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              row.status === "approved"
                ? "bg-emerald-50 text-emerald-700"
                : row.status === "rejected"
                  ? "bg-rose-50 text-rose-700"
                  : "bg-amber-50 text-amber-800"
            }`}
          >
            {statusLabel(row.status)}
          </span>
        </li>
      ))}
    </ul>
  );
}
