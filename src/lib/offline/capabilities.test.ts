import { describe, expect, it } from "vitest";
import { OFFLINE_CAPABILITIES, OFFLINE_NOT_YET } from "@/lib/offline/capabilities";

describe("offline capabilities copy", () => {
  it("lists the same number of items for Arabic and English", () => {
    expect(OFFLINE_CAPABILITIES.ar).toHaveLength(OFFLINE_CAPABILITIES.en.length);
    expect(OFFLINE_NOT_YET.ar).toHaveLength(OFFLINE_NOT_YET.en.length);
  });

  it("keeps supported and unsupported lists non-empty", () => {
    expect(OFFLINE_CAPABILITIES.en.length).toBeGreaterThan(0);
    expect(OFFLINE_NOT_YET.en.length).toBeGreaterThan(0);
  });
});
