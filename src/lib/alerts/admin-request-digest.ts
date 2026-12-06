const STORAGE_KEY = "masrofy:admin-addon-requests-digest";

type DigestState = {
  day: string;
  count: number;
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function readState(): DigestState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as DigestState;
  } catch {
    return null;
  }
}

function writeState(state: DigestState) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/**
 * Show the unlock-requests alert at most once per day unless the pending
 * count increases (new requests arrived).
 */
export function shouldShowAdminRequestAlert(pendingCount: number) {
  if (pendingCount <= 0) {
    return false;
  }

  const day = todayKey();
  const previous = readState();

  if (!previous || previous.day !== day) {
    return true;
  }

  return pendingCount > previous.count;
}

export function markAdminRequestAlertSeen(pendingCount: number) {
  writeState({ day: todayKey(), count: pendingCount });
}

export function getAdminRequestDigestMeta(pendingCount: number) {
  const previous = readState();
  const day = todayKey();
  const isSameDay = previous?.day === day;
  const newCount = isSameDay ? Math.max(0, pendingCount - (previous?.count ?? 0)) : pendingCount;

  return {
    isDigest: isSameDay && newCount > 0 && newCount < pendingCount,
    newCount,
    pendingCount,
  };
}
