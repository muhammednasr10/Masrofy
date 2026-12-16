import { describe, expect, it } from "vitest";
import { parseTranscriptLocally } from "@/lib/expenses/voice-parse-local";

describe("parseTranscriptLocally", () => {
  const hints = [
    { id: "1", name: "طعام", flow: "expense" as const },
    { id: "2", name: "مواصلات", flow: "expense" as const },
    { id: "3", name: "راتب", flow: "income" as const },
    { id: "4", name: "سلفة", flow: "expense" as const, special_key: "loan" },
  ];

  it("parses amount and category from a simple Arabic phrase", () => {
    const rows = parseTranscriptLocally("اشتريت طعام بـ 120 جنيه", hints);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.amount).toBe(120);
    expect(rows[0]?.categoryId).toBe("1");
    expect(rows[0]?.type).toBe("expense");
  });

  it("parses multiple chunks separated by وكمان", () => {
    const rows = parseTranscriptLocally("طعام 50 وكمان مواصلات 20", hints);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.amount).toBe(50);
    expect(rows[0]?.categoryId).toBe("1");
    expect(rows[1]?.amount).toBe(20);
    expect(rows[1]?.categoryId).toBe("2");
  });

  it("parses multiple transactions joined only by و", () => {
    const rows = parseTranscriptLocally(
      "اشتريت طعام امبارح ب 120 جنيه واشتريت النهارده فطار ب 25 جنيه وركبت مواصلات ب 15 جنيه النهارده",
      [...hints, { id: "5", name: "فطار", flow: "expense" as const }],
    );
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.amount)).toEqual([120, 25, 15]);
    expect(rows[0]?.categoryId).toBe("1");
    expect(rows[1]?.categoryId).toBe("5");
    expect(rows[2]?.categoryId).toBe("2");
  });

  it("detects income from salary wording", () => {
    const rows = parseTranscriptLocally("استلمت راتب 5000", hints);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.amount).toBe(5000);
    expect(rows[0]?.type).toBe("income");
    expect(rows[0]?.categoryId).toBe("3");
  });

  it("keeps party name as note for loan phrases", () => {
    const rows = parseTranscriptLocally("سلفة 200 لأحمد", hints);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.categoryId).toBe("4");
    expect(rows[0]?.note).toContain("أحمد");
  });

  it("returns empty when no amount is present", () => {
    expect(parseTranscriptLocally("اشتريت أكل", hints)).toEqual([]);
  });

  it("understands spoken Egyptian amounts and food aliases", () => {
    const rows = parseTranscriptLocally("اشتريت أكل بمية وعشرين جنيه النهارده", hints);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.amount).toBe(120);
    expect(rows[0]?.categoryId).toBe("1");
    expect(rows[0]?.transactionDate).toBeTruthy();
  });

  it("maps أكل onto the registered طعام category", () => {
    const rows = parseTranscriptLocally("أكل 120", hints);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.categoryId).toBe("1");
    expect(rows[0]?.categoryName).toBe("طعام");
  });

  it("maps everyday transport words onto مواصلات", () => {
    const rows = parseTranscriptLocally("ركبت أوبر بخمسين", hints);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.amount).toBe(50);
    expect(rows[0]?.categoryId).toBe("2");
  });
});
