"use client";

import { FormEvent, useCallback, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import type { Wallet } from "@/lib/types/database";
import {
  getCreditWallets,
  prefillCreditRepayForm,
  validateCreditRepayForm,
} from "@/lib/wallets/credit-repay";
import type { WalletTransferFormState } from "@/lib/wallets/transfer";
import {
  executeWalletTransfer,
  getWalletTransferErrorMessage,
} from "@/lib/wallets/transfer-service";

type UseExpenseCreditRepayOptions = {
  wallets: Wallet[];
  walletId: string;
  onSuccessMessage: (message: string) => void;
  onClearFormFeedback: () => void;
};

export function useExpenseCreditRepay({
  wallets,
  walletId,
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
        const validationError = validateCreditRepayForm(form, wallets);
        if (validationError) {
          throw new Error(validationError);
        }

        await executeWalletTransfer(createClient(), form);
        setOpen(false);
        onSuccessMessage(t("wallets.creditRepayDone"));
      } catch (repayError) {
        setError(getWalletTransferErrorMessage(repayError));
      } finally {
        setSubmitting(false);
      }
    },
    [form, onSuccessMessage, t, wallets],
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
