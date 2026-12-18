"use client";

import WalletBalanceCell from "@/components/wallets/WalletBalanceCell";
import WalletDefaultStar from "@/components/wallets/WalletDefaultStar";
import WalletTypeBadge from "@/components/wallets/WalletTypeBadge";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyAllocation } from "@/lib/custody/balance";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";
import {
  getAggregatedSubWalletSummary,
  getDirectChildWallets,
  isInvestmentWallet,
  resolveWalletDisplayLabel,
} from "@/lib/wallets";

type WalletParentCardProps = {
  wallet: Wallet;
  wallets: Wallet[];
  transactions: Transaction[];
  investments: Investment[];
  currency: string;
  custodyAllocations?: CustodyAllocation[];
  onOpenDetails: (walletId: string) => void;
  onSetDefault: (walletId: string) => void;
};

export default function WalletParentCard({
  wallet,
  wallets,
  transactions,
  investments,
  currency,
  custodyAllocations = [],
  onOpenDetails,
  onSetDefault,
}: WalletParentCardProps) {
  const t = useTranslations();
  const children = getDirectChildWallets(wallet.id, wallets);
  const hasChildren = children.length > 0;
  const typeLabel = resolveWalletDisplayLabel(wallet, t);
  const aggregatedSummary = hasChildren
    ? getAggregatedSubWalletSummary(
        wallet.id,
        wallets,
        transactions,
        investments,
        custodyAllocations,
      )
    : null;

  return (
    <article
      className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition hover:border-emerald-100 hover:shadow-md"
      style={{ backgroundImage: `linear-gradient(180deg, ${wallet.color}12 0%, transparent 42%)` }}
    >
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onOpenDetails(wallet.id)}
            className="flex min-w-0 flex-1 items-start gap-3 text-start"
          >
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl"
              style={{ backgroundColor: `${wallet.color}22` }}
            >
              {wallet.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="truncate text-base font-semibold text-slate-900">{wallet.name}</h3>
                <WalletTypeBadge
                  label={typeLabel}
                  isInvestment={isInvestmentWallet(wallet)}
                />
              </div>
              <div className="mt-2">
                <WalletBalanceCell
                  wallet={wallet}
                  transactions={transactions}
                  investments={investments}
                  currency={currency}
                  aggregatedSummary={aggregatedSummary}
                  custodyAllocations={custodyAllocations}
                />
              </div>
            </div>
          </button>
          <WalletDefaultStar
            walletId={wallet.id}
            walletName={wallet.name}
            isDefault={wallet.is_default}
            onSetDefault={onSetDefault}
          />
        </div>

        {hasChildren ? (
          <ul className="space-y-2 border-t border-slate-100 pt-3">
            {children.map((child) => (
              <li key={child.id}>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-white/80 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenDetails(child.id)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 text-start transition hover:opacity-90"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm"
                        style={{ backgroundColor: `${child.color}18` }}
                      >
                        {child.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {child.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {resolveWalletDisplayLabel(child, t)}
                        </p>
                      </div>
                    </div>
                    <WalletBalanceCell
                      wallet={child}
                      transactions={transactions}
                      investments={investments}
                      currency={currency}
                      custodyAllocations={custodyAllocations}
                      compact
                    />
                  </button>
                  <WalletDefaultStar
                    walletId={child.id}
                    walletName={child.name}
                    isDefault={child.is_default}
                    onSetDefault={onSetDefault}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        <button
          type="button"
          onClick={() => onOpenDetails(wallet.id)}
          className="mt-auto pt-1 text-start text-xs font-medium text-emerald-700 hover:underline"
        >
          {t("wallets.openCardDetails")}
        </button>
      </div>
    </article>
  );
}
