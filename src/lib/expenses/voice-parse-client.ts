import { getBrowserAccessToken } from "@/lib/supabase/access-token";
import {
  parseVoiceTranscriptLocally,
  voiceTransactionsToDrafts,
  type VoiceParseClientResult,
} from "@/lib/expenses/voice-parse";
import type { ParsedVoiceTransaction, VoiceCategoryHint } from "@/lib/expenses/voice-parse-types";
import type { Category } from "@/lib/types/database";

export type VoiceParseSource = "openai" | "local";

export type SmartVoiceParseResult = VoiceParseClientResult & {
  source: VoiceParseSource;
};

function asTransactions(value: unknown): ParsedVoiceTransaction[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((row): row is ParsedVoiceTransaction => Boolean(row) && typeof row === "object");
}

async function parseVoiceTranscriptViaApi(input: {
  transcript: string;
  categories: VoiceCategoryHint[];
}): Promise<SmartVoiceParseResult | null> {
  const token = await getBrowserAccessToken();
  if (!token) {
    return null;
  }

  const form = new FormData();
  form.append("transcript", input.transcript);
  form.append("categories", JSON.stringify(input.categories));

  let response: Response;
  try {
    response = await fetch("/api/expenses/parse-voice", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    return null;
  }

  if (response.status === 401 || response.status === 503 || response.status === 402 || response.status === 429) {
    return null;
  }

  const payload = (await response.json().catch(() => null)) as
    | { transcript?: string; transactions?: unknown; error?: string }
    | null;

  if (!response.ok) {
    if (response.status === 400) {
      throw new Error(payload?.error || "expenses.errTranscriptInvalid");
    }
    return null;
  }

  const transactions = asTransactions(payload?.transactions);
  if (transactions.length === 0) {
    return null;
  }

  return {
    transcript: payload?.transcript?.trim() || input.transcript,
    transactions,
    drafts: voiceTransactionsToDrafts(transactions),
    source: "openai",
  };
}

export async function parseVoiceTranscriptSmart(input: {
  transcript: string;
  categories: Category[];
}): Promise<SmartVoiceParseResult> {
  const local = {
    ...parseVoiceTranscriptLocally(input),
    source: "local" as const,
  };

  try {
    const remote = await parseVoiceTranscriptViaApi({
      transcript: input.transcript.trim(),
      categories: input.categories.map((category) => ({
        id: category.id,
        name: category.name,
        parent_category_id: category.parent_category_id,
        flow: category.flow,
        special_key: category.special_key ?? null,
      })),
    });

    if (remote) {
      return remote;
    }
  } catch {
    // Keep the local parse if the smart path fails.
  }

  return local;
}
