import type { SupabaseClient } from "@supabase/supabase-js";
import type { RecurringFormState } from "@/lib/recurring/form";
import {
  deleteRecurringTransaction,
  saveRecurringTransaction,
  toggleRecurringActive,
} from "@/lib/recurring/mutations";
import {
  registerRecurringDueTransaction,
  skipRecurringDueTransaction,
} from "@/lib/recurring";
import type { RecurringTransaction } from "@/lib/types/database";

export function validateRecurringForm(form: RecurringFormState) {
  if (!form.walletId) {
    return "recurring.errWalletRequired";
  }

  if (form.type === "expense" && !form.categoryId) {
    return "recurring.errCategoryRequired";
  }

  return null;
}

export async function requireRecurringUser(supabase: SupabaseClient) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, error: "recurring.errLoginRequired" as const };
  }

  return { user, error: null };
}

export async function saveRecurringWithAuth(
  supabase: SupabaseClient,
  form: RecurringFormState,
  editingId: string | null,
) {
  const validationError = validateRecurringForm(form);
  if (validationError) {
    return { recurring: null, error: validationError };
  }

  const auth = await requireRecurringUser(supabase);
  if (auth.error || !auth.user) {
    return { recurring: null, error: auth.error ?? "recurring.errLoginRequired" };
  }

  const { recurring, error } = await saveRecurringTransaction(
    supabase,
    auth.user.id,
    form,
    editingId,
  );

  return { recurring, error: error?.message ?? (recurring ? null : "recurring.errLoginRequired") };
}

export async function registerDueWithAuth(
  supabase: SupabaseClient,
  recurring: RecurringTransaction,
) {
  const auth = await requireRecurringUser(supabase);
  if (auth.error || !auth.user) {
    return { ok: false as const, error: auth.error ?? "recurring.errLoginRequired" };
  }

  const result = await registerRecurringDueTransaction(supabase, auth.user.id, recurring);
  if (!result.ok) {
    return {
      ok: false as const,
      error:
        result.error === "already_registered" ? "recurring.errAlreadyRegistered" : result.error,
    };
  }

  return result;
}

export async function skipDueAction(supabase: SupabaseClient, recurring: RecurringTransaction) {
  return skipRecurringDueTransaction(supabase, recurring);
}

export async function toggleActiveAction(
  supabase: SupabaseClient,
  recurring: RecurringTransaction,
) {
  return toggleRecurringActive(supabase, recurring);
}

export async function deleteRecurringAction(supabase: SupabaseClient, id: string) {
  return deleteRecurringTransaction(supabase, id);
}
