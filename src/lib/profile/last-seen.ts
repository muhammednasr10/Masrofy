import type { SupabaseClient } from "@supabase/supabase-js";

const STORAGE_KEY = "masrofy:last-seen-touch";
const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export function shouldTouchLastSeen(now = Date.now()) {
  if (typeof window === "undefined") {
    return false;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  const previous = raw ? Number(raw) : 0;

  if (!Number.isFinite(previous) || now - previous >= TOUCH_INTERVAL_MS) {
    return true;
  }

  return false;
}

export function markLastSeenTouched(now = Date.now()) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, String(now));
}

export async function touchLastSeen(supabase: SupabaseClient) {
  if (!shouldTouchLastSeen()) {
    return { touched: false, error: null as string | null };
  }

  const { error } = await supabase.rpc("touch_last_seen");

  if (error) {
    return { touched: false, error: error.message };
  }

  markLastSeenTouched();
  return { touched: true, error: null as string | null };
}
