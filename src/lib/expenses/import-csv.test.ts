import { describe, expect, it } from "vitest";
import { parseTransactionsCsv } from "@/lib/expenses/import-csv";

describe("parseTransactionsCsv", () => {
  it("parses Masrofy-format CSV rows", () => {
    const csv = [
      "التاريخ,النوع,الفئة,ملاحظة,المبلغ",
      "2026-03-01,مصروف,طعام,غداء,45.5",
      "2026-03-02,دخل,,راتب,1000",
    ].join("\n");

    const result = parseTransactionsCsv(csv);

    expect(result.format).toBe("masrofy");
    expect(result.errors).toEqual([]);
    expect(result.skipped).toBe(0);
    expect(result.rows).toEqual([
      {
        transaction_date: "2026-03-01",
        amount: 45.5,
        type: "expense",
        note: "غداء",
        categoryName: "طعام",
      },
      {
        transaction_date: "2026-03-02",
        amount: 1000,
        type: "income",
        note: "راتب",
        categoryName: null,
      },
    ]);
  });

  it("parses bank debit/credit columns", () => {
    const csv = [
      "date,description,debit,credit",
      "01/03/2026,Groceries,120,",
      "02/03/2026,Salary,,2500",
    ].join("\n");

    const result = parseTransactionsCsv(csv);

    expect(result.format).toBe("bank");
    expect(result.rows).toEqual([
      {
        transaction_date: "2026-03-01",
        amount: 120,
        type: "expense",
        note: "Groceries",
        categoryName: null,
      },
      {
        transaction_date: "2026-03-02",
        amount: 2500,
        type: "income",
        note: "Salary",
        categoryName: null,
      },
    ]);
  });

  it("skips invalid rows and reports empty/no-valid errors", () => {
    expect(parseTransactionsCsv("date,amount\n")).toMatchObject({
      rows: [],
      errors: ["importEmptyFile"],
      format: "unknown",
    });

    const skipped = parseTransactionsCsv(
      ["date,amount,type", "bad-date,abc,expense", "2026-01-01,0,expense"].join("\n"),
    );
    expect(skipped.rows).toEqual([]);
    expect(skipped.skipped).toBe(2);
    expect(skipped.errors).toContain("importNoValidRows");
  });
});
