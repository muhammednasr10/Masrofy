import { readPublicEnv } from "@/lib/public-env";
import { getSupabaseUrlValidationError } from "@/lib/supabase/env";

const authErrorKeys: Record<string, string> = {
  "Invalid login credentials": "auth.errInvalidCredentials",
  "Email not confirmed": "auth.errEmailNotConfirmed",
};

/** Map raw Supabase / network errors to stable `auth.*` message keys. */
export function translateAuthError(message: string) {
  if (authErrorKeys[message]) {
    return authErrorKeys[message];
  }

  if (/unexpected token '<'|<!doctype/i.test(message)) {
    return "auth.errConfigVercelHtml";
  }

  if (/invalid path specified in request url/i.test(message)) {
    return "auth.errConfigInvalidPath";
  }

  if (
    /typeerror|failed to fetch|networkerror|network request failed|load failed|fetch failed|econnrefused|enotfound|etimedout|socket hang up/i.test(
      message,
    )
  ) {
    return "auth.errNetwork";
  }

  return message;
}

export function resolveAuthFeedback(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  const key = translateAuthError(message);
  return key.startsWith("auth.") ? t(key) : key;
}

export function getSupabaseConfigHint() {
  return getSupabaseUrlValidationError(readPublicEnv("NEXT_PUBLIC_SUPABASE_URL"));
}
