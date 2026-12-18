import { describe, expect, it } from "vitest";
import {
  partitionHubCards,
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

  it("partitions core and secondary hub cards", () => {
    const { primaryCards, secondaryCards } = partitionHubCards([
      { href: "/expenses" },
      { href: "/investments" },
      { href: "/wallets" },
      { href: "/reports" },
    ]);

    expect(primaryCards.map((card) => card.href)).toEqual(["/expenses", "/wallets"]);
    expect(secondaryCards.map((card) => card.href)).toEqual(["/investments", "/reports"]);
  });
});
