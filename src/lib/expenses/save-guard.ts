/** Tiny in-flight lock so rapid retries cannot start a second save. */
export type SaveGuard = {
  inFlight: boolean;
};

export function createSaveGuard(): SaveGuard {
  return { inFlight: false };
}

export function tryBeginSave(guard: SaveGuard): boolean {
  if (guard.inFlight) {
    return false;
  }

  guard.inFlight = true;
  return true;
}

export function endSave(guard: SaveGuard) {
  guard.inFlight = false;
}
