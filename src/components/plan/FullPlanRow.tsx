"use client";

import WalletSelect from "@/components/wallets/WalletSelect";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { categoryHasChildren } from "@/lib/categories/hierarchy";
import {
  defaultHorizonEndDate,
  HORIZON_CADENCES,
  isDateKey,
  isOpenEndedDate,
  occurrenceCount,
  type HorizonCadence,
  type HorizonCertainty,
  type HorizonLineDraft,
} from "@/lib/plan/horizon";
import { isHorizonRollupParent } from "@/lib/plan/horizon-rollup";
import { lineDatesReady } from "@/lib/plan/full-plan-rows";
import type { MonthAmountOverride } from "@/lib/plan/month-overrides";
import { formatCurrency } from "@/lib/utils/format";
import type { Category, Wallet } from "@/lib/types/database";

export default function FullPlanRow({
  category,
  depth,
  line,
  scopedCategories,
  lines,
  currency,
  wallets,
  amountAriaPrefix,
  monthOverride = null,
  isOpen,
  onToggleParent,
  onLineChange,
}: {
  category: Category;
  depth: number;
  line: HorizonLineDraft;
  scopedCategories: Category[];
  lines: Record<string, HorizonLineDraft>;
  currency: string;
  wallets: Wallet[];
  amountAriaPrefix: string;
  monthOverride?: MonthAmountOverride | null;
  isOpen: boolean;
  onToggleParent: (categoryId: string) => void;
  onLineChange: (categoryId: string, patch: Partial<HorizonLineDraft>) => void;
}) {
  const t = useTranslations();
  const cadenceLabels: Record<HorizonCadence, string> = {
    daily: t("plan.freqDaily"),
    weekly: t("plan.freqWeekly"),
    monthly: t("plan.freqMonthly"),
    yearly: t("plan.freqYearly"),
  };
  const certaintyLabels: Record<HorizonCertainty, string> = {
    confirmed: t("plan.statusConfirmed"),
    contingent: t("plan.statusContingent"),
  };
  const isRollup = isHorizonRollupParent(category.id, scopedCategories, lines);
  const ready = lineDatesReady(line);
  const openEnded = isOpenEndedDate(line.endDate);
  const amount = Number(line.amount || 0);
  const repeats =
    ready && !openEnded ? occurrenceCount(line.cadence, line.startDate, line.endDate) : 0;
  const periodAmount =
    !isRollup && ready && amount > 0
      ? amount * repeats
      : isRollup && amount > 0
        ? amount
        : null;
  const hasChildren = categoryHasChildren(category.id, scopedCategories);
  const contingent = line.certainty === "contingent";
  const isRoot = depth === 0;
  const fieldClass = `w-full min-w-0 rounded-lg border border-slate-200 px-2 py-2 text-center text-sm outline-none focus:border-emerald-500 md:px-1 md:py-1.5 md:text-xs sm:text-sm ${
    isRollup ? "bg-white/80 text-slate-600" : "bg-white"
  }`;
  const rowClass = contingent
    ? isRoot
      ? "bg-amber-200"
      : "bg-amber-50"
    : isRoot
      ? "bg-emerald-200"
      : "bg-emerald-50";

  return (
    <tr className={`border-b border-emerald-100/80 last:border-0 ${rowClass}`}>
      <td data-span className="px-2 py-2 text-center align-middle md:text-center">
        <span
          className="inline-flex max-w-full flex-wrap items-center justify-start gap-1 font-medium text-slate-900 md:justify-center"
          style={{ paddingInlineStart: depth > 0 ? `${depth * 0.5}rem` : undefined }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={() => onToggleParent(category.id)}
              aria-expanded={isOpen}
              aria-label={
                isOpen
                  ? t("plan.hideChildren", { name: category.name })
                  : t("plan.showChildren", { name: category.name })
              }
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100"
            >
              <span className={`inline-block transition ${isOpen ? "rotate-180" : ""}`}>▾</span>
            </button>
          ) : null}
          <span>{category.icon}</span>
          <span className="truncate">{category.name}</span>
          {isRollup ? (
            <span className="rounded-md bg-slate-200/80 px-1 py-0.5 text-[10px] font-medium text-slate-600">
              {t("common.sum")}
            </span>
          ) : null}
        </span>
      </td>
      <td data-label={t("plan.amount")} className="px-1 py-2 text-center align-middle">
        <div className="space-y-1">
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={line.amount}
            readOnly={isRollup}
            onChange={(event) => onLineChange(category.id, { amount: event.target.value })}
            placeholder="0"
            aria-label={`${amountAriaPrefix} ${category.name}`}
            className={fieldClass}
          />
          {monthOverride ? (
            <p className="text-[10px] font-medium leading-tight text-amber-700">
              {t("plan.openMonthAmount", {
                amount: formatCurrency(monthOverride.amount, currency),
              })}
            </p>
          ) : null}
        </div>
      </td>
      <td data-label={t("plan.frequency")} className="px-1 py-2 text-center align-middle">
        {isRollup ? (
          <span className={`${fieldClass} inline-flex items-center justify-center`}>—</span>
        ) : (
          <select
            value={line.cadence}
            onChange={(event) =>
              onLineChange(category.id, {
                cadence: event.target.value as HorizonCadence,
              })
            }
            aria-label={t("plan.freqAria", { name: category.name })}
            className={fieldClass}
          >
            {HORIZON_CADENCES.map((cadence) => (
              <option key={cadence} value={cadence}>
                {cadenceLabels[cadence]}
              </option>
            ))}
          </select>
        )}
      </td>
      <td data-label={t("plan.status")} className="px-1 py-2 text-center align-middle">
        {isRollup ? (
          <span className={`${fieldClass} inline-flex items-center justify-center`}>—</span>
        ) : (
          <select
            value={line.certainty ?? "confirmed"}
            onChange={(event) =>
              onLineChange(category.id, {
                certainty: event.target.value as HorizonCertainty,
              })
            }
            aria-label={t("plan.statusAria", { name: category.name })}
            className={`${fieldClass} ${
              contingent ? "border-amber-200 bg-amber-50 text-amber-800" : ""
            }`}
          >
            {(Object.keys(certaintyLabels) as HorizonCertainty[]).map((certainty) => (
              <option key={certainty} value={certainty}>
                {certaintyLabels[certainty]}
              </option>
            ))}
          </select>
        )}
      </td>
      <td data-label={t("plan.day")} className="px-1 py-2 text-center align-middle">
        {isRollup ? (
          <span className={`${fieldClass} inline-flex items-center justify-center`}>—</span>
        ) : (
          <input
            type="number"
            min={1}
            max={31}
            inputMode="numeric"
            value={line.expectedDay ?? ""}
            onChange={(event) =>
              onLineChange(category.id, {
                expectedDay: event.target.value,
              })
            }
            placeholder="—"
            aria-label={t("plan.dayAria", { name: category.name })}
            className={fieldClass}
          />
        )}
      </td>
      <td data-label={t("plan.wallet")} className="px-1 py-2 text-center align-middle">
        {isRollup ? (
          <span className={`${fieldClass} inline-flex items-center justify-center`}>—</span>
        ) : (
          <WalletSelect
            wallets={wallets}
            value={line.walletId ?? ""}
            allowEmpty
            emptyLabel={t("common.default")}
            onChange={(walletId) => onLineChange(category.id, { walletId })}
            className={fieldClass}
          />
        )}
      </td>
      <td data-label={t("plan.start")} className="px-1 py-2 text-center align-middle">
        <input
          type="date"
          value={line.startDate}
          onChange={(event) =>
            onLineChange(category.id, {
              startDate: event.target.value,
              ...(isRollup ? { datesManual: true } : {}),
            })
          }
          aria-label={t("plan.startAria", { name: category.name })}
          className={fieldClass}
        />
      </td>
      <td data-label={t("plan.end")} className="px-1 py-2 text-center align-middle">
        <div className="flex items-center justify-center gap-1">
          {openEnded ? (
            <span className={`${fieldClass} inline-flex items-center justify-center text-slate-400`}>
              —
            </span>
          ) : (
            <input
              type="date"
              value={line.endDate}
              min={line.startDate || undefined}
              onChange={(event) =>
                onLineChange(category.id, {
                  endDate: event.target.value,
                  ...(isRollup ? { datesManual: true } : {}),
                })
              }
              aria-label={t("plan.endAria", { name: category.name })}
              className={fieldClass}
            />
          )}
          <input
            type="checkbox"
            checked={openEnded}
            title={t("common.ongoing")}
            aria-label={t("plan.ongoingAria", { name: category.name })}
            onChange={(event) =>
              onLineChange(category.id, {
                endDate: event.target.checked
                  ? ""
                  : isDateKey(line.startDate)
                    ? defaultHorizonEndDate(line.startDate)
                    : "",
                ...(isRollup ? { datesManual: true } : {}),
              })
            }
            className="shrink-0"
          />
        </div>
      </td>
      <td
        data-label={t("plan.periodTotal")}
        className={`px-1 py-2 text-center align-middle text-xs sm:text-sm ${
          contingent ? "text-amber-700" : "text-slate-600"
        }`}
      >
        {isRollup
          ? amount > 0
            ? openEnded
              ? t("common.ongoing")
              : `${formatCurrency(amount, currency)}`
            : "—"
          : openEnded && amount > 0
            ? t("common.ongoing")
            : periodAmount != null
              ? `${formatCurrency(periodAmount, currency)}${contingent ? " *" : ""}`
              : ready
                ? "—"
                : t("common.review")}
      </td>
    </tr>
  );
}
