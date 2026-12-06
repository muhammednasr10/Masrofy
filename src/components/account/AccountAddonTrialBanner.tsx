"use client";

import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { formatAddonDateTime } from "@/lib/subscriptions/addon-display";
import { isTrialActive, type ProfileAddonTrial } from "@/lib/subscriptions/addon-trials";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";

type AccountAddonTrialBannerProps = {
  trial: ProfileAddonTrial | null;
  addons: SubscriptionAddon[];
};

export default function AccountAddonTrialBanner({
  trial,
  addons,
}: AccountAddonTrialBannerProps) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { locale: formatLocale } = useFormat();
  const lang = locale === "en" ? "en" : "ar";

  if (!trial) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        {t("account.addonTrialAvailable")}
      </p>
    );
  }

  const active = isTrialActive(trial);
  const addon = addons.find((item) => item.feature_key === trial.feature_key);
  const name = addon ? addonTitle(addon, lang) : trial.feature_key;

  return (
    <div
      className={`rounded-2xl border px-4 py-3 text-sm ${
        active
          ? "border-sky-100 bg-sky-50 text-sky-900"
          : "border-slate-100 bg-slate-50 text-slate-600"
      }`}
    >
      {active
        ? t("account.addonTrialActive", {
            name,
            date: formatAddonDateTime(trial.ends_at, formatLocale),
          })
        : t("account.addonTrialEnded")}
    </div>
  );
}
