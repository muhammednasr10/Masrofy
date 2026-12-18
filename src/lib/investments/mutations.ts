import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvestmentFormState } from "@/lib/investments/form";
import { buildInvestmentPayload } from "@/lib/investments/form";
import { sortInvestments } from "@/lib/investments/utils";
import type { Investment } from "@/lib/types/database";

export async function persistInvestmentOrder(
  supabase: SupabaseClient,
  nextInvestments: Investment[],
) {
  const updates = nextInvestments.map((investment, index) =>
    supabase
      .from("investments")
      .update({ sort_order: index + 1 })
      .eq("id", investment.id),
  );

  const results = await Promise.all(updates);
  const failed = results.find((result) => result.error);

  if (failed?.error) {
    return { error: failed.error, investments: null as Investment[] | null };
  }

  return {
    error: null,
    investments: nextInvestments.map((investment, index) => ({
      ...investment,
      sort_order: index + 1,
    })),
  };
}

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
