"use client";

import CustodyDeficitBanner from "@/components/custody/CustodyDeficitBanner";
import CustodyMovementsList from "@/components/custody/CustodyMovementsList";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { CustodyRow } from "@/hooks/useWalletCustody";
import type { WalletCustodyDeficit } from "@/lib/custody/deficit";
import type { CustodyMovement } from "@/lib/types/database";

type CustodySectionProps = {
  rows: CustodyRow[];
  currency: string;
  deficits?: WalletCustodyDeficit[];
  movementsByCustody?: Map<string, CustodyMovement[]>;
  hardBlock?: boolean;
  onHardBlockChange?: (enabled: boolean) => void;
  cashHardBlock?: boolean;
  onCashHardBlockChange?: (enabled: boolean) => void;
  onReceive: () => void;
  onAllocate: () => void;
  onReturn: (row: CustodyRow) => void;
  onTransfer: (row: CustodyRow) => void;
  onAttachDeficit?: (walletId: string) => void;
  onAdjustDeficit?: (walletId: string) => void;
};

export default function CustodySection({
  rows,
  currency,
  deficits = [],
  movementsByCustody,
  hardBlock = false,
  onHardBlockChange,
  cashHardBlock = false,
  onCashHardBlockChange,
  onReceive,
  onAllocate,
  onReturn,
  onTransfer,
  onAttachDeficit,
  onAdjustDeficit,
}: CustodySectionProps) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const openRows = rows.filter((row) => row.status === "open" && row.remaining > 0);

  return (
    <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("custody.sectionTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("custody.sectionDesc")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReceive}
            className="rounded-2xl bg-sky-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sky-700"
          >
            {t("custody.receiveAction")}
          </button>
          <button
            type="button"
            onClick={onAllocate}
            className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-800 transition hover:bg-sky-100"
          >
            {t("custody.allocateAction")}
          </button>
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <p>{t("custody.receiveVsAllocate")}</p>
      </div>

      {onCashHardBlockChange || onHardBlockChange ? (
        <div className="mt-3 space-y-2">
          {onCashHardBlockChange ? (
            <label
              data-tour="wallets-cash-hard-block"
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm"
            >
              <input
                type="checkbox"
                checked={cashHardBlock}
                onChange={(event) => onCashHardBlockChange(event.target.checked)}
                className="mt-1"
              />
              <span>
                <span className="font-medium text-slate-900">{t("custody.cashHardBlockLabel")}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {t("custody.cashHardBlockHint")}
                </span>
              </span>
            </label>
          ) : null}
          {onHardBlockChange ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm">
              <input
                type="checkbox"
                checked={hardBlock}
                onChange={(event) => onHardBlockChange(event.target.checked)}
                className="mt-1"
              />
              <span>
                <span className="font-medium text-slate-900">{t("custody.hardBlockLabel")}</span>
                <span className="mt-1 block text-xs text-slate-500">{t("custody.hardBlockHint")}</span>
              </span>
            </label>
          ) : null}
        </div>
      ) : null}

      {onAttachDeficit && onAdjustDeficit ? (
        <CustodyDeficitBanner
          deficits={deficits}
          currency={currency}
          onAttach={onAttachDeficit}
          onAdjust={onAdjustDeficit}
        />
      ) : null}

      {rows.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">{t("custody.empty")}</p>
      ) : (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-100">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-slate-500">
                <th className="px-3 py-2 text-start font-medium">{t("custody.personName")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("custody.purpose")}</th>
                <th className="px-3 py-2 text-end font-medium">{t("custody.remaining")}</th>
                <th className="px-3 py-2 text-end font-medium">{t("custody.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-3 align-top">
                    <p className="font-medium text-slate-900">{row.person_name}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {row.status === "closed" ? t("custody.statusClosed") : t("custody.statusOpen")}
                    </p>
                    <div className="mt-2 space-y-1 text-xs text-slate-500">
                      {row.allocations.map((allocation) => (
                        <p key={allocation.id}>
                          {allocation.wallets?.icon ?? "💼"} {allocation.wallets?.name ?? "—"}:{" "}
                          {formatCurrency(Number(allocation.amount_remaining), currency)}
                        </p>
                      ))}
                    </div>
                    {movementsByCustody ? (
                      <CustodyMovementsList
                        movements={movementsByCustody.get(row.id) ?? []}
                        currency={currency}
                      />
                    ) : null}
                  </td>
                  <td className="px-3 py-3 align-top text-slate-600">{row.purpose || "—"}</td>
                  <td className="px-3 py-3 text-end align-top font-semibold text-slate-900">
                    {formatCurrency(row.remaining, currency)}
                  </td>
                  <td className="px-3 py-3 text-end align-top">
                    {row.status === "open" && row.remaining > 0 ? (
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onReturn(row)}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {t("custody.returnAction")}
                        </button>
                        <button
                          type="button"
                          onClick={() => onTransfer(row)}
                          className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
                        >
                          {t("custody.transferAction")}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {openRows.length === 0 && rows.length > 0 ? (
        <p className="mt-4 text-sm text-slate-500">{t("custody.noneOpen")}</p>
      ) : null}
    </section>
  );
}
