import { describe, expect, it } from "vitest";
import { detectSpokenOrPrintedDate } from "@/lib/expenses/spoken-date";

describe("detectSpokenOrPrintedDate", () => {
  const now = new Date(2026, 11, 16);

  it("maps today and yesterday words", () => {
    expect(detectSpokenOrPrintedDate("اشتريت أكل النهارده", now)).toBe("2026-12-16");
    expect(detectSpokenOrPrintedDate("دفعت مواصلات امبارح", now)).toBe("2026-12-15");
  });

  it("reads printed receipt dates", () => {
    expect(detectSpokenOrPrintedDate("فاتورة 16/12/2026", now)).toBe("2026-12-16");
    expect(detectSpokenOrPrintedDate("2026-12-05", now)).toBe("2026-12-05");
  });
});
