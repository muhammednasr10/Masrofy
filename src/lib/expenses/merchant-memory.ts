import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageJson,
} from "@/lib/browser/local-storage";
import { normalizeCategoryLabel } from "@/lib/expenses/normalize-category-label";

const STORAGE_KEY = "masrofy_merchant_memory_v1";

type MerchantMemoryMap = Record<string, { categoryId: string; label: string }>;

let memoryFallback: MerchantMemoryMap = {};

function isMerchantMemoryMap(value: unknown): value is MerchantMemoryMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      typeof (entry as { categoryId?: unknown }).categoryId === "string" &&
      typeof (entry as { label?: unknown }).label === "string",
  );
}

function readMemory(): MerchantMemoryMap {
  if (!canUseLocalStorage()) {
    return { ...memoryFallback };
  }

  const raw = readLocalStorageItem(STORAGE_KEY);
  if (raw == null) {
    return { ...memoryFallback };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (isMerchantMemoryMap(parsed)) {
      return parsed;
    }
  } catch {
    // keep fallback
  }

  return { ...memoryFallback };
}

function writeMemory(memory: MerchantMemoryMap) {
  memoryFallback = { ...memory };
  writeLocalStorageJson(STORAGE_KEY, memory);
}

export function rememberMerchantMapping(
  note: string | null | undefined,
  categoryId: string,
) {
  const label = note?.trim() ?? "";
  const key = normalizeCategoryLabel(label);
  if (!key || !categoryId) {
    return;
  }

  const memory = readMemory();
  memory[key] = { categoryId, label };
  writeMemory(memory);
}

export function recallMerchantCategoryId(note: string | null | undefined) {
  const key = normalizeCategoryLabel(note?.trim() ?? "");
  if (!key) {
    return null;
  }

  return readMemory()[key]?.categoryId ?? null;
}

export function suggestMerchants(query: string, limit = 6) {
  const needle = normalizeCategoryLabel(query);
  const entries = Object.values(readMemory());

  if (!needle) {
    return entries.slice(0, limit);
  }

  return entries
    .filter((entry) => normalizeCategoryLabel(entry.label).includes(needle))
    .slice(0, limit);
}
