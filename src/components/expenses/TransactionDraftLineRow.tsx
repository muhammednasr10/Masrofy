import { useRef } from "react";
import CategorySearchSelect from "@/components/categories/CategorySearchSelect";
import { isCustodyLinkedCategory } from "@/lib/custody/custody-categories";
import {
  categoryMatchesTransactionFlow,
  isLoanLinkedCategory,
} from "@/lib/debts/loan-categories";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";
import { rememberCategoryMapping } from "@/lib/expenses/category-memory";
import { rememberMerchantMapping } from "@/lib/expenses/merchant-memory";
import type { Category } from "@/lib/types/database";

function FlowArrow({ direction }: { direction: "up" | "down" }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
      <path
        d={direction === "down" ? "M8 3v10M4.5 9.5 8 13l3.5-3.5" : "M8 13V3M4.5 6.5 8 3l3.5 3.5"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function TransactionDraftLineRow({
  line,
  index,
  categories,
  fieldClass,
  showRemove,
  autoFocus,
  amountRef,
  rowRef,
  invalid = false,
  invalidField = null,
  expenseLabel,
  incomeLabel,
  categoryPlaceholder,
  amountLabel,
  noteLabel,
  notePlaceholder,
  partyLabel,
  partyPlaceholder,
  debtParties = [],
  removeLabel,
  amountNeedsReviewLabel,
  onChange,
  onPicked,
  onCreateCategory,
  onAddAfter,
  onRemove,
}: {
  line: TransactionDraftLine;
  index: number;
  categories: Category[];
  fieldClass: string;
  showRemove: boolean;
  autoFocus: boolean;
  amountRef: (node: HTMLInputElement | null) => void;
  rowRef?: (node: HTMLDivElement | null) => void;
  invalid?: boolean;
  invalidField?: "amount" | "category" | "note" | "funding" | null;
  expenseLabel: string;
  incomeLabel: string;
  categoryPlaceholder: string;
  amountLabel: string;
  noteLabel: string;
  notePlaceholder: string;
  partyLabel: string;
  partyPlaceholder: string;
  debtParties?: string[];
  removeLabel: string;
  amountNeedsReviewLabel?: string;
  onChange: (patch: Partial<TransactionDraftLine>) => void;
  onPicked: () => void;
  onCreateCategory: (name: string) => void;
  onAddAfter: () => void;
  onRemove: () => void;
}) {
  const selectedCategory = categories.find((category) => category.id === line.categoryId) ?? null;
  const partyLinked =
    isLoanLinkedCategory(selectedCategory) || isCustodyLinkedCategory(selectedCategory);
  const selectableCategories = categories.filter((category) =>
    categoryMatchesTransactionFlow(category, line.type),
  );
  const noteInputRef = useRef<HTMLInputElement | null>(null);
  const partyListId = `debt-party-line-${line.id}`;
  const amountInvalid = invalid && (invalidField == null || invalidField === "amount");
  const noteInvalid = invalid && invalidField === "note";
  const categoryInvalid = invalid && invalidField === "category";

  return (
    <div
      ref={rowRef}
      className={`space-y-2 rounded-2xl border p-2 sm:space-y-0 sm:p-2 ${
        invalid
          ? "border-red-400 bg-red-50 ring-1 ring-red-200"
          : line.amountNeedsReview
            ? "border-amber-300 bg-amber-50/70"
            : "border-slate-200 bg-slate-50/70"
      }`}
    >
      {line.amountNeedsReview ? (
        <p className="text-xs font-medium text-amber-800 sm:ms-[4.25rem]">
          {amountNeedsReviewLabel ?? "المبلغ محتاج مراجعة"}
        </p>
      ) : null}
      <div className="flex items-start gap-1.5 sm:items-center sm:gap-2">
        <div className="flex shrink-0 rounded-xl bg-white p-0.5">
          <button
            type="button"
            onClick={() => onChange({ type: "expense" })}
            aria-pressed={line.type === "expense"}
            aria-label={expenseLabel}
            title={expenseLabel}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition sm:h-8 sm:w-8 ${
              line.type === "expense"
                ? "bg-red-100 text-red-600"
                : "text-red-300 hover:bg-red-50 hover:text-red-500"
            }`}
          >
            <FlowArrow direction="down" />
          </button>
          <button
            type="button"
            onClick={() => onChange({ type: "income", custodyFunding: [] })}
            aria-pressed={line.type === "income"}
            aria-label={incomeLabel}
            title={incomeLabel}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition sm:h-8 sm:w-8 ${
              line.type === "income"
                ? "bg-emerald-100 text-emerald-600"
                : "text-emerald-300 hover:bg-emerald-50 hover:text-emerald-500"
            }`}
          >
            <FlowArrow direction="up" />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <CategorySearchSelect
            categories={selectableCategories}
            value={line.categoryId}
            onChange={(categoryId) => {
              if (categoryId && line.categoryName) {
                rememberCategoryMapping(line.categoryName, categoryId);
              }
              if (categoryId && line.note) {
                rememberMerchantMapping(line.note, categoryId);
              }
              onChange({ categoryId, categoryName: null });
            }}
            onPicked={onPicked}
            autoFocus={autoFocus}
            allowEmpty
            listInFlow
            placeholder={
              line.categoryName && !line.categoryId
                ? line.categoryName
                : categoryPlaceholder
            }
            className={
              categoryInvalid
                ? `${fieldClass} border-red-400 ring-1 ring-red-200`
                : fieldClass
            }
            onCreateNew={onCreateCategory}
          />
        </div>
        {showRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 sm:hidden"
            aria-label={removeLabel}
          >
            ×
          </button>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 sm:ms-[4.25rem] sm:gap-2">
        <input
          ref={amountRef}
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          value={line.amount}
          placeholder={amountLabel}
          aria-label={`${amountLabel} ${index + 1}`}
          onChange={(event) =>
            onChange({
              amount: event.target.value,
              amountNeedsReview: false,
            })
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              noteInputRef.current?.focus();
            }
          }}
          className={`min-w-0 flex-1 rounded-xl border bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 sm:w-24 sm:flex-none sm:px-3 sm:py-2 ${
            amountInvalid
              ? "border-red-400 ring-1 ring-red-200"
              : line.amountNeedsReview
                ? "border-amber-400 ring-1 ring-amber-200"
                : "border-slate-200"
          }`}
        />
        <input
          ref={noteInputRef}
          type="text"
          list={partyLinked ? partyListId : undefined}
          value={line.note}
          placeholder={partyLinked ? partyPlaceholder : notePlaceholder}
          aria-label={partyLinked ? partyLabel : noteLabel}
          required={partyLinked}
          onChange={(event) => onChange({ note: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAddAfter();
            }
          }}
          className={`min-w-0 flex-1 rounded-xl border bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 sm:w-36 sm:flex-none sm:px-3 sm:py-2 ${
            noteInvalid
              ? "border-red-400 ring-1 ring-red-200"
              : "border-slate-200"
          }`}
        />
        {partyLinked ? (
          <datalist id={partyListId}>
            {debtParties.map((party) => (
              <option key={party} value={party} />
            ))}
          </datalist>
        ) : null}
        {showRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-600 sm:flex"
            aria-label={removeLabel}
          >
            ×
          </button>
        ) : null}
      </div>
    </div>
  );
}
