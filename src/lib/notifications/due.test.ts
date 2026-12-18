import { describe, expect, it } from "vitest";
import { buildDueNotificationCopy } from "@/lib/notifications/due";
import type { RecurringTransaction } from "@/lib/types/database";

const recurring = {
  id: "r1",
  title: "Rent",
  type: "expense",
  amount: 3000,
  category_id: "c1",
  next_due_date: "2026-04-01",
} as RecurringTransaction;

describe("notifications/due", () => {
  it("builds Arabic copy for expense dues", () => {
    const copy = buildDueNotificationCopy(recurring, "ar");
    expect(copy.title).toContain("Rent");
    expect(copy.body).toContain("مصروف");
    expect(copy.tag).toBe("due:r1:2026-04-01");
    expect(copy.url).toContain("amount=3000");
  });

  it("builds English copy for income dues", () => {
    const copy = buildDueNotificationCopy({ ...recurring, type: "income", title: "Salary" }, "en");
    expect(copy.title).toBe("Due: Salary");
    expect(copy.body).toContain("income");
  });
});
