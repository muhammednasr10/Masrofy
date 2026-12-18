"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  buildCustodyRows,
  emptyCustodyForm,
  filterOpenCustodyRows,
  groupMovementsByCustody,
  isCustodyMessageKey,
  translateMaybeCustodyMessage,
  listWalletCustodyDeficits,
  loadCustodyPageData,
  readCustodyHardBlock,
  seedDeficitRepairForm,
  submitCustodyModal,
  toAllocationSummaries,
  type CustodyFormState,
  type CustodyModalKind,
  type CustodyRow,
  type WalletCustodyDeficit,
} from "@/lib/custody";
import { readCashBalanceHardBlock } from "@/lib/wallets/cash-hard-block-prefs";
import {
  hydrateSpendHardBlockPrefs,
  persistSpendHardBlockPrefs,
} from "@/lib/wallets/hard-block-sync";
import { createClient } from "@/lib/supabase/client";
import type {
  Custody,
  CustodyMovement,
  CustodyWalletBalance,
  Transaction,
  Wallet,
} from "@/lib/types/database";

export type { CustodyFormState, CustodyModalKind, CustodyRow };

type UseWalletCustodyOptions = {
  wallets: Wallet[];
  transactions: Transaction[];
  defaultWalletId: string;
  onChanged: () => Promise<void>;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  clearFeedback: () => void;
};

export { emptyCustodyForm };

export function useWalletCustody({
  wallets,
  transactions,
  defaultWalletId,
  onChanged,
  setError,
  setMessage,
  clearFeedback,
}: UseWalletCustodyOptions) {
  const t = useTranslations();
  const [custodies, setCustodies] = useState<Custody[]>([]);
  const [allocations, setAllocations] = useState<CustodyWalletBalance[]>([]);
  const [movements, setMovements] = useState<CustodyMovement[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<
    Array<Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">>
  >([]);
  const [hardBlock, setHardBlockState] = useState(() => readCustodyHardBlock());
  const [cashHardBlock, setCashHardBlockState] = useState(() => readCashBalanceHardBlock());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modalKind, setModalKind] = useState<CustodyModalKind>(null);
  const [form, setForm] = useState<CustodyFormState>(() => emptyCustodyForm(defaultWalletId));

  const load = useCallback(async () => {
    const data = await loadCustodyPageData(createClient());
    if (data.error) {
      setError(data.error ? translateMaybeCustodyMessage(data.error, t) : null);
    }
    setCustodies(data.custodies);
    setAllocations(data.allocations);
    setMovements(data.movements);
    setRecentExpenses(data.recentExpenses);
    setLoading(false);
  }, [setError, t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void (async () => {
      const prefs = await hydrateSpendHardBlockPrefs(createClient());
      if (!prefs) {
        return;
      }
      setHardBlockState(prefs.custodyHardBlock);
      setCashHardBlockState(prefs.cashHardBlock);
    })();
  }, []);

  const allocationSummaries = useMemo(() => toAllocationSummaries(allocations), [allocations]);
  const rows = useMemo(
    () => buildCustodyRows(custodies, allocations, allocationSummaries),
    [allocations, allocationSummaries, custodies],
  );
  const openRows = useMemo(() => filterOpenCustodyRows(rows), [rows]);
  const deficits: WalletCustodyDeficit[] = useMemo(
    () =>
      listWalletCustodyDeficits({
        wallets,
        transactions,
        allocations: allocationSummaries,
      }),
    [allocationSummaries, transactions, wallets],
  );
  const movementsByCustody = useMemo(() => groupMovementsByCustody(movements), [movements]);

  function openModal(kind: Exclude<CustodyModalKind, null>, seed?: Partial<CustodyFormState>) {
    clearFeedback();
    setForm({ ...emptyCustodyForm(defaultWalletId), ...seed });
    setModalKind(kind);
  }

  function closeModal() {
    setModalKind(null);
  }

  function setHardBlock(enabled: boolean) {
    setHardBlockState(enabled);
    void persistSpendHardBlockPrefs(createClient(), {
      cashHardBlock: cashHardBlock,
      custodyHardBlock: enabled,
    }).catch(() => {
      // Local mirror already written inside persist; ignore offline/schema lag.
    });
  }

  function setCashHardBlock(enabled: boolean) {
    setCashHardBlockState(enabled);
    void persistSpendHardBlockPrefs(createClient(), {
      cashHardBlock: enabled,
      custodyHardBlock: hardBlock,
    }).catch(() => {
      // Local mirror already written inside persist; ignore offline/schema lag.
    });
  }

  async function handleSubmit() {
    if (!modalKind) {
      return;
    }

    setSubmitting(true);
    clearFeedback();

    try {
      const message = await submitCustodyModal(createClient(), {
        kind: modalKind,
        form,
        wallets,
        transactions,
        allocations: allocationSummaries,
        recentExpenses,
      });
      setMessage(translateMaybeCustodyMessage(message, t));
      closeModal();
      await load();
      await onChanged();
    } catch (error) {
      if (error instanceof Error && isCustodyMessageKey(error.message)) {
        setError(translateMaybeCustodyMessage(error.message, t));
      } else {
        setError(error instanceof Error ? error.message : t("custody.errActionFailed"));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return {
    loading,
    submitting,
    modalKind,
    form,
    setForm,
    rows,
    openRows,
    deficits,
    movementsByCustody,
    recentExpenses,
    hardBlock,
    setHardBlock,
    cashHardBlock,
    setCashHardBlock,
    allocations: allocationSummaries,
    openReceive: () => openModal("receive"),
    openAllocate: () => openModal("allocate"),
    openReturn: (custody?: CustodyRow) =>
      openModal("return", {
        custodyId: custody?.id ?? openRows[0]?.id ?? "",
        walletId: custody?.allocations[0]?.wallet_id ?? defaultWalletId,
      }),
    openTransfer: (custody?: CustodyRow) =>
      openModal("transfer", {
        custodyId: custody?.id ?? openRows[0]?.id ?? "",
        fromWalletId: custody?.allocations[0]?.wallet_id ?? defaultWalletId,
      }),
    openAttach: (walletId?: string) =>
      openModal(
        "attach",
        seedDeficitRepairForm({
          walletId: walletId ?? defaultWalletId,
          defaultWalletId,
          openRows,
          deficits,
        }),
      ),
    openAdjust: (walletId?: string) =>
      openModal(
        "adjust",
        seedDeficitRepairForm({
          walletId: walletId ?? defaultWalletId,
          defaultWalletId,
          openRows,
          deficits,
          preferCustodyOnWallet: true,
        }),
      ),
    closeModal,
    handleSubmit,
    reload: load,
  };
}
