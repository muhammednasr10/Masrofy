import { describe, expect, it } from "vitest";
import { filterProfilesByQuery } from "@/lib/admin/subscriptions";
import type { Profile } from "@/lib/types/database";

function makeProfile(overrides: Partial<Profile>): Profile {
  return {
    id: "user-1",
    full_name: "محمد",
    email: "mohamed@example.com",
    phone: "01000000000",
    currency: "EGP",
    default_wallet_id: null,
    onboarding_completed: true,
    locale: "ar",
    month_start_day: 1,
    is_admin: false,
    subscription_status: "active",
    subscription_starts_on: null,
    subscription_ends_on: null,
    subscription_note: null,
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("filterProfilesByQuery", () => {
  it("filters by name or email", () => {
    const profiles = [
      makeProfile({ id: "1", full_name: "أحمد", email: "ahmed@test.com" }),
      makeProfile({ id: "2", full_name: "سارة", email: "sara@test.com" }),
    ];

    expect(filterProfilesByQuery(profiles, "sara").map((row) => row.id)).toEqual(["2"]);
    expect(filterProfilesByQuery(profiles, "AHMED").map((row) => row.id)).toEqual(["1"]);
  });
});
