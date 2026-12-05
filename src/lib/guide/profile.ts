import type { SupabaseClient } from "@supabase/supabase-js";
import type { GuideProfileFlags } from "@/lib/guide/types";

const GUIDE_PROFILE_SELECT =
  "guide_welcome_seen, guide_tour_completed, guide_reports_ack, onboarding_completed";

function asFlags(row: Partial<GuideProfileFlags> | null | undefined): GuideProfileFlags {
  return {
    guide_welcome_seen: Boolean(row?.guide_welcome_seen),
    guide_tour_completed: Boolean(row?.guide_tour_completed),
    guide_reports_ack: Boolean(row?.guide_reports_ack),
    onboarding_completed: row?.onboarding_completed ?? true,
  };
}

export async function loadGuideProfileFlags(
  supabase: SupabaseClient,
  userId: string,
): Promise<GuideProfileFlags> {
  const { data, error } = await supabase
    .from("profiles")
    .select(GUIDE_PROFILE_SELECT)
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    // Columns may be missing until migration 046 is applied — fail soft.
    if (error.message.includes("guide_welcome_seen") || error.code === "42703") {
      return {
        guide_welcome_seen: true,
        guide_tour_completed: false,
        guide_reports_ack: false,
        onboarding_completed: true,
      };
    }

    throw new Error(error.message);
  }

  return asFlags(data as Partial<GuideProfileFlags> | null);
}

export async function markGuideWelcomeSeen(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase
    .from("profiles")
    .update({
      guide_welcome_seen: true,
      // Soft onboarding: dismissing welcome must not leave a blocking flag behind.
      onboarding_completed: true,
    })
    .eq("id", userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function markGuideTourCompleted(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase
    .from("profiles")
    .update({
      guide_tour_completed: true,
      guide_welcome_seen: true,
      onboarding_completed: true,
    })
    .eq("id", userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function markGuideReportsAcknowledged(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase
    .from("profiles")
    .update({ guide_reports_ack: true })
    .eq("id", userId);

  if (error) {
    throw new Error(error.message);
  }
}
