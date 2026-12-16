import { describe, expect, it } from "vitest";
import { replaceSpokenArabicNumbers } from "@/lib/expenses/voice-number-words";

describe("replaceSpokenArabicNumbers", () => {
  it("converts Egyptian spoken amounts into digits", () => {
    expect(replaceSpokenArabicNumbers("اشتريت أكل بمية وعشرين جنيه")).toContain("120");
    expect(replaceSpokenArabicNumbers("مواصلات خمسين")).toContain("50");
    expect(replaceSpokenArabicNumbers("راتب ألفين")).toContain("2000");
    expect(replaceSpokenArabicNumbers("فاتورة ألف وخمسمية")).toContain("1500");
  });

  it("leaves unrelated words unchanged", () => {
    expect(replaceSpokenArabicNumbers("اشتريت طعام النهارده")).toBe("اشتريت طعام النهارده");
  });
});
