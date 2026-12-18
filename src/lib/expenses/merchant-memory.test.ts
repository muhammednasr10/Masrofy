import { beforeEach, describe, expect, it } from "vitest";
import {
  recallMerchantCategoryId,
  rememberMerchantMapping,
  suggestMerchants,
} from "@/lib/expenses/merchant-memory";

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value);
        },
        removeItem: (key: string) => {
          memory.delete(key);
        },
      },
    },
  });
});

describe("merchant memory", () => {
  it("remembers note to category mapping", () => {
    rememberMerchantMapping("أوبر", "transport");
    expect(recallMerchantCategoryId("أوبر")).toBe("transport");
    expect(suggestMerchants("او").some((row) => row.categoryId === "transport")).toBe(true);
  });
});
