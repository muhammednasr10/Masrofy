import { afterEach, describe, expect, it } from "vitest";
import {
  AI_PARSE_RATE_LIMIT,
  consumeAiParseMemoryQuota,
  resetAiParseRateLimitForTests,
} from "./ai-parse-rate-limit";

describe("consumeAiParseMemoryQuota", () => {
  afterEach(() => {
    resetAiParseRateLimitForTests();
  });

  it("allows requests under the window cap", () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < AI_PARSE_RATE_LIMIT.maxPerWindow; i += 1) {
      expect(consumeAiParseMemoryQuota("user-a", "voice", now + i).allowed).toBe(true);
    }
  });

  it("blocks the next request in the same window and returns retry-after", () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < AI_PARSE_RATE_LIMIT.maxPerWindow; i += 1) {
      consumeAiParseMemoryQuota("user-a", "voice", now);
    }

    const denied = consumeAiParseMemoryQuota("user-a", "voice", now + 1_000);
    expect(denied.allowed).toBe(false);
    if (!denied.allowed) {
      expect(denied.retryAfterSec).toBeGreaterThan(0);
      expect(denied.message).toBe("expenses.errAiRateLimit");
    }
  });

  it("tracks voice and image quotas separately", () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < AI_PARSE_RATE_LIMIT.maxPerWindow; i += 1) {
      consumeAiParseMemoryQuota("user-a", "voice", now);
    }

    expect(consumeAiParseMemoryQuota("user-a", "image", now).allowed).toBe(true);
  });

  it("resets after the window elapses", () => {
    const now = 1_700_000_000_000;
    for (let i = 0; i < AI_PARSE_RATE_LIMIT.maxPerWindow; i += 1) {
      consumeAiParseMemoryQuota("user-a", "voice", now);
    }

    const afterWindow = now + AI_PARSE_RATE_LIMIT.windowMs + 1;
    expect(consumeAiParseMemoryQuota("user-a", "voice", afterWindow).allowed).toBe(true);
  });
});
