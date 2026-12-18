import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseUrlValidationError,
  normalizeSupabaseUrl,
} from "@/lib/supabase/env";
import { readPublicEnv } from "@/lib/public-env";

export type SupabaseHealth = {
  connected: boolean;
  configuredHost: string | null;
  message: string;
};

function getConfiguredSupabaseHost() {
  const normalized = normalizeSupabaseUrl(readPublicEnv("NEXT_PUBLIC_SUPABASE_URL"));

  if (!normalized) {
    return null;
  }

  try {
    return new URL(normalized).hostname;
  } catch {
    return "invalid-url";
  }
}

export async function checkSupabaseHealth(supabase: SupabaseClient): Promise<SupabaseHealth> {
  const configuredHost = getConfiguredSupabaseHost();
  const configError = getSupabaseUrlValidationError(readPublicEnv("NEXT_PUBLIC_SUPABASE_URL"));

  if (configError) {
    return { connected: false, configuredHost, message: configError };
  }

  try {
    const checks: Array<{ table: "wallets" | "friendships" | "categories"; missing: string }> = [
      {
        table: "wallets",
        missing: "auth.healthMissingWallets",
      },
      {
        table: "friendships",
        missing: "auth.healthMissingFriendships",
      },
      {
        table: "categories",
        missing: "auth.healthMissingTables",
      },
    ];

    for (const check of checks) {
      const { error } = await supabase.from(check.table).select("id").limit(1);

      if (error) {
        return {
          connected: false,
          configuredHost,
          message:
            error.code === "PGRST125"
              ? "auth.healthInvalidPath"
              : error.code === "PGRST205"
                ? check.missing
                : error.message,
        };
      }
    }

    return {
      connected: true,
      configuredHost,
      message: "auth.healthConnected",
    };
  } catch (connectionError) {
    const message =
      connectionError instanceof Error ? connectionError.message : String(connectionError);

    return {
      connected: false,
      configuredHost,
      message: /fetch failed|failed to fetch|enotfound|econnrefused|etimedout/i.test(message)
        ? `auth.errSupabaseUnreachable|${configuredHost ?? "unknown"}`
        : message,
    };
  }
}
