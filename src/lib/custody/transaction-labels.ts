import type { SupabaseClient } from "@supabase/supabase-js";

export type CustodyLabelByTransactionId = Record<string, string>;

/**
 * Map expense/custody transaction ids → short label for the wallet cell
 * (e.g. "أمانة · أحمد") when a custody movement is linked.
 */
export async function loadCustodyLabelsByTransactionId(
  supabase: SupabaseClient,
): Promise<CustodyLabelByTransactionId> {
  const { data, error } = await supabase
    .from("custody_movements")
    .select("transaction_id, kind, custodies(person_name)")
    .not("transaction_id", "is", null);

  if (error) {
    if (
      error.code === "42P01" ||
      error.message.includes("public.custody_movements") ||
      error.message.includes("public.custodies")
    ) {
      return {};
    }
    return {};
  }

  const labels: CustodyLabelByTransactionId = {};

  for (const row of data ?? []) {
    const transactionId = row.transaction_id as string | null;
    if (!transactionId) {
      continue;
    }

    const person =
      row.custodies &&
      typeof row.custodies === "object" &&
      "person_name" in row.custodies
        ? String((row.custodies as { person_name?: string | null }).person_name ?? "").trim()
        : "";

    const kind = String(row.kind ?? "");
    const prefix =
      kind === "return" || kind === "spend"
        ? "أمانة"
        : kind === "receive" || kind === "allocate"
          ? "أمانة"
          : "أمانة";

    const nextLabel = person ? `${prefix} · ${person}` : prefix;
    const existing = labels[transactionId];

    if (!existing) {
      labels[transactionId] = nextLabel;
      continue;
    }

    // Multiple movements on one tx — keep unique people.
    if (!existing.includes(person) && person) {
      labels[transactionId] = `${existing} · ${person}`;
    }
  }

  return labels;
}

export function resolveCustodyLabelForGroup(
  groupIds: string[],
  labels: CustodyLabelByTransactionId,
) {
  for (const id of groupIds) {
    if (labels[id]) {
      return labels[id];
    }
  }
  return null;
}
