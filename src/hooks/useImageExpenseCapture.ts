"use client";

import { useCallback, useState } from "react";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";
import {
  categoriesToImageHints,
  prepareImageDrafts,
} from "@/lib/expenses/image-parse";
import type { ImageParseResult } from "@/lib/expenses/image-parse-types";
import { IMAGE_PARSE_MAX_BYTES, validateImageUpload } from "@/lib/expenses/image-parse-shared";
import { createClient } from "@/lib/supabase/client";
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
  const [consentAcknowledged, setConsentAcknowledged] = useState(false);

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
    setConsentAcknowledged(false);
  }, [clearPreview]);

  const selectFile = useCallback(
    (next: File | null) => {
      setError(null);
      setDrafts(null);
      setWarnings([]);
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
    if (!file || !consentAcknowledged) {
      return;
    }

    setPhase("processing");
    setError(null);
    setDrafts(null);

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("يجب تسجيل الدخول أولاً.");
      }

      const form = new FormData();
      form.append("image", file, file.name || "receipt.jpg");
      form.append("categories", JSON.stringify(categoriesToImageHints(categories)));

      const response = await fetch("/api/expenses/parse-image", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: form,
      });

      const payload = (await response.json().catch(() => null)) as
        | (ImageParseResult & { error?: string })
        | null;

      if (!response.ok) {
        throw new Error(payload?.error || `تعذر تحليل الصورة (رمز ${response.status}).`);
      }

      const transactions = payload?.transactions ?? [];
      if (transactions.length === 0) {
        setPhase("error");
        setError("مفيش معاملات واضحة في الصورة. جرّب صورة أوضح أو عدّل القائمة يدويًا.");
        setWarnings(payload?.warnings ?? []);
        return;
      }

      const nextDrafts = prepareImageDrafts(transactions, categories, wallets);
      setDrafts(nextDrafts);
      setWarnings(payload?.warnings ?? []);
      setPhase("done");
    } catch (analyzeError) {
      setPhase("error");
      setError(analyzeError instanceof Error ? analyzeError.message : "تعذر تحليل الصورة.");
    } finally {
      // Drop the local file reference after processing by default; preview may remain until close.
      setFile(null);
    }
  }, [categories, consentAcknowledged, file, wallets]);

  return {
    phase,
    error,
    file,
    previewUrl,
    drafts,
    warnings,
    consentAcknowledged,
    maxBytes: IMAGE_PARSE_MAX_BYTES,
    setConsentAcknowledged,
    selectFile,
    analyze,
    resetState,
  };
}
