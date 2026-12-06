"use client";

import {
  createCustodyFundingDraftLine,
  personalShareFromFunding,
  sumCustodyFunding,
  type CustodyFundingDraftLine,
  type CustodyFundingOption,
} from "@/lib/custody/funding";
import { useFormat } from "@/hooks/useFormat";
import { useTranslations } from "@/components/i18n/LocaleProvider";

type ExpenseFundingEditorProps = {
  expenseAmount: number;
  currency: string;
  options: CustodyFundingOption[];
  funding: CustodyFundingDraftLine[];
  onChange: (next: CustodyFundingDraftLine[]) => void;
};

export default function ExpenseFundingEditor({
  expenseAmount,
  currency,
  options,
  funding,
  onChange,
}: ExpenseFundingEditorProps) {
  const t = useTranslations();
  const { formatCurrency } = useFormat();

  const readyAmounts = funding
    .map((line) => ({ amount: Number(line.amount) || 0 }))
    .filter((line) => line.amount > 0);
  const custodyTotal = sumCustodyFunding(readyAmounts);
  const personalShare = personalShareFromFunding(expenseAmount || 0, custodyTotal);

  function updateLine(id: string, patch: Partial<CustodyFundingDraftLine>) {
    onChange(funding.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function addLine() {
    const unused = options.find(
      (option) => !funding.some((line) => line.custodyId === option.custodyId),
    );
    onChange([...funding, createCustodyFundingDraftLine(unused?.custodyId ?? "")]);
  }

  function removeLine(id: string) {
    onChange(funding.filter((line) => line.id !== id));
  }

  if (options.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-amber-100 bg-amber-50/60 px-3 py-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-amber-800">{t("expenses.fundingHint")}</p>
        {funding.length === 0 ? (
          <button
            type="button"
            onClick={addLine}
            className="shrink-0 rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-50"
          >
            {t("expenses.fundingAdd")}
          </button>
        ) : null}
      </div>

      {funding.map((line) => {
        const option = options.find((row) => row.custodyId === line.custodyId);
        return (
          <div key={line.id} className="grid grid-cols-[1fr_7rem_auto] gap-2">
            <select
              value={line.custodyId}
              onChange={(event) => updateLine(line.id, { custodyId: event.target.value })}
              className="rounded-xl border border-amber-200 bg-white px-2 py-2 text-sm outline-none focus:border-emerald-500"
            >
              <option value="">{t("custody.pickCustody")}</option>
              {options.map((row) => (
                <option
                  key={row.custodyId}
                  value={row.custodyId}
                  disabled={
                    funding.some(
                      (other) =>
                        other.id !== line.id && other.custodyId === row.custodyId,
                    )
                  }
                >
                  {row.personName} ({formatCurrency(row.remainingOnWallet, currency)})
                </option>
              ))}
            </select>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder={t("expenses.fundingAmount")}
              value={line.amount}
              onChange={(event) => updateLine(line.id, { amount: event.target.value })}
              className="rounded-xl border border-amber-200 bg-white px-2 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={() => removeLine(line.id)}
              className="rounded-xl px-2 text-xs text-red-600 hover:bg-red-50"
            >
              {t("expenses.fundingRemove")}
            </button>
            {option ? (
              <p className="col-span-3 text-[11px] text-amber-800">
                {t("expenses.fundingRemaining", {
                  amount: formatCurrency(option.remainingOnWallet, currency),
                })}
              </p>
            ) : null}
          </div>
        );
      })}

      {funding.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={addLine}
            disabled={funding.length >= options.length}
            className="rounded-xl border border-amber-200 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-50 disabled:opacity-50"
          >
            {t("expenses.fundingAddAnother")}
          </button>
          <div className="text-xs text-amber-950">
            <span>
              {t("expenses.fundingPersonal")}: {formatCurrency(personalShare, currency)}
            </span>
            <span className="mx-2 text-amber-300">|</span>
            <span>
              {t("expenses.fundingCustody")}: {formatCurrency(custodyTotal, currency)}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
