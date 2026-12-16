import { describe, expect, it } from "vitest";
import { parseReceiptOcrText } from "@/lib/expenses/image-receipt-parse";

const hints = [
  { id: "1", name: "طعام", flow: "expense" as const },
  { id: "2", name: "مشروبات", flow: "expense" as const },
  { id: "3", name: "فواتير", flow: "expense" as const },
];

describe("parseReceiptOcrText", () => {
  it("keeps labeled line items when they match the total", () => {
    const ocr = `
      Welcome
      Tel: 01012345678
      شاورما 85.00
      كولا 20.50
      TOTAL 105.50
      Thank you
    `;

    const { transactions } = parseReceiptOcrText(ocr, hints);
    expect(transactions.map((row) => row.amount)).toEqual(expect.arrayContaining([85, 20.5]));
    expect(transactions.some((row) => row.amount === 105.5)).toBe(false);
  });

  it("falls back to total when only a total line is clear", () => {
    const ocr = `
      فاتورة رقم 998877
      2026/12/05
      الإجمالي 350 ج.م
    `;

    const { transactions } = parseReceiptOcrText(ocr, hints);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount).toBe(350);
    expect(transactions[0]?.amountNeedsReview).toBe(true);
  });

  it("ignores years and long phone-like numbers", () => {
    const ocr = `
      Invoice 2026
      01001234567
      كهرباء 450
    `;

    const { transactions } = parseReceiptOcrText(ocr, hints);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount).toBe(450);
    expect(transactions[0]?.note).toContain("كهرباء");
  });

  it("prefers currency-marked total when line items look like OCR junk", () => {
    const ocr = `
      12
      3
      88
      9
      4
      7
      الإجمالي 220 ج.م
    `;

    const { transactions } = parseReceiptOcrText(ocr, hints);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount).toBe(220);
  });

  it("keeps labeled Egyptian pound line items when they match the sum", () => {
    const ocr = `
      شاي 15 ج.م
      قهوة 25 ج.م
      مجموع 40 ج.م
    `;

    const { transactions } = parseReceiptOcrText(ocr, hints);
    expect(transactions.map((row) => row.amount)).toEqual(expect.arrayContaining([15, 25]));
    expect(transactions.some((row) => row.amount === 40)).toBe(false);
  });

  it("maps a handwritten أكل line onto the registered طعام category", () => {
    const { transactions } = parseReceiptOcrText("أكل 120", hints);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount).toBe(120);
    expect(transactions[0]?.categoryId).toBe("1");
    expect(transactions[0]?.categoryName).toBe("طعام");
  });

  it("uses total when labeled items do not match", () => {
    const ocr = `
      شاي 15 ج.م
      قهوة 25 ج.م
      الإجمالي 200 ج.م
    `;

    const { transactions } = parseReceiptOcrText(ocr, hints);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount).toBe(200);
  });
});
