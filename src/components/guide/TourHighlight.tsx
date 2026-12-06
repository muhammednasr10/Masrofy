"use client";

import type { CSSProperties } from "react";
import type { TourRect } from "@/lib/guide/tour-layout";

function BackdropPane({
  style,
  onClick,
}: {
  style: CSSProperties;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      className="absolute bg-slate-900/55"
      style={style}
      onClick={onClick}
    />
  );
}

type TourHighlightProps = {
  highlight: TourRect;
  allowInteraction: boolean;
  reducedMotion: boolean;
  onEnd: () => void;
};

export default function TourHighlight({
  highlight,
  allowInteraction,
  reducedMotion,
  onEnd,
}: TourHighlightProps) {
  return (
    <>
      <BackdropPane
        onClick={onEnd}
        style={{ top: 0, left: 0, right: 0, height: Math.max(0, highlight.top) }}
      />
      <BackdropPane
        onClick={onEnd}
        style={{
          top: highlight.bottom,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      />
      <BackdropPane
        onClick={onEnd}
        style={{
          top: highlight.top,
          left: 0,
          width: Math.max(0, highlight.left),
          height: highlight.height,
        }}
      />
      <BackdropPane
        onClick={onEnd}
        style={{
          top: highlight.top,
          left: highlight.right,
          right: 0,
          height: highlight.height,
        }}
      />
      <div
        className={`pointer-events-none absolute rounded-2xl ring-2 ring-emerald-400 ${
          reducedMotion ? "" : "transition-[top,left,width,height] duration-150 ease-out"
        }`}
        style={{
          top: highlight.top,
          left: highlight.left,
          width: highlight.width,
          height: highlight.height,
        }}
        aria-hidden
      />
      {!allowInteraction ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          className="absolute cursor-default bg-transparent"
          style={{
            top: highlight.top,
            left: highlight.left,
            width: highlight.width,
            height: highlight.height,
          }}
          onClick={onEnd}
        />
      ) : null}
    </>
  );
}
