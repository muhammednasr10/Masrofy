import { describe, expect, it } from "vitest";
import {
  DEMO_SEED_NOTE_PREFIX,
  DEMO_WALLET_DEFS,
} from "@/lib/demo/constants";
import {
  buildDemoDataset,
  computeExpectedBalances,
  dateInMonth,
} from "@/lib/demo/dataset";
import { roundMoney } from "@/lib/utils/money";

describe("buildDemoDataset", () => {
  const reference = new Date(2026, 8, 20); // 20 Sep 2026

  it("returns a stable structure for the same reference date", () => {
    const a = buildDemoDataset(reference);
    const b = buildDemoDataset(new Date(2026, 8, 20, 18, 30, 0));

    expect(a.referenceDate).toBe("2026-09-20");
    expect(a.currentMonth.start).toBe(b.currentMonth.start);
    expect(a.previousMonth.start).toBe(b.previousMonth.start);
    expect(a.transactions).toEqual(b.transactions);
    expect(a.transfers).toEqual(b.transfers);
    expect(a.plans).toEqual(b.plans);
    expect(a.wallets.map((wallet) => wallet.key)).toEqual(["bank", "cash", "ewallet"]);
    expect(a.categories.some((category) => category.name === "منزل")).toBe(true);
    expect(a.categories.some((category) => category.name === "راتب")).toBe(true);
    expect(a.categories.some((category) => category.name === "دخل إضافي")).toBe(true);
  });

  it("includes a zero-opening wallet", () => {
    const dataset = buildDemoDataset(reference);
    const ewallet = dataset.wallets.find((wallet) => wallet.key === "ewallet");

    expect(ewallet?.opening_balance).toBe(0);
    expect(DEMO_WALLET_DEFS.ewallet.opening_balance).toBe(0);
  });

  it("keeps transfers out of the income/expense transaction list", () => {
    const dataset = buildDemoDataset(reference);

    expect(dataset.transfers.length).toBeGreaterThan(0);
    expect(dataset.transactions.every((tx) => tx.type === "income" || tx.type === "expense")).toBe(
      true,
    );
    expect(
      dataset.transactions.every(
        (tx) => !dataset.transfers.some((transfer) => transfer.note === tx.note),
      ),
    ).toBe(true);
  });

  it("does not include current-month transactions after the reference date", () => {
    const dataset = buildDemoDataset(reference);

    for (const tx of dataset.transactions.filter((row) => row.month === "current")) {
      expect(tx.transaction_date <= dataset.referenceDate).toBe(true);
    }

    for (const transfer of dataset.transfers.filter((row) => row.month === "current")) {
      expect(transfer.transaction_date <= dataset.referenceDate).toBe(true);
    }
  });

  it("prefixes notes with the demo seed marker", () => {
    const dataset = buildDemoDataset(reference);

    expect(dataset.transactions.every((tx) => tx.note.startsWith(DEMO_SEED_NOTE_PREFIX))).toBe(
      true,
    );
    expect(dataset.transfers.every((tx) => tx.note.startsWith(DEMO_SEED_NOTE_PREFIX))).toBe(true);
  });

  it("computes expected balances from opening + income - expense ± transfers", () => {
    const dataset = buildDemoDataset(reference);
    const balances = computeExpectedBalances(dataset);

    for (const wallet of dataset.wallets) {
      let expected = Number(wallet.opening_balance);

      for (const tx of dataset.transactions) {
        if (tx.walletKey !== wallet.key) {
          continue;
        }
        expected += tx.type === "income" ? tx.amount : -tx.amount;
      }

      for (const transfer of dataset.transfers) {
        if (transfer.fromWalletKey === wallet.key) {
          expected -= transfer.amount;
        }
        if (transfer.toWalletKey === wallet.key) {
          expected += transfer.amount;
        }
      }

      expect(balances[wallet.key]).toBe(roundMoney(expected));
    }
  });

  it("plans food under budget, entertainment near limit, transport over for current month", () => {
    const dataset = buildDemoDataset(reference);
    const plan = dataset.plans.find((row) => row.month === "current");
    expect(plan).toBeTruthy();

    const actualByCategory = new Map<string, number>();

    for (const tx of dataset.transactions) {
      if (tx.month !== "current" || tx.type !== "expense") {
        continue;
      }
      actualByCategory.set(
        tx.categoryKey,
        roundMoney((actualByCategory.get(tx.categoryKey) ?? 0) + tx.amount),
      );
    }

    const foodPlanned = plan!.items.find((item) => item.categoryKey === "food")!.planned_amount;
    const entertainmentPlanned = plan!.items.find(
      (item) => item.categoryKey === "entertainment",
    )!.planned_amount;
    const transportPlanned = plan!.items.find(
      (item) => item.categoryKey === "transport",
    )!.planned_amount;

    const foodActual = actualByCategory.get("food") ?? 0;
    const entertainmentActual = actualByCategory.get("entertainment") ?? 0;
    const transportActual = actualByCategory.get("transport") ?? 0;

    expect(foodActual).toBeGreaterThan(0);
    expect(foodActual).toBeLessThan(foodPlanned);

    expect(entertainmentActual).toBeGreaterThan(0);
    const entertainmentRatio = entertainmentActual / entertainmentPlanned;
    expect(entertainmentRatio).toBeGreaterThan(0.85);
    expect(entertainmentRatio).toBeLessThanOrEqual(1);

    expect(transportActual).toBeGreaterThan(0);
    expect(transportActual).toBeGreaterThan(transportPlanned);
  });
});

describe("dateInMonth", () => {
  it("clamps day to the end of the month", () => {
    expect(dateInMonth("2026-02-01", 31)).toBe("2026-02-28");
    expect(dateInMonth("2026-01-01", 1)).toBe("2026-01-01");
    expect(dateInMonth("2026-01-01", 15)).toBe("2026-01-15");
  });
});
