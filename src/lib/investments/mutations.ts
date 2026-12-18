import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvestmentFormState } from "@/lib/investments/form";
import { buildInvestmentPayload } from "@/lib/investments/form";
import {
  getVariableInvestmentValue,
  type InvestmentProfitFormState,
} from "@/lib/investments/profit-entries";
import { sortInvestments } from "@/lib/investments/utils";
import { isMissingSupabaseTableError } from "@/lib/supabase/errors";
import type {
  Investment,
  InvestmentProfitEntry,
  InvestmentUpdate,
} from "@/lib/types/database";

export async function insertInvestment(
  supabase: SupabaseClient,
  userId: string,
  form: InvestmentFormState,
  investments: Investment[],
) {
  const nextSortOrder =
    investments.length > 0
      ? Math.max(...investments.map((investment) => investment.sort_order)) + 1
      : 1;

  const { data, error } = await supabase
    .from("investments")
    .insert({
      user_id: userId,
      ...buildInvestmentPayload(form),
      sort_order: nextSortOrder,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { error, investment: null as Investment | null };
  }

  return {
    error: null,
    investment: data as Investment,
  };
}

export async function updateInvestmentRecord(
  supabase: SupabaseClient,
  investmentId: string,
  form: InvestmentFormState,
) {
  const payload = buildInvestmentPayload(form, {
    includeCurrentValue: form.isFixedReturn,
  });

  const { data, error } = await supabase
    .from("investments")
    .update(payload)
    .eq("id", investmentId)
    .select("*")
    .single();

  if (error || !data) {
    return { error, investment: null as Investment | null };
  }

  return { error: null, investment: data as Investment };
}

export function mergeSortedInvestment(
  current: Investment[],
  next: Investment,
  matchId: string,
) {
  return sortInvestments(
    current.map((investment) => (investment.id === matchId ? next : investment)),
  );
}

export function appendSortedInvestment(current: Investment[], next: Investment) {
  return sortInvestments([...current, next]);
}

export function moveInvestmentInList(
  investments: Investment[],
  investmentId: string,
  direction: "up" | "down",
) {
  const ordered = sortInvestments(investments);
  const index = ordered.findIndex((investment) => investment.id === investmentId);

  if (index === -1) {
    return null;
  }

  const targetIndex = direction === "up" ? index - 1 : index + 1;

  if (targetIndex < 0 || targetIndex >= ordered.length) {
    return null;
  }

  const nextInvestments = [...ordered];
  [nextInvestments[index], nextInvestments[targetIndex]] = [
    nextInvestments[targetIndex],
    nextInvestments[index],
  ];

  return nextInvestments;
}

export async function insertInvestmentProfitEntry(
  supabase: SupabaseClient,
  userId: string,
  investmentId: string,
  form: InvestmentProfitFormState,
) {
  const { data, error } = await supabase
    .from("investment_profit_entries")
    .insert({
      user_id: userId,
      investment_id: investmentId,
      profit_amount: Number(form.profitAmount),
      period_start: form.periodStart.trim() || null,
      period_end: form.periodEnd,
      note: form.note.trim() || null,
    })
    .select("*")
    .single();

  if (error) {
    if (isMissingSupabaseTableError(error, "investment_profit_entries")) {
      return { error: { ...error, message: "investments.errMigration012" }, entry: null };
    }
    return { error, entry: null as InvestmentProfitEntry | null };
  }

  return { error: null, entry: data as InvestmentProfitEntry };
}

export async function syncVariableInvestmentValue(
  supabase: SupabaseClient,
  investment: Investment,
  entries: InvestmentProfitEntry[],
) {
  const nextValue = getVariableInvestmentValue(investment, entries);
  const { data, error } = await supabase
    .from("investments")
    .update({ current_value: nextValue })
    .eq("id", investment.id)
    .select("*")
    .single();

  if (error || !data) {
    return { error, investment: null as Investment | null };
  }

  return { error: null, investment: data as Investment };
}

export async function deleteInvestmentProfitEntry(
  supabase: SupabaseClient,
  entryId: string,
) {
  return supabase.from("investment_profit_entries").delete().eq("id", entryId);
}

export async function updateInvestmentCurrentValue(
  supabase: SupabaseClient,
  investment: Investment,
  nextValue: number,
  note: string | null,
) {
  const previousValue = Number(investment.current_value);
  const { data, error } = await supabase
    .from("investments")
    .update({ current_value: nextValue })
    .eq("id", investment.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      error,
      investment: null as Investment | null,
      updateRow: null as InvestmentUpdate | null,
    };
  }

  let updateRow: InvestmentUpdate | null = null;

  if (previousValue !== nextValue) {
    const { data: inserted } = await supabase
      .from("investment_updates")
      .insert({
        user_id: investment.user_id,
        investment_id: investment.id,
        previous_value: previousValue,
        new_value: nextValue,
        note,
      })
      .select("*")
      .single();

    updateRow = (inserted as InvestmentUpdate | null) ?? null;
  }

  return { error: null, investment: data as Investment, updateRow };
}

export async function deleteInvestmentRecord(supabase: SupabaseClient, id: string) {
  return supabase.from("investments").delete().eq("id", id);
}
