"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import {
  formatAddonDateTime,
  unlockTargetLabel,
} from "@/lib/subscriptions/addon-display";
import type { AddonUnlockReceiptAdminRow } from "@/lib/subscriptions/addon-receipts";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

type AdminAddonReceiptsPanelProps = {
  receipts: AddonUnlockReceiptAdminRow[];
  addons: SubscriptionAddon[];
  packs: SubscriptionAddonPack[];
};

export default function AdminAddonReceiptsPanel({
  receipts,
  addons,
  packs,
}: AdminAddonReceiptsPanelProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency, locale: formatLocale } = useFormat();
  const lang = locale === "en" ? "en" : "ar";

  function sourceLabel(source: AddonUnlockReceiptAdminRow["source"]) {
    if (source === "request_approve") {
      return t("admin.receiptsSourceRequest");
    }
    if (source === "admin_unlock") {
      return t("admin.receiptsSourceAdmin");
    }
    return t("admin.receiptsSourceManual");
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{t("admin.receiptsTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("admin.receiptsDesc")}</p>

      {receipts.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t("admin.receiptsEmpty")}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-start text-xs text-slate-500">
                <th className="px-2 py-2 font-medium">{t("admin.receiptsWhen")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.receiptsUser")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.receiptsItem")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.receiptsAmount")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.receiptsSource")}</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((row) => (
                <tr key={row.id} className="border-b border-slate-50">
                  <td className="px-2 py-3 text-slate-500">
                    {formatAddonDateTime(row.created_at, formatLocale)}
                  </td>
                  <td className="px-2 py-3 text-slate-800">
                    <div>{row.profile_full_name || row.profile_email || row.user_id}</div>
                    {row.profile_email ? (
                      <div className="text-xs text-slate-400" dir="ltr">
                        {row.profile_email}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-2 py-3 text-slate-700">
                    {unlockTargetLabel(row, addons, packs, lang)}
                  </td>
                  <td className="px-2 py-3 font-medium text-emerald-800">
                    {formatCurrency(Number(row.amount) || 0, row.currency)}
                  </td>
                  <td className="px-2 py-3 text-slate-600">{sourceLabel(row.source)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
