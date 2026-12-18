"use client";

import { useEffect, useRef } from "react";
import AddTransactionMethodModal from "@/components/expenses/AddTransactionMethodModal";
import DraftCategoryResolutionModal from "@/components/expenses/DraftCategoryResolutionModal";
import ImageExpenseCaptureModal from "@/components/expenses/ImageExpenseCaptureModal";
import VoiceExpenseCaptureModal from "@/components/expenses/VoiceExpenseCaptureModal";
import { useImageExpenseCapture } from "@/hooks/useImageExpenseCapture";
import { useVoiceExpenseCapture } from "@/hooks/useVoiceExpenseCapture";
import type { useAddTransactionEntry } from "@/hooks/useAddTransactionEntry";
import type { Category, Wallet } from "@/lib/types/database";

type Entry = ReturnType<typeof useAddTransactionEntry>;

type AddTransactionCaptureHostProps = {
  entry: Entry;
  categories: Category[];
  wallets: Wallet[];
  onCategoryCreated?: (category: Category) => void;
};

export default function AddTransactionCaptureHost({
  entry,
  categories,
  wallets,
  onCategoryCreated,
}: AddTransactionCaptureHostProps) {
  const voice = useVoiceExpenseCapture(categories);
  const image = useImageExpenseCapture(categories, wallets);
  const voiceOpenRef = useRef(voice.open);
  const imageResetRef = useRef(image.resetState);
  const voiceOpenCaptureRef = useRef(voice.openCapture);
  const voiceCloseRef = useRef(voice.close);

  voiceOpenRef.current = voice.open;
  imageResetRef.current = image.resetState;
  voiceOpenCaptureRef.current = voice.openCapture;
  voiceCloseRef.current = voice.close;

  useEffect(() => {
    if (entry.voiceOpen && !voiceOpenRef.current) {
      voiceOpenCaptureRef.current();
    }
    if (!entry.voiceOpen && voiceOpenRef.current) {
      voiceCloseRef.current();
    }
  }, [entry.voiceOpen]);

  useEffect(() => {
    if (!entry.imageOpen) {
      imageResetRef.current();
    }
  }, [entry.imageOpen]);

  return (
    <>
      <AddTransactionMethodModal
        open={entry.chooserOpen}
        onClose={entry.closeChooser}
        onSelect={entry.selectMethod}
      />

      <VoiceExpenseCaptureModal
        open={voice.open}
        phase={voice.phase}
        error={voice.error}
        transcript={voice.transcript}
        elapsedSeconds={voice.elapsedSeconds}
        maxSeconds={voice.maxSeconds}
        drafts={voice.drafts}
        onClose={() => {
          voice.close();
          entry.closeVoice();
        }}
        onStart={() => void voice.startRecording()}
        onStop={() => void voice.stopAndParse()}
        onUseDrafts={(drafts) => {
          const transcript = voice.transcript;
          voice.close();
          entry.closeVoice();
          entry.beginCategoryResolution(drafts, transcript);
        }}
      />

      <ImageExpenseCaptureModal
        open={entry.imageOpen}
        phase={image.phase}
        error={image.error}
        previewUrl={image.previewUrl}
        drafts={image.drafts}
        warnings={image.warnings}
        transcript={image.transcript}
        source={image.source}
        progressPercent={image.progressPercent}
        onClose={() => {
          image.resetState();
          entry.closeImage();
        }}
        onFileChange={image.selectFile}
        onAnalyze={() => void image.analyze()}
        onUpdateDraft={image.updateDraft}
        onRemoveDraft={image.removeDraft}
        onReplace={() => {
          image.resetState();
        }}
        onUseDrafts={(drafts) => {
          const transcript = image.transcript;
          const receiptFile = image.file;
          image.resetState();
          entry.closeImage();
          entry.beginCategoryResolution(drafts, transcript, receiptFile);
        }}
      />

      <DraftCategoryResolutionModal
        open={Boolean(entry.unresolvedName)}
        categoryName={entry.unresolvedName ?? ""}
        categories={categories}
        onCategoryCreated={onCategoryCreated}
        onClose={entry.cancelCategoryResolution}
        onDecide={entry.applyConsent}
      />
    </>
  );
}
