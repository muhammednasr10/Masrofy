import { describe, expect, it } from "vitest";
import { OFFLINE_CAPABILITY_KEYS, OFFLINE_NOT_YET_KEYS } from "@/lib/offline/capabilities";

describe("offline capabilities copy", () => {
  it("keeps supported and unsupported key lists non-empty", () => {
    expect(OFFLINE_CAPABILITY_KEYS.length).toBeGreaterThan(0);
    expect(OFFLINE_NOT_YET_KEYS.length).toBeGreaterThan(0);
  });

  it("uses offline.* keys", () => {
    for (const key of [...OFFLINE_CAPABILITY_KEYS, ...OFFLINE_NOT_YET_KEYS]) {
      expect(key.startsWith("offline.")).toBe(true);
    }
  });
});
