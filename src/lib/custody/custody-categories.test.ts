import { describe, expect, it } from "vitest";
import {
  getCustodyCategoryKind,
  isCustodyLinkedCategory,
} from "@/lib/custody/custody-categories";

describe("custody categories", () => {
  it("detects by special_key or Arabic name", () => {
    expect(getCustodyCategoryKind({ name: "أمانة", special_key: "custody" })).toBe("custody");
    expect(getCustodyCategoryKind({ name: "رد الأمانة" })).toBe("custody_return");
    expect(isCustodyLinkedCategory({ name: "أمانة" })).toBe(true);
    expect(isCustodyLinkedCategory({ name: "طعام" })).toBe(false);
  });
});
