import { walletTypeOptions } from "@/lib/constants/wallet-options";
import type { Wallet } from "@/lib/types/database";
import { getWalletTypeLabel } from "@/lib/wallets/hierarchy";

type Translate = (key: string, params?: Record<string, string>) => string;

export function resolveWalletDisplayLabelKey(wallet: Wallet) {
  return (
    getWalletTypeLabel(wallet) ??
    walletTypeOptions.find((item) => item.value === wallet.wallet_type)?.labelKey ??
    null
  );
}

export function resolveWalletDisplayLabel(wallet: Wallet, t?: Translate) {
  const key = resolveWalletDisplayLabelKey(wallet);

  if (!key) {
    return wallet.wallet_type;
  }

  return t ? t(key) : key;
}
