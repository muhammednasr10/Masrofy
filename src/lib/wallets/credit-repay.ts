import { calculateWalletBalance, isCreditWallet } from "@/lib/wallets/balance";
import {
  emptyWalletTransferForm,
  getTransferableWallets,
  type WalletTransferFormState,
} from "@/lib/wallets/transfer";
import type { Transaction, Wallet } from "@/lib/types/database";

export const CREDIT_REPAY_NOTE = "سداد كريديت";

export function getCreditWallets(wallets: Wallet[]) {
  return getTransferableWallets(wallets).filter((wallet) => isCreditWallet(wallet));
}

export function getCreditFundingWallets(wallets: Wallet[]) {
  return getTransferableWallets(wallets).filter((wallet) => !isCreditWallet(wallet));
}

export function canRepayCredit(wallets: Wallet[]) {
  return getCreditWallets(wallets).length > 0 && getCreditFundingWallets(wallets).length > 0;
}

export function getCreditOwedForWallet(
  wallet: Wallet | undefined,
  transactions: Array<
    Pick<Transaction, "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date">
  >,
) {
  if (!wallet || !isCreditWallet(wallet)) {
    return 0;
  }

  return calculateWalletBalance(wallet, transactions as Transaction[]);
}

export function prefillCreditRepayForm(
  wallets: Wallet[],
  defaultFromWalletId = "",
  preferredCreditWalletId = "",
): WalletTransferFormState {
  const funding = getCreditFundingWallets(wallets);
  const credit = getCreditWallets(wallets);

  const fromWalletId = funding.some((wallet) => wallet.id === defaultFromWalletId)
    ? defaultFromWalletId
    : (funding[0]?.id ?? "");

  const toWalletId = credit.some((wallet) => wallet.id === preferredCreditWalletId)
    ? preferredCreditWalletId
    : (credit[0]?.id ?? "");

  return {
    ...emptyWalletTransferForm(fromWalletId, toWalletId),
    note: CREDIT_REPAY_NOTE,
  };
}

export function validateCreditRepayForm(
  form: WalletTransferFormState,
  wallets: Wallet[],
  transactions: Array<
    Pick<Transaction, "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date">
  > = [],
) {
  if (!form.fromWalletId || !form.toWalletId) {
    return "wallets.errCreditRepayPickWallets";
  }

  if (form.fromWalletId === form.toWalletId) {
    return "wallets.errCreditRepayDistinct";
  }

  const fromWallet = wallets.find((wallet) => wallet.id === form.fromWalletId);
  const toWallet = wallets.find((wallet) => wallet.id === form.toWalletId);

  if (!fromWallet || isCreditWallet(fromWallet)) {
    return "wallets.errCreditRepayFromCash";
  }

  if (!toWallet || !isCreditWallet(toWallet)) {
    return "wallets.errCreditRepayToCredit";
  }

  const amount = Number(form.amount);

  if (Number.isNaN(amount) || amount <= 0) {
    return "wallets.errCreditRepayAmount";
  }

  if (!form.transactionDate) {
    return "wallets.errCreditRepayDate";
  }

  const owed = getCreditOwedForWallet(toWallet, transactions);
  if (amount - owed > 0.001) {
    return `wallets.errCreditRepayExceedsOwed|${owed}`;
  }

  return null;
}
