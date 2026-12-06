"use client";

import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { ImageCapturePhase } from "@/hooks/useImageExpenseCapture";
import type { ImageParseSource } from "@/lib/expenses/image-parse-client";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";

type ImageExpenseCaptureModalProps = {
  open: boolean;
  phase: ImageCapturePhase;
  error: string | null;
  previewUrl: string | null;
  drafts: TransactionDraftLine[] | null;
  warnings: string[];
  transcript: string;
  source: ImageParseSource | null;
  progressPercent: number | null;
  onClose: () => void;
  onFileChange: (file: File | null) => void;
  onAnalyze: () => void;
  onUpdateDraft: (id: string, patch: Partial<Pick<TransactionDraftLine, "amount" | "note">>) => void;
  onRemoveDraft: (id: string) => void;
  onUseDrafts: (drafts: TransactionDraftLine[]) => void;
  onReplace: () => void;
};

export default function ImageExpenseCaptureModal({
  open,
  phase,
  error,
  previewUrl,
  drafts,
  warnings,
  transcript,
  source,
  progressPercent,
  onClose,
  onFileChange,
  onAnalyze,
  onUpdateDraft,
  onRemoveDraft,
  onUseDrafts,
  onReplace,
}: ImageExpenseCaptureModalProps) {
  const t = useTranslations();

  if (!open) {
    return null;
  }

  const canContinue =
    Boolean(drafts?.length) &&
    drafts!.every((draft) => draft.amount.trim() && Number(draft.amount) > 0);

  return (
    <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("expenses.imageTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("expenses.imageSubtitle")}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          {t("common.close")}
        </button>
      </div>

      <div className="mt-5 space-y-4">
        {phase === "idle" || phase === "error" ? (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-emerald-200 bg-emerald-50/60 px-4 py-8 text-center transition hover:bg-emerald-50">
            <span className="text-sm font-medium text-emerald-800">{t("expenses.imagePick")}</span>
            <span className="mt-1 text-xs text-slate-500">{t("expenses.imagePickHint")}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
            />
          </label>
        ) : null}

        {previewUrl ? (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-50">
            <img
              src={previewUrl}
              alt={t("expenses.imagePreviewAlt")}
              className="max-h-56 w-full object-contain"
            />
          </div>
        ) : null}

        {phase === "preview" || phase === "processing" ? (
          <p className="rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-3 text-sm text-emerald-900">
            {t("expenses.imageHybridHint")}
          </p>
        ) : null}

        {phase === "processing" ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-amber-700">{t("expenses.imageProcessing")}</p>
            {progressPercent != null ? (
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-[width]"
                  style={{ width: `${Math.min(100, progressPercent)}%` }}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        {warnings.length > 0 ? (
          <ul className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        ) : null}

        {phase === "done" && source ? (
          <p className="text-xs font-medium text-slate-500">
            {source === "openai" ? t("expenses.imageSourceAi") : t("expenses.imageSourceLocal")}
          </p>
        ) : null}

        {phase === "done" && drafts ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              {t("expenses.imageReady", { count: String(drafts.length) })}
            </p>
            {drafts.map((draft, index) => (
              <div
                key={draft.id}
                className="space-y-2 rounded-2xl border border-slate-200 bg-white px-3 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-slate-500">
                    {t("expenses.imageRowLabel", { index: String(index + 1) })}
                  </p>
                  {drafts.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => onRemoveDraft(draft.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      {t("expenses.imageRowRemove")}
                    </button>
                  ) : null}
                </div>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-500">{t("expenses.imageRowAmount")}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={draft.amount}
                    onChange={(event) => onUpdateDraft(draft.id, { amount: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-400"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-500">{t("expenses.imageRowNote")}</span>
                  <input
                    type="text"
                    value={draft.note}
                    onChange={(event) => onUpdateDraft(draft.id, { note: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-400"
                  />
                </label>
              </div>
            ))}
          </div>
        ) : null}

        {transcript && (phase === "done" || phase === "error") && source === "local" ? (
          <details className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <summary className="cursor-pointer text-xs font-medium text-slate-500">
              {t("expenses.imageTranscript")}
            </summary>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">{transcript}</p>
          </details>
        ) : null}

        <div className="flex flex-wrap justify-center gap-2">
          {phase === "preview" ? (
            <>
              <button
                type="button"
                onClick={onReplace}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("expenses.imageReplace")}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={() => void onAnalyze()}
                className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
              >
                {t("expenses.imageAnalyze")}
              </button>
            </>
          ) : null}

          {phase === "done" && drafts ? (
            <>
              <button
                type="button"
                onClick={onReplace}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("expenses.imageRetry")}
              </button>
              <button
                type="button"
                onClick={() => void onAnalyze()}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("expenses.imageAnalyzeAgain")}
              </button>
              <button
                type="button"
                disabled={!canContinue}
                onClick={() => onUseDrafts(drafts)}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("expenses.imageReview", { count: String(drafts.length) })}
              </button>
            </>
          ) : null}

          {phase === "error" ? (
            <>
              <button
                type="button"
                onClick={onReplace}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("expenses.imageRetry")}
              </button>
              {previewUrl ? (
                <button
                  type="button"
                  onClick={() => void onAnalyze()}
                  className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  {t("expenses.imageAnalyzeAgain")}
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </ModalShell>
  );
}
