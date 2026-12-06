"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  CreditCardIcon,
  InventoryCheckIcon,
  TransferArrowsIcon,
} from "@/components/wallets/icons/WalletsToolbarIcons";
import WalletsToolbarIconButton from "@/components/wallets/WalletsToolbarIconButton";
import WalletsViewToggle from "@/components/wallets/WalletsViewToggle";
import type { WalletsView } from "@/lib/wallets/view-prefs";

type WalletsToolbarProps = {
  hasReconcilableWallets: boolean;
  canTransfer: boolean;
  canRepayCredit: boolean;
  view: WalletsView;
  onViewChange: (view: WalletsView) => void;
  onOpenInventory: () => void;
  onOpenTransfer: () => void;
  onOpenCreditRepay: () => void;
  onOpenAdd: () => void;
};

export default function WalletsToolbar({
  hasReconcilableWallets,
  canTransfer,
  canRepayCredit,
  view,
  onViewChange,
  onOpenInventory,
  onOpenTransfer,
  onOpenCreditRepay,
  onOpenAdd,
}: WalletsToolbarProps) {
  const t = useTranslations();

  return (
    <div data-tour="wallets-toolbar" className="flex flex-wrap items-center justify-center gap-3">
      <div className="flex items-center gap-2">
        {hasReconcilableWallets ? (
          <WalletsToolbarIconButton
            label={t("wallets.updateBalances")}
            onClick={onOpenInventory}
            tone="amber"
          >
            <InventoryCheckIcon />
          </WalletsToolbarIconButton>
        ) : null}

        {canTransfer ? (
          <WalletsToolbarIconButton
            label={t("wallets.transfer")}
            onClick={onOpenTransfer}
            tone="indigo"
          >
            <TransferArrowsIcon />
          </WalletsToolbarIconButton>
        ) : null}

        {canRepayCredit ? (
          <WalletsToolbarIconButton
            label={t("wallets.creditRepay")}
            onClick={onOpenCreditRepay}
            tone="rose"
          >
            <CreditCardIcon />
          </WalletsToolbarIconButton>
        ) : null}

        <WalletsToolbarIconButton
          label={t("wallets.addWallet")}
          onClick={onOpenAdd}
          tone="emerald"
          dataTour="wallets-add"
        >
          <span className="text-2xl font-light leading-none" aria-hidden>
            +
          </span>
        </WalletsToolbarIconButton>
      </div>

      <WalletsViewToggle view={view} onViewChange={onViewChange} />
    </div>
  );
}
