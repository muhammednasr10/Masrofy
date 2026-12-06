"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  ACCOUNT_SETTINGS_TABS,
  type AccountSettingsTab,
} from "@/lib/account/settings-tabs";

const TAB_LABEL_KEYS: Record<AccountSettingsTab, string> = {
  profile: "account.tabProfile",
  preferences: "account.tabPreferences",
  addons: "account.tabAddons",
  security: "account.tabSecurity",
  data: "account.tabData",
  support: "account.tabSupport",
};

type AccountSettingsTabsProps = {
  activeTab: AccountSettingsTab;
  onChange: (tab: AccountSettingsTab) => void;
};

export default function AccountSettingsTabs({
  activeTab,
  onChange,
}: AccountSettingsTabsProps) {
  const t = useTranslations();

  return (
    <div
      role="tablist"
      aria-label={t("account.pageTitle")}
      className="x-scroll flex max-w-full gap-2 pb-1"
    >
      {ACCOUNT_SETTINGS_TABS.map((tab) => {
        const active = activeTab === tab;

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab)}
            className={`shrink-0 rounded-2xl px-4 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t(TAB_LABEL_KEYS[tab])}
          </button>
        );
      })}
    </div>
  );
}
