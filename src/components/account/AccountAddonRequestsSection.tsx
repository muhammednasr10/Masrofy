"use client";

import AccountAddonRequestsList from "@/components/account/AccountAddonRequestsList";
import AccountAddonTrialBanner from "@/components/account/AccountAddonTrialBanner";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import AddonPackCompareMatrix from "@/components/subscriptions/AddonPackCompareMatrix";
import { useAccountAddonRequests } from "@/hooks/useAccountAddonRequests";

export default function AccountAddonRequestsSection() {
  const t = useTranslations();
  const { loading, requests, addons, packs, trial, currency } = useAccountAddonRequests();

  if (loading) {
    return <p className="text-sm text-slate-500">{t("common.loading")}</p>;
  }

  return (
    <section className="space-y-4 rounded-3xl border border-white bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{t("account.addonRequestsTitle")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("account.addonRequestsDesc")}</p>
      </div>

      <AccountAddonTrialBanner trial={trial} addons={addons} />
      <AccountAddonRequestsList requests={requests} addons={addons} packs={packs} />
      <AddonPackCompareMatrix addons={addons} packs={packs} currency={currency} />
    </section>
  );
}
