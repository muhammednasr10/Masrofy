"use client";

import { useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { CustodyMovement, CustodyMovementKind } from "@/lib/types/database";

const KIND_KEYS: Record<CustodyMovementKind, string> = {
  receive: "custody.kindReceive",
  allocate: "custody.kindAllocate",
  return: "custody.kindReturn",
  transfer_out: "custody.kindTransferOut",
  transfer_in: "custody.kindTransferIn",
  adjust: "custody.kindAdjust",
  spend: "custody.kindSpend",
};

export default function CustodyMovementsList({
  movements,
  currency,
}: {
  movements: CustodyMovement[];
  currency: string;
}) {
  const t = useTranslations();
  const { formatCurrency, formatDate } = useFormat();
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="text-xs font-medium text-sky-800 hover:text-sky-950"
      >
        {open ? t("custody.movementsHide") : t("custody.movementsShow")}
      </button>
      {open ? (
        movements.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">{t("custody.movementsEmpty")}</p>
        ) : (
          <ul className="mt-2 space-y-1.5 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
            {movements.slice(0, 8).map((movement) => (
              <li key={movement.id} className="flex items-start justify-between gap-2 text-xs text-slate-700">
                <div>
                  <p className="font-medium">
                    {t(KIND_KEYS[movement.kind] ?? "custody.kindAdjust")} ·{" "}
                    {formatCurrency(Number(movement.amount), currency)}
                  </p>
                  {movement.note ? <p className="text-slate-500">{movement.note}</p> : null}
                </div>
                <p className="shrink-0 text-slate-500">{formatDate(movement.movement_date)}</p>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}
