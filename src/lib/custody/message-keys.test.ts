import { describe, expect, it } from "vitest";
import {
  isCustodyMessageKey,
  translateMaybeCustodyMessage,
} from "@/lib/custody/message-keys";

describe("custody message keys", () => {
  const t = (key: string, params?: Record<string, string | number>) => {
    if (key === "custody.guardHardBlock") {
      return `hard:${params?.available ?? ""}`;
    }
    if (key === "custody.errFundingExceedsPersonRemaining") {
      return `over:${params?.name}/${params?.remaining}`;
    }
    if (key === "custody.errNoOpenForParty") {
      return `missing:${params?.name ?? ""}`;
    }
    return key;
  };

  it("detects custody keys", () => {
    expect(isCustodyMessageKey("custody.errLoadFailed")).toBe(true);
    expect(isCustodyMessageKey("wallets.msgAdded")).toBe(false);
  });

  it("decodes guard and funding params", () => {
    expect(translateMaybeCustodyMessage("custody.guardHardBlock|EGP 200", t)).toBe(
      "hard:EGP 200",
    );
    expect(
      translateMaybeCustodyMessage("custody.errFundingExceedsPersonRemaining|Ali|50", t),
    ).toBe("over:Ali/50");
    expect(translateMaybeCustodyMessage("custody.errNoOpenForParty|Sara", t)).toBe(
      "missing:Sara",
    );
  });
});
