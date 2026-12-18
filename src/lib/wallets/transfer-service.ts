import type { SupabaseClient } from "@supabase/supabase-js";
import type { InternalWalletTransfer } from "@/lib/types/database";
import { readSupabaseError } from "@/lib/supabase/errors";
import type { WalletTransferFormState } from "@/lib/wallets/transfer";

export function validateWalletTransferForm(form: WalletTransferFormState) {
  if (!form.fromWalletId || !form.toWalletId) {
    return "wallets.errTransferPickWallets";
  }

  if (form.fromWalletId === form.toWalletId) {
    return "wallets.errTransferDistinctWallets";
  }

  const amount = Number(form.amount);

  if (Number.isNaN(amount) || amount <= 0) {
    return "wallets.errTransferAmount";
  }

  if (!form.transactionDate) {
    return "wallets.errTransferDate";
  }

  return null;
}

export function getWalletTransferErrorMessage(error: unknown) {
  const { message, code, details, hint } = readSupabaseError(error);
  const text = `${code} ${message} ${details} ${hint}`.toLowerCase();

  if (
    code === "PGRST202" ||
    code === "42883" ||
    (text.includes("transfer_between_own_wallets") &&
      (text.includes("schema cache") ||
        text.includes("does not exist") ||
        text.includes("could not find")))
  ) {
    return "wallets.errTransferRpcMissing";
  }

  if (code === "42501" || text.includes("permission denied")) {
    return "wallets.errTransferPermission";
  }

  if (text.includes("not authenticated")) {
    return "wallets.errTransferSession";
  }

  if (text.includes("source wallet not found") || text.includes("destination wallet not found")) {
    return "wallets.errTransferWalletMissing";
  }

  if (text.includes("cannot transfer to the same wallet")) {
    return "wallets.errTransferDistinctWallets";
  }

  if (text.includes("investment")) {
    return "wallets.errTransferInvestment";
  }

  if (text.includes("amount must")) {
    return "wallets.errTransferAmount";
  }

  if (text.includes("transfer_cash_overdraft")) {
    return "wallets.errTransferCashOverdraft";
  }

  if (text.includes("transfer_personal_available")) {
    return "wallets.errTransferPersonalAvailable";
  }

  if (text.includes("transfer_credit_limit")) {
    return "wallets.errTransferCreditLimit";
  }

  if (text.includes("transfer_credit_repay_exceeds")) {
    return "wallets.errTransferCreditRepayExceeds";
  }

  if (
    code === "22P02" ||
    text.includes("invalid input syntax for type uuid") ||
    text.includes("invalid input syntax for type date")
  ) {
    return "wallets.errTransferIncomplete";
  }

  return message || "wallets.errTransferFailed";
}

export async function executeWalletTransfer(
  supabase: SupabaseClient,
  form: WalletTransferFormState,
) {
  const validationError = validateWalletTransferForm(form);

  if (validationError) {
    throw new Error(validationError);
  }

  const { data: transferId, error: transferError } = await supabase.rpc(
    "transfer_between_own_wallets",
    {
      p_from_wallet_id: form.fromWalletId,
      p_to_wallet_id: form.toWalletId,
      p_amount: Number(form.amount),
      p_note: form.note.trim() || null,
      p_transaction_date: form.transactionDate,
    },
  );

  if (transferError || !transferId) {
    throw new Error(getWalletTransferErrorMessage(transferError ?? "wallets.errTransferFailed"));
  }

  const { data: transferRow } = await supabase
    .from("internal_wallet_transfers")
    .select("*")
    .eq("id", transferId)
    .maybeSingle();

  return {
    transfer: (transferRow ?? null) as InternalWalletTransfer | null,
  };
}
