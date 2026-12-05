"use client";

import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { VoiceCapturePhase } from "@/hooks/useVoiceExpenseCapture";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";

type VoiceExpenseCaptureModalProps = {
  open: boolean;
  phase: VoiceCapturePhase;
  error: string | null;
  transcript: string;
  elapsedSeconds: number;
  maxSeconds: number;
  onClose: () => void;
  onStart: () => void;
  onStop: () => void;
  onUseDrafts: (drafts: TransactionDraftLine[]) => void;
  drafts: TransactionDraftLine[] | null;
};

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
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

export default function VoiceExpenseCaptureModal({
  open,
  phase,
  error,
  transcript,
  elapsedSeconds,
  maxSeconds,
  onClose,
  onStart,
  onStop,
  onUseDrafts,
  drafts,
}: VoiceExpenseCaptureModalProps) {
  const t = useTranslations();

  if (!open) {
    return null;
  }

  const remaining = Math.max(0, maxSeconds - elapsedSeconds);

  return (
    <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("expenses.voiceTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("expenses.voiceSubtitle")}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          {t("common.close")}
        </button>
      </div>

      <div className="mt-6 flex flex-col items-center gap-4">
        <div
          className={`flex h-24 w-24 items-center justify-center rounded-full ${
            phase === "recording"
              ? "bg-rose-100 text-rose-600 animate-pulse"
              : phase === "processing"
                ? "bg-amber-100 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <MicIcon className="h-10 w-10" />
        </div>

        {phase === "recording" ? (
          <p className="text-sm font-medium text-rose-700">
            {t("expenses.voiceRecording", {
              seconds: String(elapsedSeconds),
              remaining: String(remaining),
            })}
          </p>
        ) : null}

        {phase === "processing" ? (
          <p className="text-sm font-medium text-amber-700">{t("expenses.voiceProcessing")}</p>
        ) : null}

        {phase === "idle" ? (
          <p className="text-center text-sm text-slate-500">{t("expenses.voiceIdleHint")}</p>
        ) : null}

        {error ? (
          <p className="w-full rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        {transcript ? (
          <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-medium text-slate-500">{t("expenses.voiceTranscript")}</p>
            <p className="mt-1 text-sm text-slate-800">{transcript}</p>
          </div>
        ) : null}

        <div className="flex w-full flex-wrap justify-center gap-2">
          {phase === "idle" || phase === "error" || phase === "done" ? (
            <button
              type="button"
              onClick={onStart}
              className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
            >
              {phase === "done" || phase === "error"
                ? t("expenses.voiceRetry")
                : t("expenses.voiceStart")}
            </button>
          ) : null}

          {phase === "recording" ? (
            <>
              <button
                type="button"
                onClick={onStop}
                className="rounded-2xl bg-rose-600 px-5 py-3 text-sm font-medium text-white hover:bg-rose-700"
              >
                {t("expenses.voiceStop")}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("common.cancel")}
              </button>
            </>
          ) : null}

          {phase === "done" && drafts ? (
            <button
              type="button"
              onClick={() => onUseDrafts(drafts)}
              className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
            >
              {t("expenses.voiceReview", { count: String(drafts.length) })}
            </button>
          ) : null}
        </div>
      </div>
    </ModalShell>
  );
}
