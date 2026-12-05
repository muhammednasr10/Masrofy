"use client";

import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";

export type AddTransactionMethod = "manual" | "voice" | "image";

type AddTransactionMethodModalProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (method: AddTransactionMethod) => void;
};

function MethodIcon({ kind }: { kind: AddTransactionMethod }) {
  if (kind === "manual") {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
        <path
          d="M5 19h3.5L18 9.5 14.5 6 4 16.5V19Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M12.5 7.5 16.5 11.5" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  if (kind === "voice") {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
        <path
          d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
      <path
        d="M4.5 7.5A2.5 2.5 0 0 1 7 5h10a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 17 19H7a2.5 2.5 0 0 1-2.5-2.5v-9Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M9 14.5 11.2 12l2 2 2.3-3L19 15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="9" r="1.2" fill="currentColor" />
    </svg>
  );
}

export default function AddTransactionMethodModal({
  open,
  onClose,
  onSelect,
}: AddTransactionMethodModalProps) {
  const t = useTranslations();

  if (!open) {
    return null;
  }

  const methods: Array<{ id: AddTransactionMethod; title: string; subtitle: string }> = [
    {
      id: "manual",
      title: t("expenses.addMethodManual"),
      subtitle: t("expenses.addMethodManualHint"),
    },
    {
      id: "voice",
      title: t("expenses.addMethodVoice"),
      subtitle: t("expenses.addMethodVoiceHint"),
    },
    {
      id: "image",
      title: t("expenses.addMethodImage"),
      subtitle: t("expenses.addMethodImageHint"),
    },
  ];

  return (
    <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("expenses.addMethodTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("expenses.addMethodSubtitle")}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          {t("common.close")}
        </button>
      </div>

      <div className="mt-5 space-y-2">
        {methods.map((method, index) => (
          <button
            key={method.id}
            type="button"
            onClick={() => onSelect(method.id)}
            className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-start transition ${
              index === 0
                ? "border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <span
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                index === 0 ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
              }`}
            >
              <MethodIcon kind={method.id} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">{method.title}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{method.subtitle}</span>
            </span>
          </button>
        ))}
      </div>
    </ModalShell>
  );
}
