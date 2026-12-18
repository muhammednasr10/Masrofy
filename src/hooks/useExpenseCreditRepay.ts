"use client";

import { FormEvent, useCallback, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { checkPersonalAvailableSpend } from "@/lib/custody/personal-available-warning";
import { runPersonalAvailableSpendGuard } from "@/lib/custody/run-spend-guard";
import { createClient } from "@/lib/supabase/client";
import type { Transaction, Wallet } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";
import {
  checkCashBalanceSpend,
  runCashBalanceSpendGuard,
} from "@/lib/wallets/cash-balance-guard";
import {
  getCreditWallets,
  prefillCreditRepayForm,
  validateCreditRepayForm,
} from "@/lib/wallets/credit-repay";
import { translateMaybeWalletMessage } from "@/lib/wallets/message-keys";
import type { WalletTransferFormState } from "@/lib/wallets/transfer";
import {
  executeWalletTransfer,
  getWalletTransferErrorMessage,
} from "@/lib/wallets/transfer-service";

type UseExpenseCreditRepayOptions = {
  wallets: Wallet[];
  walletId: string;
  transactions?: Pick<
    Transaction,
    "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
  >[];
  currency?: string;
  onSuccessMessage: (message: string) => void;
  onClearFormFeedback: () => void;
};

export function useExpenseCreditRepay({
  wallets,
  walletId,
  transactions = [],
  currency = "EGP",
  onSuccessMessage,
  onClearFormFeedback,
}: UseExpenseCreditRepayOptions) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<WalletTransferFormState>(() =>
    prefillCreditRepayForm(wallets, walletId),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openModal = useCallback(() => {
    onClearFormFeedback();
    setError(null);
    setForm(prefillCreditRepayForm(wallets, walletId, getCreditWallets(wallets)[0]?.id));
    setOpen(true);
  }, [onClearFormFeedback, walletId, wallets]);

  const closeModal = useCallback(() => {
    setOpen(false);
  }, []);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitting(true);
      setError(null);

      try {
        const validationError = validateCreditRepayForm(form, wallets, transactions);
        if (validationError) {
          throw new Error(validationError);
        }

        const supabase = createClient();
        const fromWallet = wallets.find((wallet) => wallet.id === form.fromWalletId);
        const transferAmount = Number(form.amount);
        const formatAmount = (value: number) => formatCurrency(value, currency);

        const cashCheck = checkCashBalanceSpend({
          wallet: fromWallet,
          transactions: transactions as Transaction[],
          amount: transferAmount,
        });
        if (
          !runCashBalanceSpendGuard({
            check: cashCheck,
            formatAmount,
            locale: "ar",
          })
        ) {
          return;
        }

        const { data: allocationRows } = await supabase
          .from("custody_wallet_balances")
          .select("custody_id, wallet_id, amount_remaining");
        const allocations = (allocationRows ?? []).map((row) => ({
          custody_id: row.custody_id as string,
          wallet_id: row.wallet_id as string,
          amount_remaining: Number(row.amount_remaining),
        }));
        const personalCheck = checkPersonalAvailableSpend({
          wallet: fromWallet,
          transactions: transactions as Transaction[],
          allocations,
          amount: transferAmount,
        });

        if (personalCheck.exceeds) {
          const prompted = runPersonalAvailableSpendGuard({
            check: personalCheck,
            options: [],
            formatAmount,
            locale: "ar",
          });
          if (!prompted.proceed) {
            return;
          }
        }

        await executeWalletTransfer(supabase, form);
        setOpen(false);
        onSuccessMessage(t("wallets.creditRepayDone"));
      } catch (repayError) {
        setError(
          translateMaybeWalletMessage(getWalletTransferErrorMessage(repayError), t),
        );
      } finally {
        setSubmitting(false);
      }
    },
    [currency, form, onSuccessMessage, t, transactions, wallets],
  );

  return {
    open,
    form,
    submitting,
    error,
    setForm,
    openModal,
    closeModal,
    handleSubmit,
  };
}
