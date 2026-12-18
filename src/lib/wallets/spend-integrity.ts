import type { SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseError } from "@/lib/supabase/errors";

export type SpendIntegrityViolation =
  | "cash_overdraft_hard_block"
  | "personal_available_hard_block"
  | "wallet_not_found"
  | "spend_amount_invalid"
  | "unknown";

export function classifySpendIntegrityError(message: string): SpendIntegrityViolation | null {
  const lower = message.toLowerCase();
  if (lower.includes("cash_overdraft_hard_block")) {
    return "cash_overdraft_hard_block";
  }
  if (lower.includes("personal_available_hard_block")) {
    return "personal_available_hard_block";
  }
  if (lower.includes("wallet_not_found")) {
    return "wallet_not_found";
  }
  if (lower.includes("spend_amount_invalid")) {
    return "spend_amount_invalid";
  }
  return null;
}

export function spendIntegrityErrorKey(violation: SpendIntegrityViolation) {
  switch (violation) {
    case "cash_overdraft_hard_block":
      return "expenses.errCashHardBlock";
    case "personal_available_hard_block":
      return "expenses.errPersonalHardBlockServer";
    case "wallet_not_found":
      return "expenses.errWalletRequired";
    case "spend_amount_invalid":
      return "expenses.errSaveFailed";
    default:
      return "expenses.errSaveFailed";
  }
}

function isMissingAssertRpc(error: { code?: string; message?: string } | null) {
  if (!error) {
    return false;
  }
  const message = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST202" ||
    message.includes("assert_wallet_spend_integrity") ||
    message.includes("could not find the function")
  );
}

/** Server-side hard-block check. No-ops when migration 059 is not applied yet. */
export async function assertWalletSpendIntegrity(
  supabase: SupabaseClient,
  input: {
    walletId: string;
    cashAmount: number;
    personalShare?: number | null;
  },
): Promise<{ ok: true } | { ok: false; key: string }> {
  const { error } = await supabase.rpc("assert_wallet_spend_integrity", {
    p_wallet_id: input.walletId,
    p_cash_amount: input.cashAmount,
    p_personal_share: input.personalShare ?? null,
  });

  if (!error) {
    return { ok: true };
  }

  if (isMissingAssertRpc(error)) {
    return { ok: true };
  }

  const fields = readSupabaseError(error);
  const violation = classifySpendIntegrityError(fields.message) ?? "unknown";
  return { ok: false, key: spendIntegrityErrorKey(violation) };
}
