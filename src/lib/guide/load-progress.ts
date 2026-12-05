import type { SupabaseClient } from "@supabase/supabase-js";
import { evaluateGuideSetupProgress } from "@/lib/guide/progress";
import { loadGuideProfileFlags } from "@/lib/guide/profile";
import type { GuideProfileFlags, GuideSetupProgress } from "@/lib/guide/types";

export type GuidePageData = {
  flags: GuideProfileFlags;
  progress: GuideSetupProgress;
};

async function countRows(supabase: SupabaseClient, table: string, userId: string) {
  const { count, error } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }

  return count ?? 0;
}

export async function loadGuidePageData(
  supabase: SupabaseClient,
  userId: string,
): Promise<GuidePageData> {
  const [flags, walletCount, categoryCount, transactionCount, planCount] = await Promise.all([
    loadGuideProfileFlags(supabase, userId),
    countRows(supabase, "wallets", userId),
    countRows(supabase, "categories", userId),
    countRows(supabase, "transactions", userId),
    countRows(supabase, "monthly_plans", userId),
  ]);

  return {
    flags,
    progress: evaluateGuideSetupProgress({
      walletCount,
      categoryCount,
      transactionCount,
      planCount,
      reportsAcknowledged: flags.guide_reports_ack,
    }),
  };
}
