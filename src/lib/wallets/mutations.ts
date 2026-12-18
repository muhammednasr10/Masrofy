import type { SupabaseClient } from "@supabase/supabase-js";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";
import { calculateWalletBalance } from "@/lib/wallets/balance";
import { buildWalletPayload, type WalletFormState } from "@/lib/wallets/form";
import { walletHasChildren } from "@/lib/wallets/hierarchy";
import { getWalletParentId, sortWallets } from "@/lib/wallets/normalize";
import { setWalletCurrentBalance } from "@/lib/wallets/set-current-balance";

export async function persistWalletSiblingOrder(
  supabase: SupabaseClient,
  siblings: Wallet[],
) {
  const updates = siblings.map((wallet, index) =>
    supabase
      .from("wallets")
      .update({ sort_order: index + 1 })
      .eq("id", wallet.id),
  );

  const results = await Promise.all(updates);
  const failed = results.find((result) => result.error);

  if (failed?.error) {
    return { error: failed.error, wallets: null as Wallet[] | null };
  }

  return {
    error: null,
    wallets: siblings.map((wallet, index) => ({
      ...wallet,
      sort_order: index + 1,
    })),
  };
}

export function applySiblingOrderToWallets(current: Wallet[], siblings: Wallet[]) {
  return sortWallets(
    current.map((wallet) => {
      const siblingIndex = siblings.findIndex((item) => item.id === wallet.id);

      if (siblingIndex === -1) {
        return wallet;
      }

      return { ...wallet, sort_order: siblingIndex + 1 };
    }),
  );
}

export function moveWalletAmongSiblings(
  wallets: Wallet[],
  walletId: string,
  direction: "up" | "down",
) {
  const wallet = wallets.find((item) => item.id === walletId);

  if (!wallet) {
    return null;
  }

  const siblings = sortWallets(
    wallets.filter((item) => getWalletParentId(item) === getWalletParentId(wallet)),
  );
  const index = siblings.findIndex((item) => item.id === walletId);

  if (index === -1) {
    return null;
  }

  const targetIndex = direction === "up" ? index - 1 : index + 1;

  if (targetIndex < 0 || targetIndex >= siblings.length) {
    return null;
  }

  const nextSiblings = [...siblings];
  [nextSiblings[index], nextSiblings[targetIndex]] = [
    nextSiblings[targetIndex],
    nextSiblings[index],
  ];

  return nextSiblings;
}

export async function insertWalletRecord(
  supabase: SupabaseClient,
  userId: string,
  form: WalletFormState,
  wallets: Wallet[],
) {
  if (form.parentWalletId && !form.cardKind) {
    return { error: { message: "wallets.errSubCardKind" }, wallet: null as Wallet | null };
  }

  const siblings = wallets.filter(
    (wallet) => getWalletParentId(wallet) === form.parentWalletId,
  );
  const nextSortOrder =
    siblings.length > 0
      ? Math.max(...siblings.map((wallet) => wallet.sort_order)) + 1
      : wallets.length > 0
        ? Math.max(...wallets.map((wallet) => wallet.sort_order)) + 1
        : 1;

  const { data, error } = await supabase
    .from("wallets")
    .insert({
      user_id: userId,
      ...buildWalletPayload(form),
      is_default: wallets.length === 0,
      sort_order: nextSortOrder,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { error, wallet: null as Wallet | null };
  }

  return { error: null, wallet: data as Wallet };
}

export async function updateWalletRecordWithBalance(
  supabase: SupabaseClient,
  {
    editingWalletId,
    editForm,
    wallets,
    transactions,
    investments,
  }: {
    editingWalletId: string;
    editForm: WalletFormState;
    wallets: Wallet[];
    transactions: Transaction[];
    investments: Investment[];
  },
) {
  if (editForm.parentWalletId && !editForm.cardKind) {
    return { error: { message: "wallets.errSubCardKind" } };
  }

  const editingWallet = wallets.find((wallet) => wallet.id === editingWalletId);
  const payload = buildWalletPayload(editForm);
  const nextBalance = roundMoney(Number(editForm.currentBalance) || 0);
  const recordedBalance = editingWallet
    ? calculateWalletBalance(editingWallet, transactions, investments)
    : nextBalance;
  const balanceChanged =
    editForm.walletType !== "investment" && Math.abs(nextBalance - recordedBalance) >= 0.005;

  // Metadata only — never put the typed balance into opening_balance here.
  const { opening_balance: _ignoredOpening, ...metaPayload } = payload;
  const updateData = editForm.walletType === "investment" ? payload : metaPayload;

  const { error: updateError } = await supabase
    .from("wallets")
    .update(updateData)
    .eq("id", editingWalletId)
    .select("*")
    .single();

  if (updateError) {
    return { error: updateError };
  }

  if (balanceChanged) {
    try {
      await setWalletCurrentBalance(
        supabase,
        {
          id: editingWalletId,
          card_kind: editForm.cardKind,
          opening_balance: editingWallet?.opening_balance ?? 0,
        },
        nextBalance,
      );
    } catch (caught) {
      return {
        error: {
          message:
            caught instanceof Error ? caught.message : "wallets.errBalanceUpdateFailed",
        },
      };
    }
  }

  return { error: null };
}

export async function setDefaultWalletRecord(
  supabase: SupabaseClient,
  userId: string,
  walletId: string,
) {
  await supabase.from("wallets").update({ is_default: false }).eq("user_id", userId);

  const { error: walletError } = await supabase
    .from("wallets")
    .update({ is_default: true })
    .eq("id", walletId);

  if (walletError) {
    return { error: walletError };
  }

  await supabase.from("profiles").update({ default_wallet_id: walletId }).eq("id", userId);

  return { error: null };
}

export function markDefaultWallet(current: Wallet[], walletId: string) {
  return current.map((wallet) => ({
    ...wallet,
    is_default: wallet.id === walletId,
  }));
}

export async function deleteWalletRecord(
  supabase: SupabaseClient,
  {
    id,
    wallets,
    transactions,
  }: {
    id: string;
    wallets: Wallet[];
    transactions: Transaction[];
  },
) {
  if (walletHasChildren(id, wallets)) {
    return {
      error: { message: "wallets.errDeleteHasChildren" },
      remainingSiblings: null as Wallet[] | null,
    };
  }

  if (transactions.some((transaction) => transaction.wallet_id === id)) {
    return {
      error: { message: "wallets.errDeleteHasTx" },
      remainingSiblings: null as Wallet[] | null,
    };
  }

  const { error } = await supabase.from("wallets").delete().eq("id", id);

  if (error) {
    return { error, remainingSiblings: null as Wallet[] | null };
  }

  const deletedWallet = wallets.find((wallet) => wallet.id === id);
  const remainingSiblings = sortWallets(
    wallets.filter(
      (wallet) =>
        wallet.id !== id &&
        getWalletParentId(wallet) ===
          getWalletParentId(deletedWallet ?? { parent_wallet_id: null }),
    ),
  );

  return { error: null, remainingSiblings };
}
