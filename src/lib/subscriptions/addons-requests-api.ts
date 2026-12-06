import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AddonUnlockRequest,
  AddonUnlockRequestAdminRow,
} from "@/lib/subscriptions/addon-requests";

export async function requestAddonUnlock(
  supabase: SupabaseClient,
  input: { featureKey?: string | null; packKey?: string | null; note?: string | null },
) {
  const { data, error } = await supabase.rpc("request_addon_unlock", {
    p_feature_key: input.featureKey ?? null,
    p_pack_key: input.packKey ?? null,
    p_note: input.note ?? null,
  });

  return {
    request: (data as AddonUnlockRequest | null) ?? null,
    error: error?.message ?? null,
  };
}

export async function loadMyPendingUnlockRequests(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("addon_unlock_requests")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "pending");

  return {
    requests: (data ?? []) as AddonUnlockRequest[],
    error: error?.message ?? null,
  };
}

export async function loadAdminUnlockRequests(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("addon_unlock_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return { requests: [] as AddonUnlockRequestAdminRow[], error: error.message };
  }

  const rows = (data ?? []) as AddonUnlockRequest[];
  const userIds = [...new Set(rows.map((row) => row.user_id))];

  if (userIds.length === 0) {
    return { requests: [] as AddonUnlockRequestAdminRow[], error: null as string | null };
  }

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", userIds);

  if (profilesError) {
    return {
      requests: rows.map((row) => ({
        ...row,
        profile_full_name: null,
        profile_email: null,
      })),
      error: profilesError.message,
    };
  }

  const byId = new Map(
    (profiles ?? []).map((profile) => [
      profile.id as string,
      profile as { id: string; full_name: string | null; email: string | null },
    ]),
  );

  return {
    requests: rows.map((row) => {
      const profile = byId.get(row.user_id);
      return {
        ...row,
        profile_full_name: profile?.full_name ?? null,
        profile_email: profile?.email ?? null,
      };
    }),
    error: null as string | null,
  };
}

export async function adminResolveUnlockRequest(
  supabase: SupabaseClient,
  input: { requestId: string; approve: boolean; note?: string | null },
) {
  const { data, error } = await supabase.rpc("admin_resolve_addon_request", {
    p_request_id: input.requestId,
    p_approve: input.approve,
    p_note: input.note ?? null,
  });

  return {
    request: (data as AddonUnlockRequest | null) ?? null,
    error: error?.message ?? null,
  };
}
