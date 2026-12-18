import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildRecurringPayload,
  buildRecurringUpdatePayload,
  type RecurringFormState,
} from "@/lib/recurring/form";
import type { RecurringTransaction } from "@/lib/types/database";

const RECURRING_SELECT = "*, categories(name, icon, color), wallets(name, icon, color)";

export function sortRecurringsByDue(items: RecurringTransaction[]) {
  return [...items].sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
}

export function upsertSortedRecurring(
  current: RecurringTransaction[],
  saved: RecurringTransaction,
  editingId: string | null,
) {
  const next = editingId
    ? current.map((item) => (item.id === editingId ? saved : item))
    : [...current, saved];
  return sortRecurringsByDue(next);
}

export async function loadRecurringTransactions(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("recurring_transactions")
    .select(RECURRING_SELECT)
    .order("next_due_date", { ascending: true });

  if (error) {
    return { error, recurrings: [] as RecurringTransaction[] };
  }

  return { error: null, recurrings: (data ?? []) as RecurringTransaction[] };
}

export async function saveRecurringTransaction(
  supabase: SupabaseClient,
  userId: string,
  form: RecurringFormState,
  editingId: string | null,
) {
  const query = editingId
    ? supabase
        .from("recurring_transactions")
        .update(buildRecurringUpdatePayload(form))
        .eq("id", editingId)
    : supabase.from("recurring_transactions").insert({
        user_id: userId,
        ...buildRecurringPayload(form),
      });

  const { data, error } = await query.select(RECURRING_SELECT).single();

  if (error || !data) {
    return { error, recurring: null as RecurringTransaction | null };
  }

  return { error: null, recurring: data as RecurringTransaction };
}

export async function toggleRecurringActive(
  supabase: SupabaseClient,
  recurring: RecurringTransaction,
) {
  const { data, error } = await supabase
    .from("recurring_transactions")
    .update({ is_active: !recurring.is_active })
    .eq("id", recurring.id)
    .select(RECURRING_SELECT)
    .single();

  if (error || !data) {
    return { error, recurring: null as RecurringTransaction | null };
  }

  return { error: null, recurring: data as RecurringTransaction };
}

export async function deleteRecurringTransaction(supabase: SupabaseClient, id: string) {
  return supabase.from("recurring_transactions").delete().eq("id", id);
}
