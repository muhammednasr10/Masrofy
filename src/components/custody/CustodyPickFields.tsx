"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyRow } from "@/hooks/useWalletCustody";
import type { CustodyFormState, CustodyModalKind } from "@/lib/custody/form-state";

export default function CustodyPickFields({
  kind,
  form,
  openRows,
  onChange,
}: {
  kind: Exclude<CustodyModalKind, null | "receive" | "allocate">;
  form: CustodyFormState;
  openRows: CustodyRow[];
  onChange: (form: CustodyFormState) => void;
}) {
  const t = useTranslations();

  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">{t("custody.pickCustody")}</span>
      <select
        required
        value={form.custodyId}
        onChange={(event) => {
          const next = openRows.find((row) => row.id === event.target.value);
          onChange({
            ...form,
            custodyId: event.target.value,
            walletId:
              kind === "attach" || kind === "adjust"
                ? form.walletId
                : (next?.allocations[0]?.wallet_id ?? form.walletId),
            fromWalletId: next?.allocations[0]?.wallet_id ?? form.fromWalletId,
          });
        }}
        className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
      >
        <option value="">{t("custody.pickCustody")}</option>
        {openRows.map((row) => (
          <option key={row.id} value={row.id}>
            {row.person_name}
            {row.purpose ? ` — ${row.purpose}` : ""} ({row.remaining})
          </option>
        ))}
      </select>
    </label>
  );
}
