/** Prefer a currently visible copy when desktop and mobile share the same data-tour id. */
export function pickVisibleTourTarget<T>(
  elements: ArrayLike<T>,
  isVisible: (element: T) => boolean,
): T | null {
  for (let index = 0; index < elements.length; index += 1) {
    const element = elements[index];
    if (element && isVisible(element)) {
      return element;
    }
  }

  return null;
}

export function isTourTargetVisible(element: Element): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const style = window.getComputedStyle(element);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.visibility === "collapse"
  ) {
    return false;
  }

  if (Number.parseFloat(style.opacity || "1") === 0) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.width >= 2 && rect.height >= 2;
}

function escapeTourTarget(target: string) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(target);
  }

  return target.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

export function findVisibleTourTarget(
  target: string,
  root: ParentNode = document,
): Element | null {
  return pickVisibleTourTarget(
    root.querySelectorAll(`[data-tour="${escapeTourTarget(target)}"]`),
    isTourTargetVisible,
  );
}
