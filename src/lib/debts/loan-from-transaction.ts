import type { SupabaseClient } from "@supabase/supabase-js";
import { debtRemaining } from "@/lib/debts/balance";
import {
  debtDirectionForLoanTransaction,
  getLoanCategoryKind,
  loanTransactionNote,
  type LoanCategoryKind,
} from "@/lib/debts/loan-categories";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Category, Debt, TransactionType } from "@/lib/types/database";

type LoanTxInput = {
  category: Pick<Category, "id" | "name"> & { special_key?: string | null };
  type: Extract<TransactionType, "income" | "expense">;
  amount: number;
  partyName: string;
  walletId: string;
  transactionDate: string;
  transactionId: string;
};

async function paidTotal(supabase: SupabaseClient, debtId: string) {
  const { data, error } = await supabase.from("debt_payments").select("amount").eq("debt_id", debtId);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).reduce((total, row) => total + Number(row.amount), 0);
}

async function findOpenDebtByParty(
  supabase: SupabaseClient,
  userId: string,
  name: string,
  direction: Debt["direction"],
) {
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .eq("user_id", userId)
    .eq("direction", direction)
    .eq("name", name.trim())
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "42P01" || error.message.includes("public.debts")) {
      throw new Error("debts.errTableMissing");
    }
    throw new Error(error.message);
  }

  const debts = (data ?? []) as Debt[];

  for (const debt of debts) {
    const paid = await paidTotal(supabase, debt.id);
    if (debtRemaining(Number(debt.principal), paid) > 0) {
      return { debt, paid };
    }
  }

  return null;
}

async function createOrIncreaseLoanDebt(
  supabase: SupabaseClient,
  userId: string,
  input: LoanTxInput,
  kind: LoanCategoryKind,
) {
  const party = input.partyName.trim();
  const direction = debtDirectionForLoanTransaction(kind, input.type);
  const existing = await findOpenDebtByParty(supabase, userId, party, direction);

  if (existing) {
    const nextPrincipal = Number(existing.debt.principal) + input.amount;
    const { error } = await supabase
      .from("debts")
      .update({
        principal: nextPrincipal,
        wallet_id: existing.debt.wallet_id ?? input.walletId,
      })
      .eq("id", existing.debt.id);

    if (error) {
      throw new Error(error.message);
    }

    return existing.debt.id;
  }

  const { data, error } = await supabase
    .from("debts")
    .insert({
      user_id: userId,
      name: party,
      direction,
      principal: input.amount,
      category_id: null,
      wallet_id: input.walletId,
      opened_on: input.transactionDate,
      notes: null,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "debts.errCreateFailed");
  }

  return data.id as string;
}

async function linkRepayment(
  supabase: SupabaseClient,
  userId: string,
  input: LoanTxInput,
  kind: LoanCategoryKind,
) {
  const party = input.partyName.trim();
  const direction = debtDirectionForLoanTransaction(kind, input.type);
  const existing = await findOpenDebtByParty(supabase, userId, party, direction);

  if (!existing) {
    throw new Error(`debts.errNoOpenForParty|${party}`);
  }

  const remaining = debtRemaining(Number(existing.debt.principal), existing.paid);

  if (!(remaining > 0)) {
    throw new Error("debts.errAlreadySettled");
  }

  // Keep wallet cash and debt ledger in lockstep — never silently truncate.
  if (input.amount - remaining > 0.001) {
    throw new Error(`debts.errRepayExceedsRemaining|${remaining}`);
  }

  const amount = input.amount;

  const { data: linked, error: linkedError } = await supabase
    .from("debt_payments")
    .select("id")
    .eq("transaction_id", input.transactionId)
    .limit(1);

  if (linkedError) {
    throw new Error(linkedError.message);
  }

  if ((linked ?? []).length > 0) {
    return existing.debt.id;
  }

  const { error } = await supabase.from("debt_payments").insert({
    user_id: userId,
    debt_id: existing.debt.id,
    transaction_id: input.transactionId,
    amount,
    paid_on: input.transactionDate,
  });

  if (error) {
    throw new Error(error.message);
  }

  return existing.debt.id;
}

export async function applyLoanCategoryTransaction(
  supabase: SupabaseClient,
  input: LoanTxInput,
) {
  const kind = getLoanCategoryKind(input.category);
  if (!kind) {
    return null;
  }

  const party = loanTransactionNote(input.partyName);
  if (!party) {
    throw new Error("debts.errPartyRequired");
  }

  if (!(input.amount > 0)) {
    throw new Error("debts.errAmountPositive");
  }

  const user = await requireAuthenticatedUser(supabase);

  if (kind === "loan") {
    return createOrIncreaseLoanDebt(supabase, user.id, { ...input, partyName: party }, kind);
  }

  return linkRepayment(supabase, user.id, { ...input, partyName: party }, kind);
}

export function listDebtPartyNames(debts: Array<Pick<Debt, "name">>) {
  const names = new Set<string>();
  for (const debt of debts) {
    const name = debt.name.trim();
    if (name) {
      names.add(name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b, "ar"));
}
