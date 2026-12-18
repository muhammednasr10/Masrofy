import type { SupabaseClient } from "@supabase/supabase-js";
import {
  adjustCustodyClaim,
  allocateCustody,
  receiveCustody,
  returnCustody,
  spendCustodyTowardExpense,
  transferCustody,
} from "@/lib/custody/commands";
import { getWalletCustodyTotal, type CustodyAllocation } from "@/lib/custody/balance";
import type { CustodyFormState, CustodyModalKind } from "@/lib/custody/form-state";
import type { Transaction, Wallet } from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";

export type SubmitCustodyModalInput = {
  kind: Exclude<CustodyModalKind, null>;
  form: CustodyFormState;
  wallets: Wallet[];
  transactions: Transaction[];
  allocations: CustodyAllocation[];
  recentExpenses: Array<
    Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">
  >;
};

/** Maps a custody modal kind + form to the matching command. Returns a success message. */
export async function submitCustodyModal(
  supabase: SupabaseClient,
  input: SubmitCustodyModalInput,
): Promise<string> {
  const amount = Number(input.form.amount);
  const { kind, form } = input;

  if (kind === "receive") {
    await receiveCustody(supabase, {
      personName: form.personName,
      purpose: form.purpose,
      walletId: form.walletId,
      amount,
      movementDate: form.movementDate,
      note: form.note,
    });
    return "تم استلام الأمانة وزيادة رصيد المحفظة.";
  }

  if (kind === "allocate") {
    const wallet = input.wallets.find((item) => item.id === form.walletId);
    const actual = wallet ? calculateWalletBalance(wallet, input.transactions) : 0;
    const custodyOnWallet = getWalletCustodyTotal(form.walletId, input.allocations);
    await allocateCustody(supabase, {
      personName: form.personName,
      purpose: form.purpose,
      walletId: form.walletId,
      amount,
      movementDate: form.movementDate,
      note: form.note,
      personalAvailable: actual - custodyOnWallet,
    });
    return "تم حجز الأمانة من الرصيد الحالي بدون زيادة الرصيد.";
  }

  if (kind === "return") {
    const wallet = input.wallets.find((item) => item.id === form.walletId);
    const actual = wallet ? calculateWalletBalance(wallet, input.transactions) : 0;
    await returnCustody(supabase, {
      custodyId: form.custodyId,
      walletId: form.walletId,
      amount,
      movementDate: form.movementDate,
      note: form.note,
      walletActualBalance: actual,
    });
    return "تم رد الأمانة وإنقاص الرصيد والمتبقي.";
  }

  if (kind === "transfer") {
    await transferCustody(supabase, {
      custodyId: form.custodyId,
      fromWalletId: form.fromWalletId,
      toWalletId: form.toWalletId,
      amount,
      movementDate: form.movementDate,
      note: form.note,
    });
    return "تم نقل الأمانة بين المحافظ.";
  }

  if (kind === "attach") {
    if (!form.expenseTransactionId || !form.custodyId) {
      throw new Error("اختَر المصروف والأمانة.");
    }
    const expense = input.recentExpenses.find((row) => row.id === form.expenseTransactionId);
    await spendCustodyTowardExpense(supabase, {
      expenseTransactionId: form.expenseTransactionId,
      walletId: form.walletId,
      movementDate: expense?.transaction_date || form.movementDate,
      note: form.note || "ربط مصروف سابق بأمانة",
      lines: [{ custodyId: form.custodyId, amount }],
    });
    return "تم ربط المصروف بالأمانة وتخفيض المطالبة.";
  }

  await adjustCustodyClaim(supabase, {
    custodyId: form.custodyId,
    walletId: form.walletId,
    amount,
    movementDate: form.movementDate,
    note: form.note || "تخفيض مطالبة بسبب عجز أمانة",
    reduce: true,
  });
  return "تم تخفيض مطالبة الأمانة.";
}
