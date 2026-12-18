import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvestmentFormState } from "@/components/investments/InvestmentFormFields";
import type { InvestmentProfitFormState } from "@/components/investments/InvestmentProfitModal";
import type {
  Investment,
  InvestmentProfitEntry,
  InvestmentUpdate,
} from "@/lib/types/database";
import {
  addInvestmentFlow,
  addInvestmentProfitFlow,
  deleteInvestmentFlow,
  deleteInvestmentProfitFlow,
  editInvestmentFlow,
  updateInvestmentValueFlow,
} from "@/lib/investments/mutation-flows";
import {
  appendSortedInvestment,
  mergeSortedInvestment,
  moveInvestmentInList,
} from "@/lib/investments/mutations";
import { persistInvestmentOrder } from "@/lib/investments/order";

export async function addInvestmentAction(
  supabase: SupabaseClient,
  form: InvestmentFormState,
  investments: Investment[],
) {
  return addInvestmentFlow(supabase, form, investments);
}

export type InvestmentAddSubmitResult =
  | { ok: true; investment: Investment; messageKey: "investments.msgAdded" }
  | { ok: false; error: string | null };

export async function submitAddInvestment(
  event: FormEvent<HTMLFormElement>,
  supabase: SupabaseClient,
  form: InvestmentFormState,
  investments: Investment[],
): Promise<InvestmentAddSubmitResult> {
  event.preventDefault();
  const result = await addInvestmentAction(supabase, form, investments);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return { ok: true, investment: result.investment, messageKey: "investments.msgAdded" };
}

export async function editInvestmentAction(
  supabase: SupabaseClient,
  investmentId: string,
  form: InvestmentFormState,
) {
  return editInvestmentFlow(supabase, investmentId, form);
}

export type InvestmentEditSubmitResult =
  | { ok: true; investment: Investment; messageKey: "investments.msgUpdated" }
  | { ok: false; error: string | null };

export async function submitEditInvestment(
  event: FormEvent<HTMLFormElement>,
  supabase: SupabaseClient,
  investmentId: string,
  form: InvestmentFormState,
): Promise<InvestmentEditSubmitResult> {
  event.preventDefault();
  const result = await editInvestmentAction(supabase, investmentId, form);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return { ok: true, investment: result.investment, messageKey: "investments.msgUpdated" };
}

export async function addInvestmentProfitAction(
  supabase: SupabaseClient,
  investment: Investment,
  form: InvestmentProfitFormState,
  existingEntries: InvestmentProfitEntry[],
) {
  return addInvestmentProfitFlow(supabase, investment, form, existingEntries);
}

export type InvestmentProfitSubmitResult =
  | {
      ok: true;
      investment: Investment;
      entries: InvestmentProfitEntry[];
      messageKey: "investments.msgProfitLogged";
    }
  | { ok: false; error: string | null };

export async function submitInvestmentProfit(
  supabase: SupabaseClient,
  investment: Investment,
  form: InvestmentProfitFormState,
  existingEntries: InvestmentProfitEntry[],
): Promise<InvestmentProfitSubmitResult> {
  const result = await addInvestmentProfitAction(supabase, investment, form, existingEntries);

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return {
    ok: true,
    investment: result.investment,
    entries: result.entries,
    messageKey: "investments.msgProfitLogged",
  };
}

export async function deleteInvestmentProfitAction(
  supabase: SupabaseClient,
  investment: Investment,
  entryId: string,
  existingEntries: InvestmentProfitEntry[],
) {
  return deleteInvestmentProfitFlow(supabase, investment, entryId, existingEntries);
}

export type InvestmentDeleteProfitResult =
  | {
      ok: true;
      investment: Investment;
      entries: InvestmentProfitEntry[];
      messageKey: "investments.msgEntryDeleted";
    }
  | { ok: false; error: string | null };

export async function submitDeleteInvestmentProfit(
  supabase: SupabaseClient,
  investment: Investment,
  entryId: string,
  existingEntries: InvestmentProfitEntry[],
): Promise<InvestmentDeleteProfitResult> {
  const result = await deleteInvestmentProfitAction(
    supabase,
    investment,
    entryId,
    existingEntries,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return {
    ok: true,
    investment: result.investment,
    entries: result.entries,
    messageKey: "investments.msgEntryDeleted",
  };
}

export async function updateInvestmentValueAction(
  supabase: SupabaseClient,
  investment: Investment,
  currentValue: string,
  note: string | null,
) {
  return updateInvestmentValueFlow(supabase, investment, currentValue, note);
}

export type InvestmentValueSubmitResult =
  | {
      ok: true;
      investment: Investment;
      updateRow: InvestmentUpdate | null;
      messageKey: "investments.msgValueUpdated";
    }
  | { ok: false; error: string | null };

export async function submitInvestmentValue(
  supabase: SupabaseClient,
  investment: Investment,
  currentValue: string,
  note: string | null,
): Promise<InvestmentValueSubmitResult> {
  const result = await updateInvestmentValueAction(
    supabase,
    investment,
    currentValue,
    note,
  );

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  return {
    ok: true,
    investment: result.investment,
    updateRow: result.updateRow,
    messageKey: "investments.msgValueUpdated",
  };
}

export async function deleteInvestmentAction(supabase: SupabaseClient, investmentId: string) {
  return deleteInvestmentFlow(supabase, investmentId);
}

export async function persistInvestmentOrderAction(
  supabase: SupabaseClient,
  nextInvestments: Investment[],
) {
  try {
    const ordered = await persistInvestmentOrder(supabase, nextInvestments);
    return { ordered, error: null as string | null };
  } catch (caught) {
    return {
      ordered: null,
      error: caught instanceof Error ? caught.message : String(caught),
    };
  }
}

export function moveInvestmentAction(
  investments: Investment[],
  investmentId: string,
  direction: "up" | "down",
) {
  return moveInvestmentInList(investments, investmentId, direction);
}

export { appendSortedInvestment, mergeSortedInvestment, moveInvestmentInList };