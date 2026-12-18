export type VirtualWindowInput = {
  scrollTop: number;
  viewportHeight: number;
  itemCount: number;
  itemHeight: number;
  overscan?: number;
};

export type VirtualWindow = {
  start: number;
  end: number;
  offsetTop: number;
  totalHeight: number;
};

/** Compute a fixed-height window for list virtualization without extra deps. */
export function getVirtualWindow(input: VirtualWindowInput): VirtualWindow {
  const overscan = input.overscan ?? 6;
  const itemHeight = Math.max(1, input.itemHeight);
  const itemCount = Math.max(0, input.itemCount);
  const totalHeight = itemCount * itemHeight;

  if (itemCount === 0) {
    return { start: 0, end: 0, offsetTop: 0, totalHeight: 0 };
  }

  const start = Math.max(0, Math.floor(input.scrollTop / itemHeight) - overscan);
  const visible = Math.ceil(Math.max(input.viewportHeight, itemHeight) / itemHeight) + overscan * 2;
  const end = Math.min(itemCount, start + visible);

  return {
    start,
    end,
    offsetTop: start * itemHeight,
    totalHeight,
  };
}
