"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseVoiceExpenseRecording } from "@/lib/expenses/voice-parse";
import {
  startVoiceRecording,
  VOICE_MAX_SECONDS,
  type VoiceRecorderSession,
} from "@/lib/expenses/voice-record";
import { createClient } from "@/lib/supabase/client";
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
  const sessionRef = useRef<VoiceRecorderSession | null>(null);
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
      const blob = await session.stop();
      sessionRef.current = null;

      if (blob.size <= 0) {
        throw new Error("التسجيل فاضي. حاول تاني.");
      }

      const supabase = createClient();
      const {
        data: { session: authSession },
      } = await supabase.auth.getSession();

      if (!authSession?.access_token) {
        throw new Error("لازم تكون مسجّل دخول.");
      }

      const result = await parseVoiceExpenseRecording({
        blob,
        accessToken: authSession.access_token,
        categories,
      });

      if (result.transactions.length === 0) {
        setTranscript(result.transcript);
        setPhase("error");
        setError("مفهمتش معاملات من الكلام. حاول تقول المبلغ والفئة بوضوح.");
        return;
      }

      setTranscript(result.transcript);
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

    try {
      const session = await startVoiceRecording();
      sessionRef.current = session;
      setPhase("recording");
      setElapsedSeconds(0);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((current) => current + 1);
      }, 1000);

      autoStopRef.current = window.setTimeout(() => {
        void stopAndParse();
      }, VOICE_MAX_SECONDS * 1000);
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
    maxSeconds: VOICE_MAX_SECONDS,
    drafts,
    openCapture,
    close,
    startRecording,
    stopAndParse,
    resetState,
  };
}
