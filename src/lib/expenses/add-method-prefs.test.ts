import { beforeEach, describe, expect, it } from "vitest";
import {
  getPreferredAddMethod,
  orderedAddMethods,
  rememberAddMethod,
} from "@/lib/expenses/add-method-prefs";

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

describe("add-method-prefs", () => {
  it("remembers the last method and puts it first", () => {
    rememberAddMethod("voice");
    expect(getPreferredAddMethod()).toBe("voice");
    expect(orderedAddMethods()).toEqual(["voice", "manual", "image"]);
  });
});
