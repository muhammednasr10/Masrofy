import { createClient } from "@/lib/supabase/client";

/** Session token for authenticated /api routes. Returns null when signed out or unconfigured. */
export async function getBrowserAccessToken() {
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  } catch {
    return null;
  }
}
