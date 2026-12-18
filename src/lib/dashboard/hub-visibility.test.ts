import { describe, expect, it } from "vitest";
import {
  SECONDARY_HUB_HREFS,
  shouldAutoExpandSecondaryHub,
} from "@/lib/dashboard/hub-visibility";

describe("hub visibility", () => {
  it("keeps secondary tools collapsed until the user builds a habit", () => {
    expect(shouldAutoExpandSecondaryHub(3)).toBe(false);
    expect(shouldAutoExpandSecondaryHub(12)).toBe(true);
    expect(SECONDARY_HUB_HREFS.has("/investments")).toBe(true);
    expect(SECONDARY_HUB_HREFS.has("/expenses")).toBe(false);
  });
});
