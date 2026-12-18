"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseVoiceTranscriptSmart } from "@/lib/expenses/voice-parse-client";
import {
  isSpeechRecognitionSupported,
  startVoiceSpeech,
  VOICE_SPEECH_MAX_SECONDS,
  type VoiceSpeechSession,
} from "@/lib/expenses/voice-speech";
import type { Category } from "@/lib/types/database";
import type { TransactionDraftLine } from "@/lib/expenses/batch-draft";

export type VoiceCapturePhase = "idle" | "recording" | "processing" | "done" | "error";

export function useVoiceExpenseCapture(categories: Category[]) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<VoiceCapturePhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [drafts, setDrafts] = useState<TransactionDraftLine[] | null>(null);
  const sessionRef = useRef<VoiceSpeechSession | null>(null);
  const timerRef = useRef<number | null>(null);
  const autoStopRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (autoStopRef.current !== null) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
  }, []);

  const resetState = useCallback(() => {
    clearTimers();
    sessionRef.current?.cancel();
    sessionRef.current = null;
    setPhase("idle");
    setError(null);
    setTranscript("");
    setElapsedSeconds(0);
    setDrafts(null);
  }, [clearTimers]);

  const close = useCallback(() => {
    resetState();
    setOpen(false);
  }, [resetState]);

  const openCapture = useCallback(() => {
    resetState();
    setOpen(true);
  }, [resetState]);

  useEffect(() => {
    return () => {
      clearTimers();
      sessionRef.current?.cancel();
    };
  }, [clearTimers]);

  const stopAndParse = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }

    clearTimers();
    setPhase("processing");
    setError(null);

    try {
      const spoken = await session.stop();
      sessionRef.current = null;

      const result = await parseVoiceTranscriptSmart({
        transcript: spoken,
        categories,
      });

      if (!result.transcript) {
        setPhase("error");
        setError("مفيش كلام واضح. جرّب تاني وقول المبلغ والفئة.");
        return;
      }

      setTranscript(result.transcript);

      if (result.transactions.length === 0) {
        setPhase("error");
        setError("مفهمتش معاملات من الكلام. حاول تقول المبلغ والفئة بوضوح، مثلًا: أكل 120.");
        return;
      }

      setDrafts(result.drafts);
      setPhase("done");
    } catch (captureError) {
      sessionRef.current = null;
      setPhase("error");
      setError(captureError instanceof Error ? captureError.message : "تعذر تحليل التسجيل.");
    }
  }, [categories, clearTimers]);

  const startRecording = useCallback(async () => {
    setError(null);
    setTranscript("");
    setDrafts(null);

    if (!isSpeechRecognitionSupported()) {
      setPhase("error");
      setError("المتصفح مش بيدعم التعرف على الصوت. جرّب Chrome أو Edge.");
      return;
    }

    try {
      const session = await startVoiceSpeech({
        lang: "ar-EG",
        onTranscript: (live) => setTranscript(live),
      });
      sessionRef.current = session;
      setPhase("recording");
      setElapsedSeconds(0);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((current) => current + 1);
      }, 1000);

      autoStopRef.current = window.setTimeout(() => {
        void stopAndParse();
      }, VOICE_SPEECH_MAX_SECONDS * 1000);
    } catch (captureError) {
      setPhase("error");
      setError(
        captureError instanceof Error
          ? captureError.message
          : "المتصفح رفض الوصول للمايكروفون.",
      );
    }
  }, [stopAndParse]);

  return {
    open,
    phase,
    error,
    transcript,
    elapsedSeconds,
    maxSeconds: VOICE_SPEECH_MAX_SECONDS,
    drafts,
    openCapture,
    close,
    startRecording,
    stopAndParse,
    resetState,
  };
}
