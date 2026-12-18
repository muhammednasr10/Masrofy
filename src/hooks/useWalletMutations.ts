"use client";

import { FormEvent, useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";
import type { WalletFormState } from "@/lib/wallets";
import { translateMaybeWalletMessage } from "@/lib/wallets/message-keys";
import {
  applySiblingOrderToWallets,
  deleteWalletAction,
  editWalletAction,
  markDefaultWallet,
  moveWalletAmongSiblings,
  persistSiblingOrderAction,
  setDefaultWalletAction,
  sortWallets,
  submitAddWallet,
} from "@/lib/wallets/mutation-actions";

type WalletMutationFeedback = {
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  clearFeedback: () => void;
};

type UseWalletMutationsOptions = WalletMutationFeedback & {
  wallets: Wallet[];
  setWallets: Dispatch<SetStateAction<Wallet[]>>;
  transactions: Transaction[];
  investments: Investment[];
  addForm: WalletFormState;
  editForm: WalletFormState | null;
  editingWalletId: string | null;
  defaultWalletId: string;
  closeAddModal: () => void;
  closeEditModal: () => void;
  loadData: (options?: { silent?: boolean }) => Promise<void>;
};

export function useWalletMutations({
  wallets,
  setWallets,
  transactions,
  investments,
  addForm,
  editForm,
  editingWalletId,
  defaultWalletId,
  closeAddModal,
  closeEditModal,
  loadData,
  setError,
  setMessage,
  clearFeedback,
}: UseWalletMutationsOptions) {
  const t = useTranslations();
  const reportError = useCallback(
    (message: string | null) => {
      setError(message ? translateMaybeWalletMessage(message, t) : null);
    },
    [setError, t],
  );
  const reportMessage = useCallback(
    (message: string | null) => {
      setMessage(message ? translateMaybeWalletMessage(message, t) : null);
    },
    [setMessage, t],
  );
  const [adding, setAdding] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const persistSiblingOrder = useCallback(
    async (siblings: Wallet[]) => {
      const result = await persistSiblingOrderAction(createClient(), siblings);

      if (result.error) {
        reportError(result.error.message);
        await loadData();
        return;
      }

      setWallets((current) =>
        applySiblingOrderToWallets(current, result.wallets ?? siblings),
      );
    },
    [loadData, reportError, setWallets],
  );

  const handleAddSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      setAdding(true);
      clearFeedback();

      const result = await submitAddWallet(event, createClient(), addForm, wallets);

      if (!result.ok) {
        reportError(result.error);
        setAdding(false);
        return;
      }

      setWallets((current) => sortWallets([...current, result.wallet]));
      reportMessage(result.messageKey);
      closeAddModal();
      setAdding(false);
    },
    [addForm, wallets, clearFeedback, closeAddModal, reportError, reportMessage, setWallets],
  );

  const handleEditSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (!editingWalletId || !editForm) {
        return;
      }

      setSavingEdit(true);
      clearFeedback();

      const { error: updateError } = await editWalletAction(createClient(), {
        editingWalletId,
        editForm,
        wallets,
        transactions,
        investments,
      });

      if (updateError) {
        reportError(updateError);
        setSavingEdit(false);
        return;
      }

      await loadData({ silent: true });
      reportMessage("wallets.msgUpdated");
      closeEditModal();
      setSavingEdit(false);
    },
    [
      editingWalletId,
      editForm,
      wallets,
      transactions,
      investments,
      loadData,
      clearFeedback,
      closeEditModal,
      reportError,
      reportMessage,
    ],
  );

  const handleMoveWallet = useCallback(
    async (walletId: string, direction: "up" | "down") => {
      const nextSiblings = moveWalletAmongSiblings(wallets, walletId, direction);

      if (!nextSiblings) {
        return;
      }

      setReorderingId(walletId);
      await persistSiblingOrder(nextSiblings);
      setReorderingId(null);
    },
    [wallets, persistSiblingOrder],
  );

  const handleSetDefault = useCallback(
    async (walletId: string) => {
      const result = await setDefaultWalletAction(createClient(), walletId, defaultWalletId);

      if (result.skipped) {
        return;
      }

      if (result.error) {
        reportError(result.error);
        return;
      }

      setWallets((current) => markDefaultWallet(current, walletId));
      reportMessage("wallets.msgDefaultSet");
    },
    [defaultWalletId, reportError, reportMessage, setWallets],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const { error, remainingSiblings } = await deleteWalletAction(createClient(), {
        id,
        wallets,
        transactions,
      });

      if (error) {
        reportError(error.message);
        return;
      }

      if (editingWalletId === id) {
        closeEditModal();
      }

      setWallets((current) => current.filter((wallet) => wallet.id !== id));
      if (remainingSiblings) {
        await persistSiblingOrder(remainingSiblings);
      }
    },
    [
      wallets,
      transactions,
      editingWalletId,
      closeEditModal,
      persistSiblingOrder,
      reportError,
      setWallets,
    ],
  );

  return {
    adding,
    savingEdit,
    reorderingId,
    handleAddSubmit,
    handleEditSubmit,
    handleMoveWallet,
    handleSetDefault,
    handleDelete,
  };
}
