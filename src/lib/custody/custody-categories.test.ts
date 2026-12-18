import { describe, expect, it } from "vitest";
import {
  getCustodyCategoryKind,
  isCustodyLinkedCategory,
} from "@/lib/custody/custody-categories";

describe("custody categories", () => {
  it("detects by special_key only", () => {
    expect(getCustodyCategoryKind({ name: "أمانة", special_key: "custody" })).toBe("custody");
    expect(getCustodyCategoryKind({ name: "وديعة", special_key: "custody_return" })).toBe(
      "custody_return",
    );
    expect(getCustodyCategoryKind({ name: "أمانة", special_key: null })).toBeNull();
    expect(getCustodyCategoryKind({ name: "رد الأمانة" })).toBeNull();
    expect(isCustodyLinkedCategory({ name: "أمانة" })).toBe(false);
    expect(isCustodyLinkedCategory({ name: "طعام" })).toBe(false);
  });
});
