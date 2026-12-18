"use client";

import { FormEvent, useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";
import { sortWallets, type WalletFormState } from "@/lib/wallets";
import { translateMaybeWalletMessage } from "@/lib/wallets/message-keys";
import {
  applySiblingOrderToWallets,
  deleteWalletRecord,
  insertWalletRecord,
  markDefaultWallet,
  moveWalletAmongSiblings,
  persistWalletSiblingOrder,
  setDefaultWalletRecord,
  updateWalletRecordWithBalance,
} from "@/lib/wallets/mutations";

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
      const supabase = createClient();
      const result = await persistWalletSiblingOrder(supabase, siblings);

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
      event.preventDefault();
      setAdding(true);
      clearFeedback();

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        reportError("wallets.errLoginRequired");
        setAdding(false);
        return;
      }

      const { wallet, error: insertError } = await insertWalletRecord(
        supabase,
        user.id,
        addForm,
        wallets,
      );

      if (insertError || !wallet) {
        reportError(insertError?.message ?? null);
        setAdding(false);
        return;
      }

      setWallets((current) => sortWallets([...current, wallet]));
      reportMessage(addForm.parentWalletId ? "wallets.msgAddedSub" : "wallets.msgAdded");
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

      const supabase = createClient();
      const { error: updateError } = await updateWalletRecordWithBalance(supabase, {
        editingWalletId,
        editForm,
        wallets,
        transactions,
        investments,
      });

      if (updateError) {
        reportError(updateError.message);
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
      if (!walletId || walletId === defaultWalletId) {
        return;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      const { error } = await setDefaultWalletRecord(supabase, user.id, walletId);

      if (error) {
        reportError(error.message);
        return;
      }

      setWallets((current) => markDefaultWallet(current, walletId));
      reportMessage("wallets.msgDefaultSet");
    },
    [defaultWalletId, reportError, reportMessage, setWallets],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const supabase = createClient();
      const { error, remainingSiblings } = await deleteWalletRecord(supabase, {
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
