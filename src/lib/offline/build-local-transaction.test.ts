import { describe, expect, it } from "vitest";
import { buildLocalTransaction } from "@/lib/offline/build-local-transaction";
import type { Category, Wallet } from "@/lib/types/database";

const categories = [
  {
    id: "c1",
    user_id: "u1",
    name: "طعام",
    icon: "🍔",
    color: "#f97316",
    parent_category_id: null,
    sort_order: 0,
    flow: "expense",
    special_key: null,
    created_at: "2026-01-01T00:00:00.000Z",
  },
] as Category[];

const wallets = [
  {
    id: "w1",
    user_id: "u1",
    name: "كاش",
    icon: "💵",
    color: "#22c55e",
    wallet_type: "cash",
    opening_balance: 0,
    is_default: true,
    sort_order: 0,
    parent_wallet_id: null,
    card_kind: null,
    investment_id: null,
    credit_limit: null,
    created_at: "2026-01-01T00:00:00.000Z",
  },
] as Wallet[];

describe("buildLocalTransaction", () => {
  it("marks the offline draft pending and attaches category/wallet snapshots", () => {
    const local = buildLocalTransaction(
      "u1",
      "client-1",
      {
        wallet_id: "w1",
        category_id: "c1",
        amount: 25,
        type: "expense",
        note: null,
        transaction_date: "2026-03-01",
      },
      categories,
      wallets,
    );

    expect(local.id).toBe("client-1");
    expect(local.offlinePending).toBe(true);
    expect(local.categories?.name).toBe("طعام");
    expect(local.wallets?.name).toBe("كاش");
  });

  it("allows income without a category", () => {
    const local = buildLocalTransaction(
      "u1",
      "client-2",
      {
        wallet_id: "w1",
        category_id: null,
        amount: 100,
        type: "income",
        note: "salary",
        transaction_date: "2026-03-01",
      },
      categories,
      wallets,
    );

    expect(local.category_id).toBeNull();
    expect(local.type).toBe("income");
    expect(local.categories).toBeNull();
  });
});
