"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  allocateCustody,
  getCustodyRemaining,
  getWalletCustodyTotal,
  receiveCustody,
  returnCustody,
  transferCustody,
} from "@/lib/custody";
import { createClient } from "@/lib/supabase/client";
import type { Custody, CustodyWalletBalance, Wallet } from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";
import type { Transaction } from "@/lib/types/database";

export type CustodyModalKind = "receive" | "allocate" | "return" | "transfer" | null;

export type CustodyFormState = {
  personName: string;
  purpose: string;
  walletId: string;
  fromWalletId: string;
  toWalletId: string;
  custodyId: string;
  amount: string;
  movementDate: string;
  note: string;
};

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function emptyCustodyForm(defaultWalletId = ""): CustodyFormState {
  return {
    personName: "",
    purpose: "",
    walletId: defaultWalletId,
    fromWalletId: defaultWalletId,
    toWalletId: "",
    custodyId: "",
    amount: "",
    movementDate: todayKey(),
    note: "",
  };
}

export type CustodyRow = Custody & {
  remaining: number;
  allocations: CustodyWalletBalance[];
};

type UseWalletCustodyOptions = {
  wallets: Wallet[];
  transactions: Transaction[];
  defaultWalletId: string;
  onChanged: () => Promise<void>;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  clearFeedback: () => void;
};

export function useWalletCustody({
  wallets,
  transactions,
  defaultWalletId,
  onChanged,
  setError,
  setMessage,
  clearFeedback,
}: UseWalletCustodyOptions) {
  const [custodies, setCustodies] = useState<Custody[]>([]);
  const [allocations, setAllocations] = useState<CustodyWalletBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modalKind, setModalKind] = useState<CustodyModalKind>(null);
  const [form, setForm] = useState<CustodyFormState>(() => emptyCustodyForm(defaultWalletId));

  const load = useCallback(async () => {
    const supabase = createClient();
    const [{ data: custodyRows, error: custodyError }, { data: balanceRows, error: balanceError }] =
      await Promise.all([
        supabase.from("custodies").select("*").order("created_at", { ascending: false }),
        supabase
          .from("custody_wallet_balances")
          .select("*, wallets(name, icon, color)")
          .order("created_at", { ascending: true }),
      ]);

    if (custodyError || balanceError) {
      const message = custodyError?.message ?? balanceError?.message ?? "";
      if (
        custodyError?.code === "42P01" ||
        balanceError?.code === "42P01" ||
        message.includes("public.custodies") ||
        message.includes("public.custody_wallet_balances")
      ) {
        setCustodies([]);
        setAllocations([]);
        setLoading(false);
        return;
      }

      setError(message);
    } else {
      setCustodies((custodyRows ?? []) as Custody[]);
      setAllocations((balanceRows ?? []) as CustodyWalletBalance[]);
    }

    setLoading(false);
  }, [setError]);

  useEffect(() => {
    void load();
  }, [load]);

  const allocationSummaries = useMemo(
    () =>
      allocations.map((row) => ({
        custody_id: row.custody_id,
        wallet_id: row.wallet_id,
        amount_remaining: Number(row.amount_remaining),
      })),
    [allocations],
  );

  const rows = useMemo<CustodyRow[]>(
    () =>
      custodies.map((custody) => {
        const custodyAllocations = allocations.filter((row) => row.custody_id === custody.id);
        return {
          ...custody,
          remaining: getCustodyRemaining(custody.id, allocationSummaries),
          allocations: custodyAllocations,
        };
      }),
    [allocations, allocationSummaries, custodies],
  );

  const openRows = useMemo(() => rows.filter((row) => row.status === "open" && row.remaining > 0), [rows]);

  function openModal(kind: Exclude<CustodyModalKind, null>, seed?: Partial<CustodyFormState>) {
    clearFeedback();
    setForm({ ...emptyCustodyForm(defaultWalletId), ...seed });
    setModalKind(kind);
  }

  function closeModal() {
    setModalKind(null);
  }

  async function handleSubmit() {
    const supabase = createClient();
    const amount = Number(form.amount);
    setSubmitting(true);
    clearFeedback();

    try {
      if (modalKind === "receive") {
        await receiveCustody(supabase, {
          personName: form.personName,
          purpose: form.purpose,
          walletId: form.walletId,
          amount,
          movementDate: form.movementDate,
          note: form.note,
        });
        setMessage("تم استلام الأمانة وزيادة رصيد المحفظة.");
      } else if (modalKind === "allocate") {
        const wallet = wallets.find((item) => item.id === form.walletId);
        const actual = wallet ? calculateWalletBalance(wallet, transactions) : 0;
        const custodyOnWallet = getWalletCustodyTotal(form.walletId, allocationSummaries);
        await allocateCustody(supabase, {
          personName: form.personName,
          purpose: form.purpose,
          walletId: form.walletId,
          amount,
          movementDate: form.movementDate,
          note: form.note,
          personalAvailable: actual - custodyOnWallet,
        });
        setMessage("تم حجز الأمانة من الرصيد الحالي بدون زيادة الرصيد.");
      } else if (modalKind === "return") {
        const wallet = wallets.find((item) => item.id === form.walletId);
        const actual = wallet ? calculateWalletBalance(wallet, transactions) : 0;
        await returnCustody(supabase, {
          custodyId: form.custodyId,
          walletId: form.walletId,
          amount,
          movementDate: form.movementDate,
          note: form.note,
          walletActualBalance: actual,
        });
        setMessage("تم رد الأمانة وإنقاص الرصيد والمتبقي.");
      } else if (modalKind === "transfer") {
        await transferCustody(supabase, {
          custodyId: form.custodyId,
          fromWalletId: form.fromWalletId,
          toWalletId: form.toWalletId,
          amount,
          movementDate: form.movementDate,
          note: form.note,
        });
        setMessage("تم نقل الأمانة بين المحافظ.");
      }

      closeModal();
      await load();
      await onChanged();
    } catch (error) {
      setError(error instanceof Error ? error.message : "تعذر تنفيذ عملية الأمانة.");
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
    closeModal,
    handleSubmit,
    reload: load,
  };
}
