export const VOICE_SPEECH_MAX_SECONDS = 60;

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") {
    return null;
  }

  const scope = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };

  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getSpeechRecognitionCtor());
}

export type VoiceSpeechSession = {
  stop: () => Promise<string>;
  cancel: () => void;
};

export async function startVoiceSpeech(options?: {
  lang?: string;
  onTranscript?: (transcript: string) => void;
}): Promise<VoiceSpeechSession> {
  const Recognition = getSpeechRecognitionCtor();
  if (!Recognition) {
    throw new Error("المتصفح مش بيدعم التعرف على الصوت. جرّب Chrome أو Edge.");
  }

  if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }

  const recognition = new Recognition();
  recognition.lang = options?.lang ?? "ar-EG";
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalTranscript = "";
  let interimTranscript = "";
  let settled = false;
  let stopResolver: ((value: string) => void) | null = null;
  let stopRejecter: ((reason?: unknown) => void) | null = null;
  let lastError: string | null = null;

  const publish = () => {
    const combined = `${finalTranscript} ${interimTranscript}`.replace(/\s+/g, " ").trim();
    options?.onTranscript?.(combined);
  };

  recognition.onresult = (event) => {
    let interim = "";

    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const piece = result?.[0]?.transcript?.trim() ?? "";
      if (!piece) {
        continue;
      }

      if (result.isFinal) {
        finalTranscript = `${finalTranscript} ${piece}`.replace(/\s+/g, " ").trim();
      } else {
        interim = `${interim} ${piece}`.trim();
      }
    }

    interimTranscript = interim;
    publish();
  };

  recognition.onerror = (event) => {
    const code = event.error ?? "unknown";
    if (code === "aborted" || code === "no-speech") {
      return;
    }

    lastError =
      code === "not-allowed"
        ? "المتصفح رفض الوصول للمايكروفون."
        : code === "network"
          ? "التعرف على الصوت محتاج إنترنت (خدمة المتصفح)."
          : `فشل التعرف على الصوت (${code}).`;
  };

  recognition.onend = () => {
    if (!settled) {
      // Chrome sometimes ends mid-session; restart while still listening.
      if (stopResolver) {
        settled = true;
        const text = `${finalTranscript} ${interimTranscript}`.replace(/\s+/g, " ").trim();
        if (lastError && !text) {
          stopRejecter?.(new Error(lastError));
        } else {
          stopResolver(text);
        }
        stopResolver = null;
        stopRejecter = null;
        return;
      }

      try {
        recognition.start();
      } catch {
        // ignore restart races
      }
    }
  };

  try {
    recognition.start();
  } catch {
    throw new Error("تعذر بدء التعرف على الصوت. حدّث الصفحة وحاول تاني.");
  }

  return {
    stop() {
      if (settled) {
        return Promise.resolve(
          `${finalTranscript} ${interimTranscript}`.replace(/\s+/g, " ").trim(),
        );
      }

      return new Promise<string>((resolve, reject) => {
        stopResolver = resolve;
        stopRejecter = reject;

        try {
          recognition.stop();
        } catch {
          settled = true;
          resolve(`${finalTranscript} ${interimTranscript}`.replace(/\s+/g, " ").trim());
        }

        window.setTimeout(() => {
          if (!stopResolver) {
            return;
          }

          settled = true;
          const text = `${finalTranscript} ${interimTranscript}`.replace(/\s+/g, " ").trim();
          stopResolver(text);
          stopResolver = null;
          stopRejecter = null;
        }, 1200);
      });
    },
    cancel() {
      settled = true;
      stopResolver = null;
      stopRejecter = null;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    },
  };
}
