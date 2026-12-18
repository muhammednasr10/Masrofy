"use client";

import { FormEvent, useCallback, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { checkPersonalAvailableSpend } from "@/lib/custody/personal-available-warning";
import { runPersonalAvailableSpendGuard } from "@/lib/custody/run-spend-guard";
import {
  checkCashBalanceSpend,
  runCashBalanceSpendGuard,
} from "@/lib/wallets/cash-balance-guard";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import {
  prefillCreditRepayForm,
  validateCreditRepayForm,
} from "@/lib/wallets/credit-repay";
import { translateMaybeWalletMessage } from "@/lib/wallets/message-keys";
import {
  executeWalletTransfer,
  getWalletTransferErrorMessage,
} from "@/lib/wallets/transfer-service";
import {
  prefillWalletTransferForm,
  type WalletTransferFormState,
} from "@/lib/wallets/transfer";
import { enqueueWalletTransfer, isBrowserOnline } from "@/lib/offline";
import type { InternalWalletTransfer, Transaction, Wallet } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";

type TransferModalKind = "transfer" | "creditRepay" | null;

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
  const t = useTranslations();
  const [internalTransfers, setInternalTransfers] = useState<InternalWalletTransfer[]>([]);
  const [transferModalKind, setTransferModalKind] = useState<TransferModalKind>(null);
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
    setTransferModalKind("transfer");
  }, [clearFeedback, defaultWalletId, transferableWalletIds]);

  const openCreditRepayModal = useCallback(
    (creditWalletId?: string) => {
      clearFeedback();
      setTransferForm(prefillCreditRepayForm(wallets, defaultWalletId, creditWalletId ?? ""));
      setTransferModalKind("creditRepay");
    },
    [clearFeedback, defaultWalletId, wallets],
  );

  const closeTransferModal = useCallback(() => {
    setTransferModalKind(null);
  }, []);

  async function handleTransferSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTransferring(true);
    setError(null);
    setMessage(null);

    try {
      if (transferModalKind === "creditRepay") {
        const repayError = validateCreditRepayForm(transferForm, wallets, transactions);
        if (repayError) {
          throw new Error(repayError);
        }
      }

      const supabase = createClient();
      const fromWallet = wallets.find((wallet) => wallet.id === transferForm.fromWalletId);
      const { data: allocationRows } = await supabase
        .from("custody_wallet_balances")
        .select("custody_id, wallet_id, amount_remaining");
      const transferAmount = Number(transferForm.amount);
      const formatAmount = (value: number) => formatCurrency(value, currency);
      const cashCheck = checkCashBalanceSpend({
        wallet: fromWallet,
        transactions,
        amount: transferAmount,
      });
      if (
        !runCashBalanceSpendGuard({
          check: cashCheck,
          formatAmount,
          locale: "ar",
        })
      ) {
        setTransferring(false);
        return;
      }

      const allocations = (allocationRows ?? []).map((row) => ({
        custody_id: row.custody_id as string,
        wallet_id: row.wallet_id as string,
        amount_remaining: Number(row.amount_remaining),
      }));
      const check = checkPersonalAvailableSpend({
        wallet: fromWallet,
        transactions,
        allocations,
        amount: transferAmount,
      });

      if (check.exceeds) {
        const prompted = runPersonalAvailableSpendGuard({
          check,
          options: [],
          formatAmount,
          locale: "ar",
        });
        if (!prompted.proceed) {
          setTransferring(false);
          return;
        }
      }

      if (!isBrowserOnline()) {
        if (transferModalKind === "creditRepay") {
          throw new Error("wallets.errCreditRepayNeedsOnline");
        }

        const user = await requireAuthenticatedUser(supabase);
        await enqueueWalletTransfer(user.id, {
          fromWalletId: transferForm.fromWalletId,
          toWalletId: transferForm.toWalletId,
          amount: Number(transferForm.amount),
          note: transferForm.note.trim() || null,
          transactionDate: transferForm.transactionDate,
        });
        setTransferModalKind(null);
        setTransferForm(prefillWalletTransferForm(transferableWalletIds, defaultWalletId));
        setMessage(t("wallets.msgTransferQueuedOffline"));
        return;
      }

      const { transfer } = await executeWalletTransfer(supabase, transferForm);

      if (transfer) {
        setInternalTransfers((current) => [transfer, ...current]);
      }

      const wasCreditRepay = transferModalKind === "creditRepay";
      setTransferModalKind(null);
      setTransferForm(prefillWalletTransferForm(transferableWalletIds, defaultWalletId));
      setMessage(wasCreditRepay ? t("wallets.msgCreditRepaid") : t("wallets.msgTransferred"));
      await onTransferred();
    } catch (transferError) {
      setError(translateMaybeWalletMessage(getWalletTransferErrorMessage(transferError), t));
    } finally {
      setTransferring(false);
    }
  }

  return {
    internalTransfers,
    showTransferModal: transferModalKind === "transfer",
    showCreditRepayModal: transferModalKind === "creditRepay",
    transferForm,
    transferring,
    setTransferForm,
    setTransferHistory,
    openTransferModal,
    openCreditRepayModal,
    closeTransferModal,
    handleTransferSubmit,
  };
}
