import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageJson,
} from "@/lib/browser/local-storage";

const STORAGE_KEY = "masrofy_csv_import_presets_v1";

export type CsvColumnPreset = {
  id: string;
  name: string;
  headersFingerprint: string;
  format: "masrofy" | "bank";
  savedAt: string;
};

function fingerprintHeaders(headers: string[]) {
  return headers
    .map((header) => header.trim().toLowerCase().replace(/\s+/g, " "))
    .filter(Boolean)
    .join("|");
}

function readPresets(): CsvColumnPreset[] {
  if (!canUseLocalStorage()) {
    return [];
  }

  const raw = readLocalStorageItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (row): row is CsvColumnPreset =>
        Boolean(row) &&
        typeof row === "object" &&
        typeof (row as CsvColumnPreset).id === "string" &&
        typeof (row as CsvColumnPreset).headersFingerprint === "string",
    );
  } catch {
    return [];
  }
}

function writePresets(presets: CsvColumnPreset[]) {
  writeLocalStorageJson(STORAGE_KEY, presets.slice(0, 12));
}

export function rememberCsvImportPreset(input: {
  headers: string[];
  format: "masrofy" | "bank";
  name?: string;
}) {
  const headersFingerprint = fingerprintHeaders(input.headers);
  if (!headersFingerprint) {
    return null;
  }

  const presets = readPresets().filter((row) => row.headersFingerprint !== headersFingerprint);
  const preset: CsvColumnPreset = {
    id: crypto.randomUUID(),
    name: input.name?.trim() || (input.format === "masrofy" ? "مصروفي" : "كشف بنك"),
    headersFingerprint,
    format: input.format,
    savedAt: new Date().toISOString(),
  };
  writePresets([preset, ...presets]);
  return preset;
}

export function findCsvImportPreset(headers: string[]) {
  const headersFingerprint = fingerprintHeaders(headers);
  return readPresets().find((row) => row.headersFingerprint === headersFingerprint) ?? null;
}

export function listCsvImportPresets() {
  return readPresets();
}

export { fingerprintHeaders };
