import type { FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";
import { sortWallets, type WalletFormState } from "@/lib/wallets";
import {
  applySiblingOrderToWallets,
  deleteWalletRecord,
  insertWalletRecord,
  markDefaultWallet,
  moveWalletAmongSiblings,
  persistWalletSiblingOrder,
  setDefaultWalletRecord,
  updateWalletRecordWithBalance,
} from "@/lib/wallets/mutations";

export async function requireWalletUser(supabase: SupabaseClient) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, error: "wallets.errLoginRequired" as const };
  }

  return { user, error: null };
}

export async function addWalletAction(
  supabase: SupabaseClient,
  form: WalletFormState,
  wallets: Wallet[],
) {
  const auth = await requireWalletUser(supabase);
  if (auth.error || !auth.user) {
    return { wallet: null, error: auth.error ?? "wallets.errLoginRequired" };
  }

  const { wallet, error } = await insertWalletRecord(supabase, auth.user.id, form, wallets);
  return { wallet, error: error?.message ?? (wallet ? null : "wallets.errLoginRequired") };
}

export async function editWalletAction(
  supabase: SupabaseClient,
  input: {
    editingWalletId: string;
    editForm: WalletFormState;
    wallets: Wallet[];
    transactions: Transaction[];
    investments: Investment[];
  },
) {
  const { error } = await updateWalletRecordWithBalance(supabase, input);
  return { error: error?.message ?? null };
}

export async function setDefaultWalletAction(
  supabase: SupabaseClient,
  walletId: string,
  defaultWalletId: string,
) {
  if (!walletId || walletId === defaultWalletId) {
    return { skipped: true as const, wallets: null, error: null };
  }

  const auth = await requireWalletUser(supabase);
  if (auth.error || !auth.user) {
    return { skipped: false as const, wallets: null, error: auth.error };
  }

  const { error } = await setDefaultWalletRecord(supabase, auth.user.id, walletId);
  if (error) {
    return { skipped: false as const, wallets: null, error: error.message };
  }

  return { skipped: false as const, walletId, error: null };
}

export async function deleteWalletAction(
  supabase: SupabaseClient,
  input: { id: string; wallets: Wallet[]; transactions: Transaction[] },
) {
  return deleteWalletRecord(supabase, input);
}

export async function persistSiblingOrderAction(supabase: SupabaseClient, siblings: Wallet[]) {
  return persistWalletSiblingOrder(supabase, siblings);
}

export {
  applySiblingOrderToWallets,
  markDefaultWallet,
  moveWalletAmongSiblings,
  sortWallets,
};

export type WalletAddSubmitResult =
  | { ok: true; wallet: Wallet; messageKey: "wallets.msgAdded" | "wallets.msgAddedSub" }
  | { ok: false; error: string | null };

export async function submitAddWallet(
  event: FormEvent<HTMLFormElement>,
  supabase: SupabaseClient,
  form: WalletFormState,
  wallets: Wallet[],
): Promise<WalletAddSubmitResult> {
  event.preventDefault();
  const { wallet, error } = await addWalletAction(supabase, form, wallets);
  if (error || !wallet) {
    return { ok: false, error };
  }

  return {
    ok: true,
    wallet,
    messageKey: form.parentWalletId ? "wallets.msgAddedSub" : "wallets.msgAdded",
  };
}
