"use client";

import type { MouseEvent } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";

type WalletDefaultStarProps = {
  walletId: string;
  walletName: string;
  isDefault: boolean;
  onSetDefault: (walletId: string) => void;
  className?: string;
};

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path
        d="M12 2.8 14.9 9l6.8.6-5.2 4.5 1.6 6.6L12 17.8 5.9 20.7l1.6-6.6L2.3 9.6 9.1 9 12 2.8Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function WalletDefaultStar({
  walletId,
  walletName,
  isDefault,
  onSetDefault,
  className = "",
}: WalletDefaultStarProps) {
  const t = useTranslations();

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    event.preventDefault();

    if (isDefault) {
      return;
    }

    const confirmed = window.confirm(
      t("wallets.setDefaultConfirm", { name: walletName }),
    );

    if (!confirmed) {
      return;
    }

    onSetDefault(walletId);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={
        isDefault
          ? t("wallets.defaultWallet")
          : t("wallets.setDefaultAction", { name: walletName })
      }
      title={
        isDefault
          ? t("wallets.defaultWallet")
          : t("wallets.setDefaultAction", { name: walletName })
      }
      aria-pressed={isDefault}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
        isDefault
          ? "border-amber-300 bg-amber-100 text-amber-500 shadow-sm"
          : "border-slate-200 bg-white text-slate-400 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-500"
      } ${className}`}
    >
      <StarIcon filled={isDefault} />
    </button>
  );
}
