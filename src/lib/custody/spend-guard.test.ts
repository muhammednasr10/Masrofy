import { describe, expect, it } from "vitest";
import {
  decidePersonalAvailableSpend,
  suggestCustodyFundingForDeficit,
} from "@/lib/custody/spend-guard";

describe("custody spend guard", () => {
  it("suggests funding lines to cover a deficit", () => {
    const lines = suggestCustodyFundingForDeficit(300, [
      { custodyId: "a", personName: "أحمد", remainingOnWallet: 100 },
      { custodyId: "b", personName: "سارة", remainingOnWallet: 250 },
    ]);
    expect(lines).toEqual([
      { custodyId: "b", amount: 250 },
      { custodyId: "a", amount: 50 },
    ]);
  });

  it("blocks when hard block is on", () => {
    const decision = decidePersonalAvailableSpend({
      check: {
        exceeds: true,
        actual: 1000,
        custody: 800,
        personalAvailable: 200,
        amount: 500,
        deficit: 300,
      },
      hardBlock: true,
      options: [{ custodyId: "a", personName: "أحمد", remainingOnWallet: 400 }],
      formatAmount: (value) => String(value),
      locale: "ar",
    });
    expect(decision.action).toBe("block");
    if (decision.action === "block") {
      expect(decision.message).toContain("المنع الصارم");
    }
  });

  it("localizes hard-block copy in English", () => {
    const decision = decidePersonalAvailableSpend({
      check: {
        exceeds: true,
        actual: 1000,
        custody: 800,
        personalAvailable: 200,
        amount: 500,
        deficit: 300,
      },
      hardBlock: true,
      options: [],
      formatAmount: (value) => String(value),
      locale: "en",
    });
    expect(decision.action).toBe("block");
    if (decision.action === "block") {
      expect(decision.message).toMatch(/Hard custody block/i);
    }
  });

  it("offers auto-funding when options cover the deficit", () => {
    const decision = decidePersonalAvailableSpend({
      check: {
        exceeds: true,
        actual: 1000,
        custody: 800,
        personalAvailable: 200,
        amount: 500,
        deficit: 300,
      },
      hardBlock: false,
      options: [{ custodyId: "a", personName: "أحمد", remainingOnWallet: 400 }],
      formatAmount: (value) => String(value),
      locale: "ar",
    });
    expect(decision.action).toBe("confirm");
    if (decision.action === "confirm") {
      expect(decision.suggestedFunding).toEqual([{ custodyId: "a", amount: 300 }]);
      expect(decision.suggestedLabel).toContain("أحمد");
    }
  });
});
