import { createAdminClient } from "@/lib/supabase/admin";

export type AiParseKind = "voice" | "image";

export const AI_PARSE_RATE_LIMIT = {
  maxPerWindow: 20,
  windowMs: 60 * 60 * 1000,
} as const;

export type AiParseRateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSec: number; message: string };

type MemoryBucket = number[];

const memoryBuckets = new Map<string, MemoryBucket>();

function bucketKey(userId: string, kind: AiParseKind) {
  return `${userId}:${kind}`;
}

function pruneBucket(timestamps: number[], now: number) {
  const cutoff = now - AI_PARSE_RATE_LIMIT.windowMs;
  let index = 0;
  while (index < timestamps.length && timestamps[index]! < cutoff) {
    index += 1;
  }
  if (index > 0) {
    timestamps.splice(0, index);
  }
  return timestamps;
}

export function resetAiParseRateLimitForTests() {
  memoryBuckets.clear();
}

export function consumeAiParseMemoryQuota(
  userId: string,
  kind: AiParseKind,
  now = Date.now(),
): AiParseRateLimitResult {
  const key = bucketKey(userId, kind);
  const bucket = pruneBucket(memoryBuckets.get(key) ?? [], now);

  if (bucket.length >= AI_PARSE_RATE_LIMIT.maxPerWindow) {
    const oldest = bucket[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + AI_PARSE_RATE_LIMIT.windowMs - now) / 1000),
    );
    memoryBuckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterSec,
      message: "تم تجاوز حد تحليل الصوت/الصورة. حاول مرة أخرى لاحقاً.",
    };
  }

  bucket.push(now);
  memoryBuckets.set(key, bucket);
  return { allowed: true };
}

async function consumeAiParseDbQuota(
  userId: string,
  kind: AiParseKind,
): Promise<AiParseRateLimitResult> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - AI_PARSE_RATE_LIMIT.windowMs).toISOString();
  const { count, error: countError } = await admin
    .from("ai_parse_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", kind)
    .gte("created_at", since);

  if (countError) {
    throw countError;
  }

  if ((count ?? 0) >= AI_PARSE_RATE_LIMIT.maxPerWindow) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil(AI_PARSE_RATE_LIMIT.windowMs / 1000),
      message: "تم تجاوز حد تحليل الصوت/الصورة. حاول مرة أخرى لاحقاً.",
    };
  }

  const { error: insertError } = await admin.from("ai_parse_usage").insert({
    user_id: userId,
    kind,
  });

  if (insertError) {
    throw insertError;
  }

  return { allowed: true };
}

/**
 * Prefer durable DB quota when the service role is configured (multi-instance
 * Vercel). Fall back to in-process memory for local/dev and tests.
 */
export async function consumeAiParseQuota(
  userId: string,
  kind: AiParseKind,
): Promise<AiParseRateLimitResult> {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      return await consumeAiParseDbQuota(userId, kind);
    } catch {
      // Table missing or admin misconfigured — still enforce in-process.
    }
  }

  return consumeAiParseMemoryQuota(userId, kind);
}
