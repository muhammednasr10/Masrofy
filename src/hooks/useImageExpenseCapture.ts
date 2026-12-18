"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";
import {
  categoriesToImageHints,
  prepareImageDrafts,
} from "@/lib/expenses/image-parse";
import { parseExpenseImage, type ImageParseSource } from "@/lib/expenses/image-parse-client";
import { IMAGE_PARSE_MAX_BYTES, validateImageUpload } from "@/lib/expenses/image-parse-shared";
import { translateExpenseFeedback } from "@/lib/expenses/message-keys";
import type { Category, Wallet } from "@/lib/types/database";

export type ImageCapturePhase = "idle" | "preview" | "processing" | "done" | "error";

const CLIENT_ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export function useImageExpenseCapture(categories: Category[], wallets: Wallet[]) {
  const t = useTranslations();
  const [phase, setPhase] = useState<ImageCapturePhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const reportError = useCallback(
    (message: string | null) => {
      setError(message ? translateExpenseFeedback(message, t) : null);
    },
    [t],
  );
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<TransactionDraftLine[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [transcript, setTranscript] = useState("");
  const [source, setSource] = useState<ImageParseSource | null>(null);
  const [progressPercent, setProgressPercent] = useState<number | null>(null);

  const clearPreview = useCallback(() => {
    setPreviewUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return null;
    });
  }, []);

  const resetState = useCallback(() => {
    clearPreview();
    setPhase("idle");
    setError(null);
    setFile(null);
    setDrafts(null);
    setWarnings([]);
    setTranscript("");
    setSource(null);
    setProgressPercent(null);
  }, [clearPreview]);

  const selectFile = useCallback(
    (next: File | null) => {
      setError(null);
      setDrafts(null);
      setWarnings([]);
      setTranscript("");
      setSource(null);
      setProgressPercent(null);
      clearPreview();

      if (!next) {
        setFile(null);
        setPhase("idle");
        return;
      }

      const type = (next.type || "").toLowerCase();
      if (!CLIENT_ALLOWED.has(type)) {
        setFile(null);
        setPhase("error");
        reportError("expenses.errImageType");
        return;
      }

      const validationError = validateImageUpload({ type, size: next.size });
      if (validationError) {
        setFile(null);
        setPhase("error");
        reportError(validationError);
        return;
      }

      setFile(next);
      setPreviewUrl(URL.createObjectURL(next));
      setPhase("preview");
    },
    [clearPreview, reportError],
  );

  const analyze = useCallback(async () => {
    if (!file) {
      return;
    }

    setPhase("processing");
    setError(null);
    setDrafts(null);
    setSource(null);
    setProgressPercent(0);

    try {
      const result = await parseExpenseImage({
        file,
        categories: categoriesToImageHints(categories),
        onProgress: (percent) => setProgressPercent(percent),
      });

      setTranscript(result.transcript);
      setSource(result.source);

      if (result.transactions.length === 0) {
        setPhase("error");
        reportError("expenses.errImageNoTx");
        setWarnings(result.warnings.map((warning) => translateExpenseFeedback(warning, t)));
        return;
      }

      setDrafts(prepareImageDrafts(result.transactions, categories, wallets, t));
      setWarnings(result.warnings.map((warning) => translateExpenseFeedback(warning, t)));
      setPhase("done");
    } catch (analyzeError) {
      setPhase("error");
      reportError(
        analyzeError instanceof Error ? analyzeError.message : "expenses.errImageParse",
      );
    } finally {
      setProgressPercent(null);
    }
  }, [categories, file, reportError, t, wallets]);

  const updateDraft = useCallback((id: string, patch: Partial<Pick<TransactionDraftLine, "amount" | "note">>) => {
    setDrafts((current) => {
      if (!current) {
        return current;
      }

      return current.map((draft) => {
        if (draft.id !== id) {
          return draft;
        }

        const next = { ...draft, ...patch };
        if (patch.amount !== undefined) {
          next.amountNeedsReview = !String(patch.amount).trim();
        }
        return next;
      });
    });
  }, []);

  const removeDraft = useCallback((id: string) => {
    setDrafts((current) => {
      if (!current) {
        return current;
      }

      const next = current.filter((draft) => draft.id !== id);
      return next.length > 0 ? next : current;
    });
  }, []);

  return {
    phase,
    error,
    file,
    previewUrl,
    drafts,
    warnings,
    transcript,
    source,
    progressPercent,
    maxBytes: IMAGE_PARSE_MAX_BYTES,
    selectFile,
    analyze,
    updateDraft,
    removeDraft,
    resetState,
  };
}
