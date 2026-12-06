"use client";

import type { ReactNode } from "react";

const toneClasses = {
  amber: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100",
  indigo: "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100",
  rose: "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100",
  emerald: "border-transparent bg-emerald-600 text-white hover:bg-emerald-700",
} as const;

export type WalletsToolbarIconTone = keyof typeof toneClasses;

type WalletsToolbarIconButtonProps = {
  label: string;
  onClick: () => void;
  tone: WalletsToolbarIconTone;
  children: ReactNode;
  dataTour?: string;
};

export default function WalletsToolbarIconButton({
  label,
  onClick,
  tone,
  children,
  dataTour,
}: WalletsToolbarIconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      data-tour={dataTour}
      className={`inline-flex h-12 w-12 items-center justify-center rounded-full border shadow-sm transition ${toneClasses[tone]}`}
    >
      {children}
    </button>
  );
}
