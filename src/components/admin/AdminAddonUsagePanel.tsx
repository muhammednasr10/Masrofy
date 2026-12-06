"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";
import type { AddonUsageSummary } from "@/lib/subscriptions/addon-usage";

type AdminAddonUsagePanelProps = {
  summaries: AddonUsageSummary[];
  addons: SubscriptionAddon[];
};

export default function AdminAddonUsagePanel({
  summaries,
  addons,
}: AdminAddonUsagePanelProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { locale: formatLocale } = useFormat();
  const lang = locale === "en" ? "en" : "ar";

  function formatDateTime(value: string) {
    return new Intl.DateTimeFormat(formatLocale === "en" ? "en-GB" : "ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{t("admin.usageTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("admin.usageDesc")}</p>

      {summaries.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t("admin.usageEmpty")}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-start text-xs text-slate-500">
                <th className="px-2 py-2 font-medium">{t("admin.usageFeature")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.usageUsers")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.usageOpens")}</th>
                <th className="px-2 py-2 font-medium">{t("admin.usageLast")}</th>
              </tr>
            </thead>
            <tbody>
              {summaries.map((row) => {
                const addon = addons.find((item) => item.feature_key === row.feature_key);
                return (
                  <tr key={row.feature_key} className="border-b border-slate-50">
                    <td className="px-2 py-3 text-slate-800">
                      {addon ? addonTitle(addon, lang) : row.feature_key}
                    </td>
                    <td className="px-2 py-3 text-slate-600">{row.user_count}</td>
                    <td className="px-2 py-3 text-slate-600">{row.open_count}</td>
                    <td className="px-2 py-3 text-slate-500">
                      {row.last_opened_at ? formatDateTime(row.last_opened_at) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
