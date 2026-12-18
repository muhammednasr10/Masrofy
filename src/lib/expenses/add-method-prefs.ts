import type { AddTransactionMethod } from "@/components/expenses/AddTransactionMethodModal";

const STORAGE_KEY = "masrofy_add_method_pref_v1";

const METHODS: AddTransactionMethod[] = ["manual", "voice", "image"];

export function getPreferredAddMethod(): AddTransactionMethod | null {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(STORAGE_KEY);
  return METHODS.includes(value as AddTransactionMethod) ? (value as AddTransactionMethod) : null;
}

export function rememberAddMethod(method: AddTransactionMethod) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, method);
}

export function orderedAddMethods(preferred: AddTransactionMethod | null = getPreferredAddMethod()) {
  if (!preferred) {
    return [...METHODS];
  }

  return [preferred, ...METHODS.filter((method) => method !== preferred)];
}
