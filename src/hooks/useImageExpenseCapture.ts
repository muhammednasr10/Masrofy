"use client";

import { useCallback, useState } from "react";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";
import {
  categoriesToImageHints,
  prepareImageDrafts,
} from "@/lib/expenses/image-parse";
import { parseExpenseImageLocally } from "@/lib/expenses/image-ocr-local";
import { IMAGE_PARSE_MAX_BYTES, validateImageUpload } from "@/lib/expenses/image-parse-shared";
import type { Category, Wallet } from "@/lib/types/database";

export type ImageCapturePhase = "idle" | "preview" | "processing" | "done" | "error";

const CLIENT_ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export function useImageExpenseCapture(categories: Category[], wallets: Wallet[]) {
  const [phase, setPhase] = useState<ImageCapturePhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<TransactionDraftLine[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [transcript, setTranscript] = useState("");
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
    setProgressPercent(null);
  }, [clearPreview]);

  const selectFile = useCallback(
    (next: File | null) => {
      setError(null);
      setDrafts(null);
      setWarnings([]);
      setTranscript("");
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
        setError("نوع الصورة غير مدعوم. استخدم JPEG أو PNG أو WebP.");
        return;
      }

      const validationError = validateImageUpload({ type, size: next.size });
      if (validationError) {
        setFile(null);
        setPhase("error");
        setError(validationError);
        return;
      }

      setFile(next);
      setPreviewUrl(URL.createObjectURL(next));
      setPhase("preview");
    },
    [clearPreview],
  );

  const analyze = useCallback(async () => {
    if (!file) {
      return;
    }

    setPhase("processing");
    setError(null);
    setDrafts(null);
    setProgressPercent(0);

    try {
      const result = await parseExpenseImageLocally({
        file,
        categories: categoriesToImageHints(categories),
        onProgress: (percent) => setProgressPercent(percent),
      });

      setTranscript(result.transcript);

      if (result.transactions.length === 0) {
        setPhase("error");
        setError("مفيش معاملات واضحة في الصورة. جرّب صورة أوضح للإيصال أو عدّل يدويًا.");
        setWarnings(result.warnings);
        return;
      }

      const nextDrafts = prepareImageDrafts(result.transactions, categories, wallets);
      setDrafts(nextDrafts);
      setWarnings(result.warnings);
      setPhase("done");
    } catch (analyzeError) {
      setPhase("error");
      setError(analyzeError instanceof Error ? analyzeError.message : "تعذر تحليل الصورة.");
    } finally {
      setProgressPercent(null);
      setFile(null);
    }
  }, [categories, file, wallets]);

  return {
    phase,
    error,
    file,
    previewUrl,
    drafts,
    warnings,
    transcript,
    progressPercent,
    maxBytes: IMAGE_PARSE_MAX_BYTES,
    selectFile,
    analyze,
    resetState,
  };
}
