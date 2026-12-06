export type AccountSettingsTab =
  | "profile"
  | "preferences"
  | "security"
  | "data"
  | "support";

export const ACCOUNT_SETTINGS_TABS: AccountSettingsTab[] = [
  "profile",
  "preferences",
  "security",
  "data",
  "support",
];

export function isAccountSettingsTab(value: string): value is AccountSettingsTab {
  return ACCOUNT_SETTINGS_TABS.includes(value as AccountSettingsTab);
}
