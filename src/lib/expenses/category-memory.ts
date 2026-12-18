import {
  canUseLocalStorage,
  readLocalStorageItem,
  removeLocalStorageItem,
  writeLocalStorageJson,
} from "@/lib/browser/local-storage";
import { normalizeCategoryLabel } from "@/lib/expenses/normalize-category-label";

const STORAGE_KEY = "masrofy_category_memory_v1";

type CategoryMemoryMap = Record<string, string>;

let memoryFallback: CategoryMemoryMap = {};

function isCategoryMemoryMap(value: unknown): value is CategoryMemoryMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.entries(value).every(
    ([key, mapped]) => typeof key === "string" && typeof mapped === "string" && Boolean(key) && Boolean(mapped),
  );
}

function readMemory(): CategoryMemoryMap {
  if (!canUseLocalStorage()) {
    return { ...memoryFallback };
  }

  const raw = readLocalStorageItem(STORAGE_KEY);
  if (raw == null) {
    return { ...memoryFallback };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (isCategoryMemoryMap(parsed)) {
      return parsed;
    }
  } catch {
    // Keep the in-memory fallback when storage content is invalid.
  }

  return { ...memoryFallback };
}

function writeMemory(memory: CategoryMemoryMap) {
  memoryFallback = { ...memory };
  writeLocalStorageJson(STORAGE_KEY, memory);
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
  removeLocalStorageItem(STORAGE_KEY);
}
