import { describe, expect, it } from "vitest";
import { ACCOUNT_SETTINGS_TABS, isAccountSettingsTab } from "@/lib/account/settings-tabs";

describe("account/settings-tabs", () => {
  it("lists the expected tabs", () => {
    expect(ACCOUNT_SETTINGS_TABS).toEqual([
      "profile",
      "preferences",
      "addons",
      "security",
      "data",
      "support",
    ]);
  });

  it("accepts known tabs and rejects others", () => {
    expect(isAccountSettingsTab("profile")).toBe(true);
    expect(isAccountSettingsTab("security")).toBe(true);
    expect(isAccountSettingsTab("billing")).toBe(false);
    expect(isAccountSettingsTab("")).toBe(false);
  });
});
