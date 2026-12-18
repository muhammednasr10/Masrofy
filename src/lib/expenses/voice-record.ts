const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

export const VOICE_MAX_SECONDS = 60;

export function pickRecorderMimeType() {
  if (typeof MediaRecorder === "undefined") {
    return "";
  }

  return PREFERRED_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export function extensionForMimeType(mimeType: string) {
  if (mimeType.includes("mp4")) {
    return "m4a";
  }
  if (mimeType.includes("ogg")) {
    return "ogg";
  }
  return "webm";
}

export type VoiceRecorderSession = {
  stop: () => Promise<Blob>;
  cancel: () => void;
};

export async function startVoiceRecording(): Promise<VoiceRecorderSession> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("expenses.errVoiceRecordUnsupported");
  }

  if (typeof MediaRecorder === "undefined") {
    throw new Error("expenses.errVoiceRecordUnavailable");
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickRecorderMimeType();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.start(250);

  let settled = false;

  function cleanup() {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }

  function stop() {
    return new Promise<Blob>((resolve, reject) => {
      if (settled) {
        reject(new Error("expenses.errVoiceRecordAlreadyStopped"));
        return;
      }

      settled = true;

      recorder.onstop = () => {
        cleanup();
        const type = recorder.mimeType || mimeType || "audio/webm";
        resolve(new Blob(chunks, { type }));
      };

      recorder.onerror = () => {
        cleanup();
        reject(new Error("expenses.errVoiceRecordFailed"));
      };

      if (recorder.state === "inactive") {
        cleanup();
        resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" }));
        return;
      }

      recorder.stop();
    });
  }

  function cancel() {
    if (settled) {
      return;
    }

    settled = true;

    try {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    } catch {
      // ignore
    }

    cleanup();
  }

  return { stop, cancel };
}
