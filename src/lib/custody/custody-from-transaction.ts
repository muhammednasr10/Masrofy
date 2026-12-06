import type { SupabaseClient } from "@supabase/supabase-js";
import { getCustodyWalletRemaining } from "@/lib/custody/balance";
import {
  custodyTransactionNote,
  getCustodyCategoryKind,
} from "@/lib/custody/custody-categories";
import { receiveCustody, returnCustody } from "@/lib/custody/commands";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Category, Custody, Transaction, TransactionType } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";

type CustodyTxInput = {
  category: Pick<Category, "id" | "name"> & { special_key?: string | null };
  type: Extract<TransactionType, "income" | "expense">;
  amount: number;
  partyName: string;
  walletId: string;
  transactionDate: string;
  note?: string | null;
};

async function loadAllocationsForCustody(supabase: SupabaseClient, custodyId: string) {
  const { data, error } = await supabase
    .from("custody_wallet_balances")
    .select("custody_id, wallet_id, amount_remaining")
    .eq("custody_id", custodyId);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => ({
    custody_id: row.custody_id as string,
    wallet_id: row.wallet_id as string,
    amount_remaining: Number(row.amount_remaining),
  }));
}

async function findOpenCustodiesByPerson(
  supabase: SupabaseClient,
  userId: string,
  personName: string,
) {
  const { data, error } = await supabase
    .from("custodies")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "open")
    .eq("person_name", personName.trim())
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "42P01" || error.message.includes("public.custodies")) {
      throw new Error("جدول الأمانات لسه مش موجود. نفّذ ملف 047_wallet_custody.sql في محرر SQL.");
    }
    throw new Error(error.message);
  }

  return (data ?? []) as Custody[];
}

async function fetchCustodyTransaction(supabase: SupabaseClient, transactionId: string) {
  const { data, error } = await supabase
    .from("transactions")
    .select("*, categories(name, icon, color, special_key), wallets(name, icon, color)")
    .eq("id", transactionId)
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "تعذر قراءة حركة الأمانة.");
  }

  return data as Transaction;
}

async function topUpExistingCustody(
  supabase: SupabaseClient,
  userId: string,
  custody: Custody,
  input: CustodyTxInput,
) {
  const amount = roundMoney(input.amount);
  const allocations = await loadAllocationsForCustody(supabase, custody.id);
  const current = getCustodyWalletRemaining(custody.id, input.walletId, allocations);

  const { data: tx, error: txError } = await supabase
    .from("transactions")
    .insert({
      user_id: userId,
      wallet_id: input.walletId,
      category_id: null,
      amount,
      type: "custody",
      transfer_role: "in",
      note: input.note?.trim() || `أمانة واردة: ${custody.person_name}`,
      transaction_date: input.transactionDate,
    })
    .select("id")
    .single();

  if (txError || !tx) {
    throw new Error(txError?.message ?? "تعذر تسجيل استلام الأمانة.");
  }

  const nextAmount = roundMoney(current + amount);
  if (current > 0) {
    const { error } = await supabase
      .from("custody_wallet_balances")
      .update({ amount_remaining: nextAmount, updated_at: new Date().toISOString() })
      .eq("custody_id", custody.id)
      .eq("wallet_id", input.walletId);

    if (error) {
      throw new Error(error.message);
    }
  } else {
    const { error } = await supabase.from("custody_wallet_balances").insert({
      user_id: userId,
      custody_id: custody.id,
      wallet_id: input.walletId,
      amount_remaining: nextAmount,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  const { error: movementError } = await supabase.from("custody_movements").insert({
    user_id: userId,
    custody_id: custody.id,
    wallet_id: input.walletId,
    amount,
    kind: "receive",
    transaction_id: tx.id,
    movement_date: input.transactionDate,
    note: input.note?.trim() || null,
  });

  if (movementError) {
    throw new Error(movementError.message);
  }

  await supabase.from("custodies").update({ status: "open" }).eq("id", custody.id);

  return fetchCustodyTransaction(supabase, tx.id as string);
}

/**
 * أمانة / رد الأمانة categories: update custody ledger instead of debts.
 * Creates custody wallet transactions (budget-neutral), not expense/income.
 */
export async function applyCustodyCategoryTransaction(
  supabase: SupabaseClient,
  input: CustodyTxInput,
): Promise<Transaction> {
  const kind = getCustodyCategoryKind(input.category);
  if (!kind) {
    throw new Error("الفئة مش فئة أمانة.");
  }

  const party = custodyTransactionNote(input.partyName);
  if (!party) {
    throw new Error("اختَر أو اكتب صاحب الأمانة.");
  }

  const amount = roundMoney(input.amount);
  if (!(amount > 0)) {
    throw new Error("المبلغ لازم يكون أكبر من صفر.");
  }

  if (!input.walletId) {
    throw new Error("اختر المحفظة.");
  }

  const user = await requireAuthenticatedUser(supabase);

  if (kind === "custody") {
    const open = await findOpenCustodiesByPerson(supabase, user.id, party);

    // Prefer wallet-local open custody, else any open custody for the person.
    let selected: Custody | null = null;
    for (const custody of open) {
      const allocations = await loadAllocationsForCustody(supabase, custody.id);
      if (getCustodyWalletRemaining(custody.id, input.walletId, allocations) > 0) {
        selected = custody;
        break;
      }
    }
    if (!selected && open[0]) {
      selected = open[0];
    }

    if (selected) {
      return topUpExistingCustody(supabase, user.id, selected, {
        ...input,
        partyName: party,
        note: input.note ?? `أمانة واردة: ${party}`,
      });
    }

    await receiveCustody(supabase, {
      personName: party,
      purpose: "",
      walletId: input.walletId,
      amount,
      movementDate: input.transactionDate,
      note: input.note?.trim() || undefined,
    });

    const { data: latest, error } = await supabase
      .from("transactions")
      .select("*, categories(name, icon, color, special_key), wallets(name, icon, color)")
      .eq("user_id", user.id)
      .eq("type", "custody")
      .eq("transfer_role", "in")
      .eq("wallet_id", input.walletId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !latest) {
      throw new Error(error?.message ?? "تم إنشاء الأمانة لكن تعذر قراءة الحركة.");
    }

    return latest as Transaction;
  }

  const open = await findOpenCustodiesByPerson(supabase, user.id, party);
  let match: { custody: Custody; remainingOnWallet: number } | null = null;

  for (const custody of open) {
    const allocations = await loadAllocationsForCustody(supabase, custody.id);
    const remainingOnWallet = getCustodyWalletRemaining(custody.id, input.walletId, allocations);
    if (remainingOnWallet > 0) {
      match = { custody, remainingOnWallet };
      break;
    }
  }

  if (!match) {
    throw new Error(`مفيش أمانة مفتوحة لـ «${party}» على المحفظة دي.`);
  }

  const returnAmount = Math.min(amount, match.remainingOnWallet);
  await returnCustody(supabase, {
    custodyId: match.custody.id,
    walletId: input.walletId,
    amount: returnAmount,
    movementDate: input.transactionDate,
    note: input.note?.trim() || `رد أمانة: ${party}`,
  });

  const { data: latest, error } = await supabase
    .from("transactions")
    .select("*, categories(name, icon, color, special_key), wallets(name, icon, color)")
    .eq("user_id", user.id)
    .eq("type", "custody")
    .eq("transfer_role", "out")
    .eq("wallet_id", input.walletId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !latest) {
    throw new Error(error?.message ?? "تم رد الأمانة لكن تعذر قراءة الحركة.");
  }

  return latest as Transaction;
}

export function listCustodyPartyNames(custodies: Array<Pick<Custody, "person_name">>) {
  const names = new Set<string>();
  for (const custody of custodies) {
    const name = custody.person_name.trim();
    if (name) {
      names.add(name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b, "ar"));
}
