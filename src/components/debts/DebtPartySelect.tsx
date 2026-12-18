"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";

type DebtPartySelectProps = {
  value: string;
  parties: string[];
  required?: boolean;
  className?: string;
  placeholder?: string;
  onChange: (value: string) => void;
};

export default function DebtPartySelect({
  value,
  parties,
  required = true,
  className =
    "w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500",
  placeholder,
  onChange,
}: DebtPartySelectProps) {
  const t = useTranslations();
  const listId = "debt-party-options";
  const resolvedPlaceholder = placeholder ?? t("debts.partyPlaceholder");

  return (
    <div className="space-y-2">
      <input
        type="text"
        list={listId}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={resolvedPlaceholder}
        className={className}
        autoComplete="off"
      />
      <datalist id={listId}>
        {parties.map((party) => (
          <option key={party} value={party} />
        ))}
      </datalist>
      {parties.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {parties.slice(0, 8).map((party) => (
            <button
              key={party}
              type="button"
              onClick={() => onChange(party)}
              className={`rounded-full px-3 py-1 text-xs transition ${
                value.trim() === party
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {party}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
