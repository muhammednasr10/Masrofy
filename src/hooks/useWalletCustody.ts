"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adjustCustodyClaim,
  allocateCustody,
  getCustodyRemaining,
  getWalletCustodyTotal,
  listWalletCustodyDeficits,
  receiveCustody,
  returnCustody,
  spendCustodyTowardExpense,
  transferCustody,
  type WalletCustodyDeficit,
} from "@/lib/custody";
import {
  readCustodyHardBlock,
  writeCustodyHardBlock,
} from "@/lib/custody/spend-guard";
import { createClient } from "@/lib/supabase/client";
import type {
  Custody,
  CustodyMovement,
  CustodyWalletBalance,
  Transaction,
  Wallet,
} from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";

export type CustodyModalKind =
  | "receive"
  | "allocate"
  | "return"
  | "transfer"
  | "attach"
  | "adjust"
  | null;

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
  expenseTransactionId: string;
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
    expenseTransactionId: "",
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
  const [movements, setMovements] = useState<CustodyMovement[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<
    Array<Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">>
  >([]);
  const [hardBlock, setHardBlockState] = useState(() => readCustodyHardBlock());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modalKind, setModalKind] = useState<CustodyModalKind>(null);
  const [form, setForm] = useState<CustodyFormState>(() => emptyCustodyForm(defaultWalletId));

  const load = useCallback(async () => {
    const supabase = createClient();
    const [
      { data: custodyRows, error: custodyError },
      { data: balanceRows, error: balanceError },
      { data: movementRows, error: movementError },
      { data: expenseRows },
    ] = await Promise.all([
      supabase.from("custodies").select("*").order("created_at", { ascending: false }),
      supabase
        .from("custody_wallet_balances")
        .select("*, wallets(name, icon, color)")
        .order("created_at", { ascending: true }),
      supabase
        .from("custody_movements")
        .select("*")
        .order("movement_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(80),
      supabase
        .from("transactions")
        .select("id, amount, note, transaction_date, wallet_id")
        .eq("type", "expense")
        .order("transaction_date", { ascending: false })
        .limit(40),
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
        setMovements([]);
        setLoading(false);
        return;
      }

      setError(message);
    } else {
      setCustodies((custodyRows ?? []) as Custody[]);
      setAllocations((balanceRows ?? []) as CustodyWalletBalance[]);
      if (!movementError) {
        setMovements((movementRows ?? []) as CustodyMovement[]);
      }
      setRecentExpenses(
        (expenseRows ?? []) as Array<
          Pick<Transaction, "id" | "amount" | "note" | "transaction_date" | "wallet_id">
        >,
      );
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

  const deficits: WalletCustodyDeficit[] = useMemo(
    () =>
      listWalletCustodyDeficits({
        wallets,
        transactions,
        allocations: allocationSummaries,
      }),
    [allocationSummaries, transactions, wallets],
  );

  const movementsByCustody = useMemo(() => {
    const map = new Map<string, CustodyMovement[]>();
    for (const movement of movements) {
      const list = map.get(movement.custody_id) ?? [];
      list.push(movement);
      map.set(movement.custody_id, list);
    }
    return map;
  }, [movements]);

  function openModal(kind: Exclude<CustodyModalKind, null>, seed?: Partial<CustodyFormState>) {
    clearFeedback();
    setForm({ ...emptyCustodyForm(defaultWalletId), ...seed });
    setModalKind(kind);
  }

  function closeModal() {
    setModalKind(null);
  }

  function setHardBlock(enabled: boolean) {
    writeCustodyHardBlock(enabled);
    setHardBlockState(enabled);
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
      } else if (modalKind === "attach") {
        if (!form.expenseTransactionId || !form.custodyId) {
          throw new Error("اختَر المصروف والأمانة.");
        }
        const expense = recentExpenses.find((row) => row.id === form.expenseTransactionId);
        await spendCustodyTowardExpense(supabase, {
          expenseTransactionId: form.expenseTransactionId,
          walletId: form.walletId,
          movementDate: expense?.transaction_date || form.movementDate,
          note: form.note || "ربط مصروف سابق بأمانة",
          lines: [{ custodyId: form.custodyId, amount }],
        });
        setMessage("تم ربط المصروف بالأمانة وتخفيض المطالبة.");
      } else if (modalKind === "adjust") {
        await adjustCustodyClaim(supabase, {
          custodyId: form.custodyId,
          walletId: form.walletId,
          amount,
          movementDate: form.movementDate,
          note: form.note || "تخفيض مطالبة بسبب عجز أمانة",
          reduce: true,
        });
        setMessage("تم تخفيض مطالبة الأمانة.");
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
    deficits,
    movementsByCustody,
    recentExpenses,
    hardBlock,
    setHardBlock,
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
      openModal("attach", {
        walletId: walletId ?? defaultWalletId,
        custodyId: openRows[0]?.id ?? "",
        amount: String(
          deficits.find((row) => row.walletId === (walletId ?? defaultWalletId))?.deficit ?? "",
        ),
      }),
    openAdjust: (walletId?: string) =>
      openModal("adjust", {
        walletId: walletId ?? defaultWalletId,
        custodyId:
          openRows.find((row) =>
            row.allocations.some((allocation) => allocation.wallet_id === (walletId ?? defaultWalletId)),
          )?.id ??
          openRows[0]?.id ??
          "",
        amount: String(
          deficits.find((row) => row.walletId === (walletId ?? defaultWalletId))?.deficit ?? "",
        ),
      }),
    closeModal,
    handleSubmit,
    reload: load,
  };
}
