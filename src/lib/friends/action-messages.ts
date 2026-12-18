import type { FriendsActionResult } from "@/lib/friends/actions";

type Translate = (key: string, params?: Record<string, string>) => string;

export function resolveFriendsActionFeedback(
  result: FriendsActionResult,
  t: Translate,
): { error: string | null; message: string | null } {
  if (result.errorKey) {
    return { error: t(result.errorKey), message: null };
  }

  if (result.error) {
    return { error: result.error, message: null };
  }

  if (result.messageKey) {
    return { error: null, message: t(result.messageKey, result.messageParams) };
  }

  if (result.message) {
    return { error: null, message: result.message };
  }

  return { error: null, message: null };
}
