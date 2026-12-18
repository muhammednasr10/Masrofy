import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

export type AddTransactionMethod = "manual" | "voice" | "image";

const STORAGE_KEY = "masrofy_add_method_pref_v1";

const METHODS: AddTransactionMethod[] = ["manual", "voice", "image"];

function isAddTransactionMethod(value: string | null): value is AddTransactionMethod {
  return METHODS.includes(value as AddTransactionMethod);
}

export function getPreferredAddMethod(): AddTransactionMethod | null {
  if (!canUseLocalStorage()) {
    return null;
  }

  const value = readLocalStorageItem(STORAGE_KEY);
  return isAddTransactionMethod(value) ? value : null;
}

export function rememberAddMethod(method: AddTransactionMethod) {
  if (!canUseLocalStorage()) {
    return;
  }

  writeLocalStorageItem(STORAGE_KEY, method);
}

export function orderedAddMethods(preferred: AddTransactionMethod | null = getPreferredAddMethod()) {
  if (!preferred) {
    return [...METHODS];
  }

  return [preferred, ...METHODS.filter((method) => method !== preferred)];
}
