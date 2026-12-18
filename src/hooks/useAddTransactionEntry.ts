"use client";

import { useCallback, useState } from "react";
import type { AddTransactionMethod } from "@/lib/expenses/add-method-prefs";
import { rememberAddMethod } from "@/lib/expenses/add-method-prefs";
import { rememberCategoryMapping } from "@/lib/expenses/category-memory";
import {
  activeDrafts,
  applyCategoryConsentDecision,
  collectUnresolvedCategoryNames,
  normalizeCategoryLabel,
  resolveDraftCategoryIds,
  type CategoryConsentDecision,
} from "@/lib/expenses/draft-category-resolution";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";
import type { Category } from "@/lib/types/database";

export type AddTransactionSeed = {
  drafts: TransactionDraftLine[];
  transcript?: string | null;
  receiptFile?: File | null;
};

export function useAddTransactionEntry(categories: Category[]) {
  const [chooserOpen, setChooserOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [seed, setSeed] = useState<AddTransactionSeed | null>(null);
  const [pendingDrafts, setPendingDrafts] = useState<TransactionDraftLine[] | null>(null);
  const [pendingTranscript, setPendingTranscript] = useState<string | null>(null);
  const [unresolvedNames, setUnresolvedNames] = useState<string[]>([]);

  const closeChooser = useCallback(() => setChooserOpen(false), []);
  const closeVoice = useCallback(() => setVoiceOpen(false), []);
  const closeImage = useCallback(() => setImageOpen(false), []);

  const openChooser = useCallback(() => {
    setChooserOpen(true);
  }, []);

  const openFormWithSeed = useCallback((next: AddTransactionSeed | null = null) => {
    setSeed(next);
    setFormOpen(true);
  }, []);

  const closeForm = useCallback(() => {
    setFormOpen(false);
    setSeed(null);
  }, []);

  const [pendingReceiptFile, setPendingReceiptFile] = useState<File | null>(null);

  const beginCategoryResolution = useCallback(
    (drafts: TransactionDraftLine[], transcript?: string | null, receiptFile?: File | null) => {
      const resolved = resolveDraftCategoryIds(drafts, categories);
      const names = collectUnresolvedCategoryNames(resolved);

      if (names.length === 0) {
        openFormWithSeed({
          drafts: activeDrafts(resolved),
          transcript: transcript ?? null,
          receiptFile: receiptFile ?? null,
        });
        return;
      }

      setPendingDrafts(resolved);
      setPendingTranscript(transcript ?? null);
      setPendingReceiptFile(receiptFile ?? null);
      setUnresolvedNames(names);
    },
    [categories, openFormWithSeed],
  );

  const selectMethod = useCallback(
    (method: AddTransactionMethod) => {
      rememberAddMethod(method);
      setChooserOpen(false);

      if (method === "manual") {
        openFormWithSeed(null);
        return;
      }

      if (method === "voice") {
        setVoiceOpen(true);
        return;
      }

      setImageOpen(true);
    },
    [openFormWithSeed],
  );

  const openVoiceDirect = useCallback(() => {
    setChooserOpen(false);
    setVoiceOpen(true);
  }, []);

  const applyConsent = useCallback(
    (decision: CategoryConsentDecision) => {
      if (!pendingDrafts || unresolvedNames.length === 0) {
        return;
      }

      const [current, ...rest] = unresolvedNames;
      if (decision.action === "link" || decision.action === "create") {
        rememberCategoryMapping(current, decision.categoryId);
      }
      const nextDrafts = applyCategoryConsentDecision(pendingDrafts, current, decision);
      const remaining = collectUnresolvedCategoryNames(nextDrafts).filter((name) =>
        rest.some((pending) => normalizeCategoryLabel(pending) === normalizeCategoryLabel(name)),
      );

      if (remaining.length === 0) {
        const active = activeDrafts(nextDrafts);
        setPendingDrafts(null);
        setUnresolvedNames([]);
        const transcript = pendingTranscript;
        setPendingTranscript(null);

        if (active.length === 0) {
          return;
        }

        openFormWithSeed({ drafts: active, transcript, receiptFile: pendingReceiptFile });
        setPendingReceiptFile(null);
        return;
      }

      setPendingDrafts(nextDrafts);
      setUnresolvedNames(remaining);
    },
    [openFormWithSeed, pendingDrafts, pendingReceiptFile, pendingTranscript, unresolvedNames],
  );

  const cancelCategoryResolution = useCallback(() => {
    setPendingDrafts(null);
    setPendingTranscript(null);
    setPendingReceiptFile(null);
    setUnresolvedNames([]);
  }, []);

  return {
    chooserOpen,
    voiceOpen,
    imageOpen,
    formOpen,
    seed,
    unresolvedName: unresolvedNames[0] ?? null,
    pendingDrafts,
    openChooser,
    closeChooser,
    selectMethod,
    openVoiceDirect,
    closeVoice,
    closeImage,
    openFormWithSeed,
    closeForm,
    setFormOpen,
    beginCategoryResolution,
    applyConsent,
    cancelCategoryResolution,
  };
}
