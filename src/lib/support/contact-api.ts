import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildSupportContact,
  buildSupportContactDraft,
  type SupportContact,
  type SupportContactRow,
} from "@/lib/support/contact";

const SUPPORT_COLUMNS =
  "support_email, support_phone, support_facebook_url, support_instagram_url, support_tiktok_url, support_x_url";

async function fetchSupportRow(supabase: SupabaseClient) {
  return supabase
    .from("app_settings")
    .select(SUPPORT_COLUMNS)
    .eq("id", 1)
    .maybeSingle();
}

export async function loadSupportContact(supabase: SupabaseClient) {
  const { data, error } = await fetchSupportRow(supabase);

  if (error) {
    return {
      contact: buildSupportContact(null),
      error: error.message,
    };
  }

  return {
    contact: buildSupportContact(data as SupportContactRow | null),
    error: null as string | null,
  };
}

export async function loadSupportContactDraft(supabase: SupabaseClient) {
  const { data, error } = await fetchSupportRow(supabase);

  if (error) {
    return {
      contact: buildSupportContactDraft(null),
      error: error.message,
    };
  }

  return {
    contact: buildSupportContactDraft(data as SupportContactRow | null),
    error: null as string | null,
  };
}

export async function adminUpdateSupportContact(
  supabase: SupabaseClient,
  input: SupportContact,
) {
  const { data, error } = await supabase.rpc("admin_update_support_contact", {
    p_support_email: input.email.trim() || null,
    p_support_phone: input.phone.replace(/\D/g, "") || null,
    p_support_facebook_url: input.facebookUrl.trim() || null,
    p_support_instagram_url: input.instagramUrl.trim() || null,
    p_support_tiktok_url: input.tiktokUrl.trim() || null,
    p_support_x_url: input.xUrl.trim() || null,
  });

  if (error) {
    return { contact: null as SupportContact | null, error: error.message };
  }

  return {
    contact: buildSupportContactDraft(data as SupportContactRow),
    error: null as string | null,
  };
}
