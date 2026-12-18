export function isWalletMessageKey(message: string) {
  return message.startsWith("wallets.");
}

export function translateMaybeWalletMessage(
  message: string,
  t: (key: string, params?: Record<string, string>) => string,
) {
  return isWalletMessageKey(message) ? t(message) : message;
}
