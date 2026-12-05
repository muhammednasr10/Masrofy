"use client";

import { FormEvent, useCallback, useState } from "react";
import {
  checkPersonalAvailableSpend,
  confirmPersonalAvailableDeficit,
} from "@/lib/custody/personal-available-warning";
import { createClient } from "@/lib/supabase/client";
import {
  executeWalletTransfer,
  getWalletTransferErrorMessage,
} from "@/lib/wallets/transfer-service";
import {
  prefillWalletTransferForm,
  type WalletTransferFormState,
} from "@/lib/wallets/transfer";
import type { InternalWalletTransfer, Transaction, Wallet } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";

type UseWalletTransfersOptions = {
  defaultWalletId: string;
  transferableWalletIds: string[];
  wallets?: Wallet[];
  transactions?: Transaction[];
  currency?: string;
  onTransferred: () => Promise<void> | void;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  clearFeedback: () => void;
};

export function useWalletTransfers({
  defaultWalletId,
  transferableWalletIds,
  wallets = [],
  transactions = [],
  currency = "EGP",
  onTransferred,
  setError,
  setMessage,
  clearFeedback,
}: UseWalletTransfersOptions) {
  const [internalTransfers, setInternalTransfers] = useState<InternalWalletTransfer[]>([]);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState<WalletTransferFormState>(
    prefillWalletTransferForm(transferableWalletIds, defaultWalletId),
  );
  const [transferring, setTransferring] = useState(false);

  const setTransferHistory = useCallback((rows: InternalWalletTransfer[]) => {
    setInternalTransfers(rows);
  }, []);

  const openTransferModal = useCallback(() => {
    clearFeedback();
    setTransferForm(prefillWalletTransferForm(transferableWalletIds, defaultWalletId));
    setShowTransferModal(true);
  }, [clearFeedback, defaultWalletId, transferableWalletIds]);

  const closeTransferModal = useCallback(() => {
    setShowTransferModal(false);
  }, []);

  async function handleTransferSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTransferring(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createClient();
      const fromWallet = wallets.find((wallet) => wallet.id === transferForm.fromWalletId);
      const { data: allocationRows } = await supabase
        .from("custody_wallet_balances")
        .select("custody_id, wallet_id, amount_remaining");
      const check = checkPersonalAvailableSpend({
        wallet: fromWallet,
        transactions,
        allocations: (allocationRows ?? []).map((row) => ({
          custody_id: row.custody_id as string,
          wallet_id: row.wallet_id as string,
          amount_remaining: Number(row.amount_remaining),
        })),
        amount: Number(transferForm.amount),
      });

      if (check.exceeds) {
        const availableLabel = formatCurrency(check.personalAvailable, currency);
        const allowed = confirmPersonalAvailableDeficit(check, {
          warning: `المبلغ أكبر من المتاح الشخصي (${availableLabel}). حقوق الأمانة مش هتتخصم تلقائي — المتابعة تعني عجز شخصي.`,
          confirm: "متابعة على أي حال؟",
        });

        if (!allowed) {
          setTransferring(false);
          return;
        }
      }

      const { transfer } = await executeWalletTransfer(supabase, transferForm);

      if (transfer) {
        setInternalTransfers((current) => [transfer, ...current]);
      }

      setShowTransferModal(false);
      setTransferForm(prefillWalletTransferForm(transferableWalletIds, defaultWalletId));
      setMessage("تم التحويل بين المحافظ.");
      await onTransferred();
    } catch (transferError) {
      setError(getWalletTransferErrorMessage(transferError));
    } finally {
      setTransferring(false);
    }
  }

  return {
    internalTransfers,
    showTransferModal,
    transferForm,
    transferring,
    setTransferForm,
    setTransferHistory,
    openTransferModal,
    closeTransferModal,
    handleTransferSubmit,
  };
}
