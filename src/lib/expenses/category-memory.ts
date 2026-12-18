import { normalizeCategoryLabel } from "@/lib/expenses/normalize-category-label";

const STORAGE_KEY = "masrofy_category_memory_v1";

type CategoryMemoryMap = Record<string, string>;

let memoryFallback: CategoryMemoryMap = {};

function canUseLocalStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readMemory(): CategoryMemoryMap {
  if (!canUseLocalStorage()) {
    return { ...memoryFallback };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const memory: CategoryMemoryMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof key === "string" && typeof value === "string" && key && value) {
        memory[key] = value;
      }
    }
    return memory;
  } catch {
    return { ...memoryFallback };
  }
}

function writeMemory(memory: CategoryMemoryMap) {
  memoryFallback = { ...memory };

  if (!canUseLocalStorage()) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Keep the in-memory fallback when storage is blocked.
  }
}

/** Remember that an extracted label should map to a catalog category id. */
export function rememberCategoryMapping(label: string | null | undefined, categoryId: string) {
  const key = normalizeCategoryLabel(label ?? "");
  if (!key || !categoryId) {
    return;
  }

  const memory = readMemory();
  memory[key] = categoryId;
  writeMemory(memory);
}

export function recallCategoryMapping(label: string | null | undefined) {
  const key = normalizeCategoryLabel(label ?? "");
  if (!key) {
    return null;
  }

  return readMemory()[key] ?? null;
}

export function clearCategoryMemory() {
  memoryFallback = {};

  if (!canUseLocalStorage()) {
    return;
  }

  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures in tests / private mode.
  }
}
