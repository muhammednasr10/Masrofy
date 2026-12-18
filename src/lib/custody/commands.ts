import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getCustodyRemaining,
  getCustodyWalletRemaining,
} from "@/lib/custody/balance";
import {
  custodyCommandTodayKey,
  custodyMigrationHint,
  insertCustodyCashTransaction,
  insertCustodyMovement,
  loadCustodyAllocations,
  syncCustodyStatus,
  upsertCustodyAllocation,
} from "@/lib/custody/commands-shared";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Custody } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";

export {
  adjustCustodyClaim,
  spendCustodyTowardExpense,
  type AdjustCustodyClaimInput,
  type SpendCustodyTowardExpenseInput,
} from "@/lib/custody/commands-spend";

const todayKey = custodyCommandTodayKey;
const migrationHint = custodyMigrationHint;
const loadAllocations = loadCustodyAllocations;
const upsertAllocation = upsertCustodyAllocation;
const insertMovement = insertCustodyMovement;
const insertCustodyTransaction = insertCustodyCashTransaction;

export type ReceiveCustodyInput = {
  personName: string;
  purpose: string;
  walletId: string;
  amount: number;
  movementDate: string;
  note?: string;
};

export async function receiveCustody(supabase: SupabaseClient, input: ReceiveCustodyInput) {
  const user = await requireAuthenticatedUser(supabase);
  const personName = input.personName.trim();
  const amount = roundMoney(input.amount);

  if (!personName) {
    throw new Error("اكتب اسم صاحب الأمانة.");
  }

  if (!(amount > 0)) {
    throw new Error("المبلغ لازم يكون أكبر من صفر.");
  }

  if (!input.walletId) {
    throw new Error("اختر المحفظة.");
  }

  const { data: custody, error: custodyError } = await supabase
    .from("custodies")
    .insert({
      user_id: user.id,
      person_name: personName,
      purpose: input.purpose.trim() || null,
      status: "open",
    })
    .select("*")
    .single();

  if (custodyError || !custody) {
    throw new Error(migrationHint(custodyError ?? { message: "" }) ?? custodyError?.message ?? "تعذر إنشاء الأمانة.");
  }

  const note =
    input.note?.trim() ||
    `أمانة واردة: ${personName}${input.purpose.trim() ? ` — ${input.purpose.trim()}` : ""}`;
  const transactionId = await insertCustodyTransaction(supabase, {
    userId: user.id,
    walletId: input.walletId,
    amount,
    role: "in",
    note,
    transactionDate: input.movementDate || todayKey(),
  });

  await upsertAllocation(supabase, user.id, custody.id, input.walletId, amount);
  await insertMovement(supabase, {
    userId: user.id,
    custodyId: custody.id,
    walletId: input.walletId,
    amount,
    kind: "receive",
    transactionId,
    movementDate: input.movementDate || todayKey(),
    note: input.note,
  });

  return custody as Custody;
}

export type AllocateCustodyInput = {
  personName: string;
  purpose: string;
  walletId: string;
  amount: number;
  movementDate: string;
  note?: string;
  personalAvailable?: number;
};

export async function allocateCustody(supabase: SupabaseClient, input: AllocateCustodyInput) {
  const user = await requireAuthenticatedUser(supabase);
  const personName = input.personName.trim();
  const amount = roundMoney(input.amount);

  if (!personName) {
    throw new Error("اكتب اسم صاحب الأمانة.");
  }

  if (!(amount > 0)) {
    throw new Error("المبلغ لازم يكون أكبر من صفر.");
  }

  if (!input.walletId) {
    throw new Error("اختر المحفظة.");
  }

  if (
    input.personalAvailable != null &&
    amount > roundMoney(input.personalAvailable)
  ) {
    throw new Error("المبلغ أكبر من المتاح الشخصي في المحفظة.");
  }

  const { data: custody, error: custodyError } = await supabase
    .from("custodies")
    .insert({
      user_id: user.id,
      person_name: personName,
      purpose: input.purpose.trim() || null,
      status: "open",
    })
    .select("*")
    .single();

  if (custodyError || !custody) {
    throw new Error(migrationHint(custodyError ?? { message: "" }) ?? custodyError?.message ?? "تعذر إنشاء الأمانة.");
  }

  // Allocate reserves existing balance — no wallet transaction.
  await upsertAllocation(supabase, user.id, custody.id, input.walletId, amount);
  await insertMovement(supabase, {
    userId: user.id,
    custodyId: custody.id,
    walletId: input.walletId,
    amount,
    kind: "allocate",
    movementDate: input.movementDate || todayKey(),
    note: input.note,
  });

  return custody as Custody;
}

export type ReturnCustodyInput = {
  custodyId: string;
  walletId: string;
  amount: number;
  movementDate: string;
  note?: string;
  walletActualBalance?: number;
};

export async function returnCustody(supabase: SupabaseClient, input: ReturnCustodyInput) {
  const user = await requireAuthenticatedUser(supabase);
  const amount = roundMoney(input.amount);

  if (!(amount > 0)) {
    throw new Error("المبلغ لازم يكون أكبر من صفر.");
  }

  const { data: custody, error: custodyError } = await supabase
    .from("custodies")
    .select("*")
    .eq("id", input.custodyId)
    .maybeSingle();

  if (custodyError) {
    throw new Error(migrationHint(custodyError) ?? custodyError.message);
  }

  if (!custody) {
    throw new Error("الأمانة غير موجودة.");
  }

  const allocations = await loadAllocations(supabase, input.custodyId);
  const remainingOnWallet = getCustodyWalletRemaining(input.custodyId, input.walletId, allocations);

  if (amount > remainingOnWallet) {
    throw new Error("المبلغ أكبر من المتبقي من الأمانة على هذه المحفظة.");
  }

  if (
    input.walletActualBalance != null &&
    amount > roundMoney(input.walletActualBalance)
  ) {
    throw new Error("المبلغ أكبر من الرصيد الفعلي للمحفظة.");
  }

  const note =
    input.note?.trim() || `رد أمانة: ${custody.person_name as string}`;
  const transactionId = await insertCustodyTransaction(supabase, {
    userId: user.id,
    walletId: input.walletId,
    amount,
    role: "out",
    note,
    transactionDate: input.movementDate || todayKey(),
  });

  await upsertAllocation(
    supabase,
    user.id,
    input.custodyId,
    input.walletId,
    remainingOnWallet - amount,
  );
  await insertMovement(supabase, {
    userId: user.id,
    custodyId: input.custodyId,
    walletId: input.walletId,
    amount,
    kind: "return",
    transactionId,
    movementDate: input.movementDate || todayKey(),
    note: input.note,
  });

  await syncCustodyStatus(supabase, input.custodyId);
}

export type TransferCustodyInput = {
  custodyId: string;
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  movementDate: string;
  note?: string;
};

export async function transferCustody(supabase: SupabaseClient, input: TransferCustodyInput) {
  const user = await requireAuthenticatedUser(supabase);
  const amount = roundMoney(input.amount);

  if (!(amount > 0)) {
    throw new Error("المبلغ لازم يكون أكبر من صفر.");
  }

  if (!input.fromWalletId || !input.toWalletId) {
    throw new Error("اختر محفظة المصدر والوجهة.");
  }

  if (input.fromWalletId === input.toWalletId) {
    throw new Error("اختر محفظتين مختلفتين.");
  }

  const { data: custody, error: custodyError } = await supabase
    .from("custodies")
    .select("*")
    .eq("id", input.custodyId)
    .maybeSingle();

  if (custodyError) {
    throw new Error(migrationHint(custodyError) ?? custodyError.message);
  }

  if (!custody) {
    throw new Error("الأمانة غير موجودة.");
  }

  const allocations = await loadAllocations(supabase, input.custodyId);
  const remainingOnSource = getCustodyWalletRemaining(
    input.custodyId,
    input.fromWalletId,
    allocations,
  );

  if (amount > remainingOnSource) {
    throw new Error("المبلغ أكبر من متبقي الأمانة على محفظة المصدر.");
  }

  const destRemaining = getCustodyWalletRemaining(
    input.custodyId,
    input.toWalletId,
    allocations,
  );
  const personName = custody.person_name as string;
  const note = input.note?.trim() || `نقل أمانة: ${personName}`;
  const date = input.movementDate || todayKey();

  const outTxId = await insertCustodyTransaction(supabase, {
    userId: user.id,
    walletId: input.fromWalletId,
    amount,
    role: "out",
    note,
    transactionDate: date,
  });
  const inTxId = await insertCustodyTransaction(supabase, {
    userId: user.id,
    walletId: input.toWalletId,
    amount,
    role: "in",
    note,
    transactionDate: date,
  });

  await upsertAllocation(
    supabase,
    user.id,
    input.custodyId,
    input.fromWalletId,
    remainingOnSource - amount,
  );
  await upsertAllocation(
    supabase,
    user.id,
    input.custodyId,
    input.toWalletId,
    destRemaining + amount,
  );

  await insertMovement(supabase, {
    userId: user.id,
    custodyId: input.custodyId,
    walletId: input.fromWalletId,
    relatedWalletId: input.toWalletId,
    amount,
    kind: "transfer_out",
    transactionId: outTxId,
    movementDate: date,
    note: input.note,
  });
  await insertMovement(supabase, {
    userId: user.id,
    custodyId: input.custodyId,
    walletId: input.toWalletId,
    relatedWalletId: input.fromWalletId,
    amount,
    kind: "transfer_in",
    transactionId: inTxId,
    movementDate: date,
    note: input.note,
  });
}

export async function deleteCustody(supabase: SupabaseClient, custodyId: string) {
  await requireAuthenticatedUser(supabase);
  const allocations = await loadAllocations(supabase, custodyId);
  const remaining = getCustodyRemaining(custodyId, allocations);

  if (remaining > 0) {
    throw new Error("ارجع الأمانة أو صفّر المتبقي قبل الحذف.");
  }

  const { error } = await supabase.from("custodies").delete().eq("id", custodyId);

  if (error) {
    throw new Error(migrationHint(error) ?? error.message);
  }
}

