import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile, SubscriptionStatus } from "@/lib/types/database";

export type AdminSubscriberUpdate = {
  userId: string;
  fullName: string;
  phone: string;
  status: SubscriptionStatus;
  startsOn: string | null;
  endsOn: string | null;
  note: string | null;
};

export async function loadAdminProfiles(supabase: SupabaseClient) {
  const rpcResult = await supabase.rpc("admin_list_subscribers");

  if (!rpcResult.error) {
    return {
      profiles: (rpcResult.data ?? []) as Profile[],
      error: null as string | null,
    };
  }

  // Fallback before migration 050 is applied.
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (!error) {
    return {
      profiles: (data ?? []) as Profile[],
      error: null as string | null,
    };
  }

  return {
    profiles: [] as Profile[],
    error: error.message,
  };
}

export async function adminUpdateSubscriber(
  supabase: SupabaseClient,
  input: AdminSubscriberUpdate,
) {
  const { data, error } = await supabase.rpc("admin_update_subscriber", {
    p_user_id: input.userId,
    p_full_name: input.fullName,
    p_phone: input.phone,
    p_status: input.status,
    p_starts_on: input.startsOn,
    p_ends_on: input.endsOn,
    p_note: input.note,
  });

  return {
    profile: (data as Profile | null) ?? null,
    error: error?.message ?? null,
  };
}

export async function adminDeleteSubscriber(accessToken: string, userId: string) {
  const response = await fetch("/api/admin/delete-user", {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ userId }),
  });

  const payload = (await response.json().catch(() => ({}))) as { error?: string };

  if (!response.ok) {
    return { error: payload.error ?? "failed" };
  }

  return { error: null };
}

export function filterProfilesByQuery(profiles: Profile[], query: string) {
  const needle = query.trim().toLowerCase();

  if (!needle) {
    return profiles;
  }

  return profiles.filter((profile) => {
    const name = profile.full_name?.toLowerCase() ?? "";
    const email = profile.email?.toLowerCase() ?? "";
    const phone = profile.phone?.toLowerCase() ?? "";
    return name.includes(needle) || email.includes(needle) || phone.includes(needle);
  });
}
