import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getCustodyRemaining,
  getCustodyWalletRemaining,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Custody, CustodyMovementKind } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function migrationHint(error: { code?: string; message: string }) {
  if (error.code === "42P01" || error.message.includes("public.custodies")) {
    return "جدول الأمانات لسه مش موجود. نفّذ ملف 047_wallet_custody.sql في محرر SQL.";
  }

  if (
    error.message.includes("custody") &&
    (error.message.includes("invalid input value for enum") ||
      error.message.includes("transaction_type"))
  ) {
    return "نوع حركة الأمانة غير مفعّل. نفّذ ملف 047_wallet_custody.sql في محرر SQL.";
  }

  return null;
}

async function loadAllocations(
  supabase: SupabaseClient,
  custodyId?: string,
): Promise<CustodyAllocation[]> {
  let query = supabase
    .from("custody_wallet_balances")
    .select("custody_id, wallet_id, amount_remaining");

  if (custodyId) {
    query = query.eq("custody_id", custodyId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(migrationHint(error) ?? error.message);
  }

  return (data ?? []).map((row) => ({
    custody_id: row.custody_id as string,
    wallet_id: row.wallet_id as string,
    amount_remaining: Number(row.amount_remaining),
  }));
}

async function upsertAllocation(
  supabase: SupabaseClient,
  userId: string,
  custodyId: string,
  walletId: string,
  amountRemaining: number,
) {
  const amount = roundMoney(amountRemaining);

  if (!(amount > 0)) {
    const { error } = await supabase
      .from("custody_wallet_balances")
      .delete()
      .eq("custody_id", custodyId)
      .eq("wallet_id", walletId);

    if (error) {
      throw new Error(migrationHint(error) ?? error.message);
    }

    return;
  }

  const { data: existing, error: existingError } = await supabase
    .from("custody_wallet_balances")
    .select("id")
    .eq("custody_id", custodyId)
    .eq("wallet_id", walletId)
    .maybeSingle();

  if (existingError) {
    throw new Error(migrationHint(existingError) ?? existingError.message);
  }

  if (existing?.id) {
    const { error } = await supabase
      .from("custody_wallet_balances")
      .update({ amount_remaining: amount, updated_at: new Date().toISOString() })
      .eq("id", existing.id);

    if (error) {
      throw new Error(migrationHint(error) ?? error.message);
    }

    return;
  }

  const { error } = await supabase.from("custody_wallet_balances").insert({
    user_id: userId,
    custody_id: custodyId,
    wallet_id: walletId,
    amount_remaining: amount,
  });

  if (error) {
    throw new Error(migrationHint(error) ?? error.message);
  }
}

async function insertMovement(
  supabase: SupabaseClient,
  input: {
    userId: string;
    custodyId: string;
    walletId: string;
    relatedWalletId?: string | null;
    amount: number;
    kind: CustodyMovementKind;
    transactionId?: string | null;
    movementDate: string;
    note?: string | null;
  },
) {
  const { error } = await supabase.from("custody_movements").insert({
    user_id: input.userId,
    custody_id: input.custodyId,
    wallet_id: input.walletId,
    related_wallet_id: input.relatedWalletId ?? null,
    amount: input.amount,
    kind: input.kind,
    transaction_id: input.transactionId ?? null,
    movement_date: input.movementDate,
    note: input.note?.trim() || null,
  });

  if (error) {
    throw new Error(migrationHint(error) ?? error.message);
  }
}

async function insertCustodyTransaction(
  supabase: SupabaseClient,
  input: {
    userId: string;
    walletId: string;
    amount: number;
    role: "in" | "out";
    note: string;
    transactionDate: string;
  },
) {
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: input.userId,
      wallet_id: input.walletId,
      category_id: null,
      amount: input.amount,
      type: "custody",
      transfer_role: input.role,
      note: input.note,
      transaction_date: input.transactionDate,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(migrationHint(error ?? { message: "" }) ?? error?.message ?? "تعذر تسجيل حركة الأمانة.");
  }

  return data.id as string;
}

async function syncCustodyStatus(
  supabase: SupabaseClient,
  custodyId: string,
) {
  const allocations = await loadAllocations(supabase, custodyId);
  const remaining = getCustodyRemaining(custodyId, allocations);
  const status = remaining > 0 ? "open" : "closed";
  const { error } = await supabase.from("custodies").update({ status }).eq("id", custodyId);

  if (error) {
    throw new Error(migrationHint(error) ?? error.message);
  }

  return status;
}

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

export type AdjustCustodyClaimInput = {
  custodyId: string;
  walletId: string;
  amount: number;
  movementDate: string;
  note?: string | null;
  /** When true, amount reduces the claim (acknowledge overspend). Default true. */
  reduce?: boolean;
};

/**
 * Adjust custody claim without moving cash — used to acknowledge money already spent
 * from custody (deficit repair) or to correct a claim.
 */
export async function adjustCustodyClaim(
  supabase: SupabaseClient,
  input: AdjustCustodyClaimInput,
) {
  const user = await requireAuthenticatedUser(supabase);
  const amount = roundMoney(input.amount);
  if (!(amount > 0)) {
    throw new Error("مبلغ التعديل لازم يكون أكبر من صفر.");
  }

  const remaining = getCustodyWalletRemaining(
    input.custodyId,
    input.walletId,
    await loadAllocations(supabase, input.custodyId),
  );

  const next = input.reduce === false ? remaining + amount : remaining - amount;
  if (next < -0.001) {
    throw new Error("مبلغ التعديل أكبر من متبقي الأمانة على المحفظة دي.");
  }

  await upsertAllocation(
    supabase,
    user.id,
    input.custodyId,
    input.walletId,
    Math.max(0, next),
  );

  await insertMovement(supabase, {
    userId: user.id,
    custodyId: input.custodyId,
    walletId: input.walletId,
    amount,
    kind: "adjust",
    movementDate: input.movementDate || todayKey(),
    note:
      input.note?.trim() ||
      (input.reduce === false ? "تعديل زيادة مطالبة أمانة" : "تعديل تخفيض مطالبة أمانة (عجز)"),
  });

  await syncCustodyStatus(supabase, input.custodyId);
}

export type SpendCustodyTowardExpenseInput = {
  expenseTransactionId: string;
  walletId: string;
  movementDate: string;
  note?: string | null;
  lines: Array<{ custodyId: string; amount: number }>;
};

/**
 * Reduce custody claims after a normal expense removed the cash from the wallet.
 * Does NOT insert another cash transaction — the expense already did that.
 */
export async function spendCustodyTowardExpense(
  supabase: SupabaseClient,
  input: SpendCustodyTowardExpenseInput,
) {
  const user = await requireAuthenticatedUser(supabase);
  const date = input.movementDate || todayKey();

  if (!input.lines.length) {
    return;
  }

  for (const line of input.lines) {
    const amount = roundMoney(line.amount);
    if (!(amount > 0)) {
      throw new Error("مبلغ التمويل من الأمانة لازم يكون أكبر من صفر.");
    }

    const remaining = getCustodyWalletRemaining(
      line.custodyId,
      input.walletId,
      await loadAllocations(supabase, line.custodyId),
    );

    if (amount > remaining + 0.001) {
      throw new Error("مبلغ التمويل أكبر من متبقي الأمانة على المحفظة دي.");
    }

    await upsertAllocation(
      supabase,
      user.id,
      line.custodyId,
      input.walletId,
      remaining - amount,
    );

    await insertMovement(supabase, {
      userId: user.id,
      custodyId: line.custodyId,
      walletId: input.walletId,
      amount,
      kind: "spend",
      transactionId: input.expenseTransactionId,
      movementDate: date,
      note: input.note?.trim() || "تمويل مصروف من أمانة",
    });

    await syncCustodyStatus(supabase, line.custodyId);
  }
}
