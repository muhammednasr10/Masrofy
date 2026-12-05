import { describe, expect, it } from "vitest";
import { createSaveGuard, endSave, tryBeginSave } from "@/lib/expenses/save-guard";

describe("save guard", () => {
  it("blocks a second begin while in flight", () => {
    const guard = createSaveGuard();
    expect(tryBeginSave(guard)).toBe(true);
    expect(tryBeginSave(guard)).toBe(false);
    endSave(guard);
    expect(tryBeginSave(guard)).toBe(true);
  });
});
