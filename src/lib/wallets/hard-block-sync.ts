import type { SupabaseClient } from "@supabase/supabase-js";
import { writeCustodyHardBlock } from "@/lib/custody/hard-block-prefs";
import { writeCashBalanceHardBlock } from "@/lib/wallets/cash-hard-block-prefs";

export type SpendHardBlockPrefs = {
  cashHardBlock: boolean;
  custodyHardBlock: boolean;
};

/** Persist hard-block toggles to profiles (059+). Local mirrors stay authoritative offline. */
export async function persistSpendHardBlockPrefs(
  supabase: SupabaseClient,
  prefs: SpendHardBlockPrefs,
) {
  writeCashBalanceHardBlock(prefs.cashHardBlock);
  writeCustodyHardBlock(prefs.custodyHardBlock);

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return;
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      cash_hard_block: prefs.cashHardBlock,
      custody_hard_block: prefs.custodyHardBlock,
    })
    .eq("id", user.id);

  // Pre-059 schemas won't have the columns yet — ignore quietly.
  if (error && !/cash_hard_block|custody_hard_block|PGRST204/i.test(error.message)) {
    throw error;
  }
}

/** Prefer server prefs when available, then mirror into localStorage. */
export async function hydrateSpendHardBlockPrefs(
  supabase: SupabaseClient,
): Promise<SpendHardBlockPrefs | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("cash_hard_block, custody_hard_block")
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const prefs = {
    cashHardBlock: Boolean(
      (data as { cash_hard_block?: boolean | null }).cash_hard_block,
    ),
    custodyHardBlock: Boolean(
      (data as { custody_hard_block?: boolean | null }).custody_hard_block,
    ),
  };

  writeCashBalanceHardBlock(prefs.cashHardBlock);
  writeCustodyHardBlock(prefs.custodyHardBlock);
  return prefs;
}
