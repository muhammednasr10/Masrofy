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
import { translatorForLocale } from "@/lib/i18n/locale-translator";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type { Custody } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";

const noteT = translatorForLocale("ar");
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
    throw new Error("custody.errPersonRequired");
  }

  if (!(amount > 0)) {
    throw new Error("custody.errAmountPositive");
  }

  if (!input.walletId) {
    throw new Error("custody.errWalletRequired");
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
    throw new Error(migrationHint(custodyError ?? { message: "" }) ?? custodyError?.message ?? "custody.errCreateFailed");
  }

  const note =
    input.note?.trim() ||
    `${noteT("custody.noteIncoming", { name: personName })}${
      input.purpose.trim() ? ` — ${input.purpose.trim()}` : ""
    }`;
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
    throw new Error("custody.errPersonRequired");
  }

  if (!(amount > 0)) {
    throw new Error("custody.errAmountPositive");
  }

  if (!input.walletId) {
    throw new Error("custody.errWalletRequired");
  }

  if (
    input.personalAvailable != null &&
    amount > roundMoney(input.personalAvailable)
  ) {
    throw new Error("custody.errExceedsPersonal");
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
    throw new Error(migrationHint(custodyError ?? { message: "" }) ?? custodyError?.message ?? "custody.errCreateFailed");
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
    throw new Error("custody.errAmountPositive");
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
    throw new Error("custody.errNotFound");
  }

  const allocations = await loadAllocations(supabase, input.custodyId);
  const remainingOnWallet = getCustodyWalletRemaining(input.custodyId, input.walletId, allocations);

  if (amount > remainingOnWallet) {
    throw new Error("custody.errExceedsRemaining");
  }

  if (
    input.walletActualBalance != null &&
    amount > roundMoney(input.walletActualBalance)
  ) {
    throw new Error("custody.errExceedsBalance");
  }

  const note =
    input.note?.trim() ||
    noteT("custody.noteReturn", { name: custody.person_name as string });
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
    throw new Error("custody.errAmountPositive");
  }

  if (!input.fromWalletId || !input.toWalletId) {
    throw new Error("custody.errPickSourceDest");
  }

  if (input.fromWalletId === input.toWalletId) {
    throw new Error("custody.errDistinctWallets");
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
    throw new Error("custody.errNotFound");
  }

  const allocations = await loadAllocations(supabase, input.custodyId);
  const remainingOnSource = getCustodyWalletRemaining(
    input.custodyId,
    input.fromWalletId,
    allocations,
  );

  if (amount > remainingOnSource) {
    throw new Error("custody.errExceedsSourceRemaining");
  }

  const destRemaining = getCustodyWalletRemaining(
    input.custodyId,
    input.toWalletId,
    allocations,
  );
  const personName = custody.person_name as string;
  const note = input.note?.trim() || noteT("custody.noteTransfer", { name: personName });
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
    throw new Error("custody.errDeleteHasRemaining");
  }

  const { error } = await supabase.from("custodies").delete().eq("id", custodyId);

  if (error) {
    throw new Error(migrationHint(error) ?? error.message);
  }
}
