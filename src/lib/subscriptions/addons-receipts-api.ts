import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AddonUnlockReceipt,
  AddonUnlockReceiptAdminRow,
} from "@/lib/subscriptions/addon-receipts";

export async function loadAdminUnlockReceipts(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("addon_unlock_receipts")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(150);

  if (error) {
    return { receipts: [] as AddonUnlockReceiptAdminRow[], error: error.message };
  }

  const rows = (data ?? []) as AddonUnlockReceipt[];
  const userIds = [...new Set(rows.map((row) => row.user_id))];

  if (userIds.length === 0) {
    return { receipts: [] as AddonUnlockReceiptAdminRow[], error: null as string | null };
  }

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email")
    .in("id", userIds);

  const byId = new Map(
    (profiles ?? []).map((profile) => [
      profile.id as string,
      profile as { id: string; full_name: string | null; email: string | null },
    ]),
  );

  return {
    receipts: rows.map((row) => {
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

export async function refreshAdminUnlockReceipts(
  supabase: SupabaseClient,
  setReceipts: (receipts: AddonUnlockReceiptAdminRow[]) => void,
) {
  const result = await loadAdminUnlockReceipts(supabase);
  if (!result.error) {
    setReceipts(result.receipts);
  }
  return result;
}

export async function adminCreateAddonReceipt(
  supabase: SupabaseClient,
  input: {
    userId: string;
    featureKey?: string | null;
    packKey?: string | null;
    amount?: number | null;
    note?: string | null;
  },
) {
  const { data, error } = await supabase.rpc("admin_create_addon_receipt", {
    p_user_id: input.userId,
    p_feature_key: input.featureKey ?? null,
    p_pack_key: input.packKey ?? null,
    p_amount: input.amount ?? null,
    p_note: input.note ?? null,
  });

  return {
    receipt: (data as AddonUnlockReceipt | null) ?? null,
    error: error?.message ?? null,
  };
}
