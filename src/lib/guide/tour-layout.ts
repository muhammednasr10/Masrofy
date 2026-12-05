export type TourRect = {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
};

export type TourTooltipPlacement = {
  top: number;
  left: number;
  maxWidth: number;
};

const PAD = 12;
const TOOLTIP_ESTIMATE_HEIGHT = 220;

export function rectFromElement(element: Element): TourRect {
  const box = element.getBoundingClientRect();
  return {
    top: box.top,
    left: box.left,
    width: box.width,
    height: box.height,
    bottom: box.bottom,
    right: box.right,
  };
}

export function inflateRect(rect: TourRect, padding = 8): TourRect {
  return {
    top: rect.top - padding,
    left: rect.left - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
    bottom: rect.bottom + padding,
    right: rect.right + padding,
  };
}

/** Place the tooltip below the target when possible; otherwise above. Clamp to viewport. */
export function placeTourTooltip(
  target: TourRect,
  viewport: { width: number; height: number },
  tooltipWidth = 320,
): TourTooltipPlacement {
  const maxWidth = Math.min(tooltipWidth, Math.max(240, viewport.width - PAD * 2));
  let top = target.bottom + PAD;
  let left = target.left + target.width / 2 - maxWidth / 2;

  if (top + TOOLTIP_ESTIMATE_HEIGHT > viewport.height - PAD) {
    top = Math.max(PAD, target.top - TOOLTIP_ESTIMATE_HEIGHT - PAD);
  }

  left = Math.min(Math.max(PAD, left), viewport.width - maxWidth - PAD);
  top = Math.min(Math.max(PAD, top), viewport.height - PAD);

  return { top, left, maxWidth };
}

export function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
