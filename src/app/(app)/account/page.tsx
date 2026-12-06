"use client";

import { useEffect, useState } from "react";
import AccountProfileHeader from "@/components/account/AccountProfileHeader";
import AccountSettingsPanels from "@/components/account/AccountSettingsPanels";
import AccountSettingsTabs from "@/components/account/AccountSettingsTabs";
import AccountStatsCards from "@/components/account/AccountStatsCards";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import PageLoading from "@/components/ui/PageLoading";
import { useAccountPage } from "@/hooks/useAccountPage";
import {
  isAccountSettingsTab,
  type AccountSettingsTab,
} from "@/lib/account/settings-tabs";
import { useSearchParams } from "@/lib/router/navigation";

export default function AccountPage() {
  const account = useAccountPage();
  const t = useTranslations();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<AccountSettingsTab>("profile");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && isAccountSettingsTab(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  if (account.loading) {
    return <PageLoading label={t("account.loading")} />;
  }

  return (
    <div className="space-y-6">
      <section
        data-tour="account-heading"
        className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white p-5 shadow-sm sm:p-6"
      >
        <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
          {t("account.pageTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t("account.pageSubtitle")}</p>
      </section>

      <AccountProfileHeader
        initials={account.initials}
        fullName={account.fullName}
        email={account.email}
      />

      <AccountStatsCards stats={account.stats} />

      <AccountSettingsTabs activeTab={activeTab} onChange={setActiveTab} />

      {activeTab !== "profile" ? (
        <FeedbackBanner error={account.error} message={account.message} />
      ) : null}

      <AccountSettingsPanels tab={activeTab} account={account} />
    </div>
  );
}
