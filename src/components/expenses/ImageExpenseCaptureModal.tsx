"use client";

import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { ImageCapturePhase } from "@/hooks/useImageExpenseCapture";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";

type ImageExpenseCaptureModalProps = {
  open: boolean;
  phase: ImageCapturePhase;
  error: string | null;
  previewUrl: string | null;
  drafts: TransactionDraftLine[] | null;
  warnings: string[];
  transcript: string;
  progressPercent: number | null;
  onClose: () => void;
  onFileChange: (file: File | null) => void;
  onAnalyze: () => void;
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
  progressPercent,
  onClose,
  onFileChange,
  onAnalyze,
  onUseDrafts,
  onReplace,
}: ImageExpenseCaptureModalProps) {
  const t = useTranslations();

  if (!open) {
    return null;
  }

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
              className="max-h-64 w-full object-contain"
            />
          </div>
        ) : null}

        {phase === "preview" || phase === "processing" ? (
          <p className="rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-3 text-sm text-emerald-900">
            {t("expenses.imageLocalHint")}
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

        {transcript && (phase === "done" || phase === "error") ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium text-slate-500">{t("expenses.imageTranscript")}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{transcript}</p>
          </div>
        ) : null}

        {phase === "done" && drafts ? (
          <p className="text-sm text-slate-600">
            {t("expenses.imageReady", { count: String(drafts.length) })}
          </p>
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
                onClick={() => onUseDrafts(drafts)}
                className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
              >
                {t("expenses.imageReview", { count: String(drafts.length) })}
              </button>
            </>
          ) : null}

          {phase === "error" ? (
            <button
              type="button"
              onClick={onReplace}
              className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
            >
              {t("expenses.imageRetry")}
            </button>
          ) : null}
        </div>
      </div>
    </ModalShell>
  );
}
