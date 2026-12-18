import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvestmentFormState } from "@/lib/investments/form";
import {
  deleteInvestmentProfitEntry,
  deleteInvestmentRecord,
  insertInvestment,
  insertInvestmentProfitEntry,
  syncVariableInvestmentValue,
  updateInvestmentCurrentValue,
  updateInvestmentRecord,
} from "@/lib/investments/mutations";
import {
  getVariableInvestmentValue,
  type InvestmentProfitFormState,
  validateInvestmentProfitForm,
} from "@/lib/investments/profit-entries";
import { sortInvestments, validateInvestmentForm } from "@/lib/investments/utils";
import type {
  Investment,
  InvestmentProfitEntry,
  InvestmentUpdate,
} from "@/lib/types/database";

type FlowError = { ok: false; error: string | null };
type FlowOk<T> = { ok: true } & T;

async function requireUserId(supabase: SupabaseClient): Promise<FlowOk<{ userId: string }> | FlowError> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "investments.errLoginRequired" };
  }

  return { ok: true, userId: user.id };
}

export async function addInvestmentFlow(
  supabase: SupabaseClient,
  form: InvestmentFormState,
  investments: Investment[],
): Promise<FlowOk<{ investment: Investment }> | FlowError> {
  const auth = await requireUserId(supabase);
  if (!auth.ok) {
    return auth;
  }

  const validationError = validateInvestmentForm(form);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const { investment, error } = await insertInvestment(
    supabase,
    auth.userId,
    form,
    investments,
  );

  if (error || !investment) {
    return { ok: false, error: error?.message ?? null };
  }

  return { ok: true, investment };
}

export async function editInvestmentFlow(
  supabase: SupabaseClient,
  investmentId: string,
  form: InvestmentFormState,
): Promise<FlowOk<{ investment: Investment }> | FlowError> {
  const validationError = validateInvestmentForm(form);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const { investment, error } = await updateInvestmentRecord(supabase, investmentId, form);

  if (error || !investment) {
    return { ok: false, error: error?.message ?? null };
  }

  return { ok: true, investment };
}

export async function addInvestmentProfitFlow(
  supabase: SupabaseClient,
  investment: Investment,
  form: InvestmentProfitFormState,
  existingEntries: InvestmentProfitEntry[],
): Promise<
  FlowOk<{ entry: InvestmentProfitEntry; investment: Investment; entries: InvestmentProfitEntry[] }> | FlowError
> {
  const auth = await requireUserId(supabase);
  if (!auth.ok) {
    return auth;
  }

  const validationError = validateInvestmentProfitForm(form);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const { entry, error: insertError } = await insertInvestmentProfitEntry(
    supabase,
    auth.userId,
    investment.id,
    form,
  );

  if (insertError || !entry) {
    return { ok: false, error: insertError?.message ?? null };
  }

  const entries = [entry, ...existingEntries];
  const { investment: updated, error: updateError } = await syncVariableInvestmentValue(
    supabase,
    investment,
    entries,
  );

  if (updateError || !updated) {
    return { ok: false, error: updateError?.message ?? null };
  }

  return { ok: true, entry, investment: updated, entries };
}

export async function deleteInvestmentProfitFlow(
  supabase: SupabaseClient,
  investment: Investment,
  entryId: string,
  existingEntries: InvestmentProfitEntry[],
): Promise<FlowOk<{ investment: Investment; entries: InvestmentProfitEntry[] }> | FlowError> {
  const { error: deleteError } = await deleteInvestmentProfitEntry(supabase, entryId);

  if (deleteError) {
    return { ok: false, error: deleteError.message };
  }

  const entries = existingEntries.filter((entry) => entry.id !== entryId);
  const { investment: updated, error: updateError } = await syncVariableInvestmentValue(
    supabase,
    investment,
    entries,
  );

  if (updateError || !updated) {
    return { ok: false, error: updateError?.message ?? null };
  }

  return { ok: true, investment: updated, entries };
}

export async function updateInvestmentValueFlow(
  supabase: SupabaseClient,
  investment: Investment,
  currentValue: string,
  note: string | null,
): Promise<
  FlowOk<{ investment: Investment; updateRow: InvestmentUpdate | null }> | FlowError
> {
  const nextValue = Number(currentValue);

  if (Number.isNaN(nextValue) || nextValue < 0) {
    return { ok: false, error: "investments.errCurrentValue" };
  }

  const { investment: updated, updateRow, error } = await updateInvestmentCurrentValue(
    supabase,
    investment,
    nextValue,
    note,
  );

  if (error || !updated) {
    return { ok: false, error: error?.message ?? null };
  }

  return { ok: true, investment: updated, updateRow };
}

export async function deleteInvestmentFlow(
  supabase: SupabaseClient,
  investmentId: string,
): Promise<{ ok: true } | FlowError> {
  const { error } = await deleteInvestmentRecord(supabase, investmentId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export function replaceInvestmentInList(
  investments: Investment[],
  investmentId: string,
  next: Investment,
) {
  return sortInvestments(
    investments.map((investment) => (investment.id === investmentId ? next : investment)),
  );
}

export function removeInvestmentFromList(investments: Investment[], investmentId: string) {
  return sortInvestments(investments.filter((investment) => investment.id !== investmentId));
}

/** Exposed for tests/callers that only need the synced value math. */
export { getVariableInvestmentValue };
