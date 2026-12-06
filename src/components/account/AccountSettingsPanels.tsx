"use client";

import AccountAddonRequestsSection from "@/components/account/AccountAddonRequestsSection";
import AccountAppSection from "@/components/account/AccountAppSection";
import AccountDataSection from "@/components/account/AccountDataSection";
import AccountLanguageSection from "@/components/account/AccountLanguageSection";
import AccountLegalSection from "@/components/account/AccountLegalSection";
import AccountNotificationsSection from "@/components/account/AccountNotificationsSection";
import AccountProfileForm from "@/components/account/AccountProfileForm";
import AccountSecuritySection from "@/components/account/AccountSecuritySection";
import AccountSupportSection from "@/components/account/AccountSupportSection";
import { useAccountPage } from "@/hooks/useAccountPage";
import type { AccountSettingsTab } from "@/lib/account/settings-tabs";

type AccountPageModel = ReturnType<typeof useAccountPage>;

type AccountSettingsPanelsProps = {
  tab: AccountSettingsTab;
  account: AccountPageModel;
};

export default function AccountSettingsPanels({
  tab,
  account,
}: AccountSettingsPanelsProps) {
  if (tab === "profile") {
    return (
      <AccountProfileForm
        fullName={account.fullName}
        email={account.email}
        defaultWalletId={account.defaultWalletId}
        currency={account.currency}
        monthStartDay={account.monthStartDay}
        monthStartMode={account.monthStartMode}
        monthStartCategoryId={account.monthStartCategoryId}
        wallets={account.wallets}
        createdAt={account.createdAt}
        saving={account.saving}
        error={account.error}
        message={account.message}
        onFullNameChange={account.setFullName}
        onDefaultWalletChange={account.setDefaultWalletId}
        onCurrencyChange={account.setCurrency}
        onMonthStartDayChange={account.setMonthStartDay}
        onMonthStartModeChange={account.setMonthStartMode}
        onMonthStartCategoryChange={account.setMonthStartCategoryId}
        onSubmit={account.handleSubmit}
        onSignOut={account.handleSignOut}
      />
    );
  }

  if (tab === "preferences") {
    return (
      <div className="space-y-6">
        <AccountLanguageSection />
        <AccountNotificationsSection />
        <AccountAppSection />
      </div>
    );
  }

  if (tab === "addons") {
    return <AccountAddonRequestsSection />;
  }

  if (tab === "security") {
    return (
      <AccountSecuritySection
        email={account.email}
        emailVerified={account.emailVerified}
        onFeedback={account.handleSectionFeedback}
      />
    );
  }

  if (tab === "data") {
    return (
      <div className="space-y-6">
        <AccountDataSection email={account.email} onFeedback={account.handleSectionFeedback} />
        <AccountLegalSection />
      </div>
    );
  }

  return <AccountSupportSection email={account.email} fullName={account.fullName} />;
}
