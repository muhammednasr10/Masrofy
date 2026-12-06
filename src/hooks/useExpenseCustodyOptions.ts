"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildCustodyFundingOptions,
  type CustodyAllocation,
  type CustodyFundingOption,
} from "@/lib/custody";
import { createClient } from "@/lib/supabase/client";
import type { Custody } from "@/lib/types/database";

export function useExpenseCustodyOptions(walletId: string) {
  const [custodies, setCustodies] = useState<Custody[]>([]);
  const [allocations, setAllocations] = useState<CustodyAllocation[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const supabase = createClient();
    const [{ data: custodyRows, error: custodyError }, { data: balanceRows, error: balanceError }] =
      await Promise.all([
        supabase.from("custodies").select("id, person_name, status, purpose, user_id, created_at"),
        supabase.from("custody_wallet_balances").select("custody_id, wallet_id, amount_remaining"),
      ]);

    if (
      custodyError?.code === "42P01" ||
      balanceError?.code === "42P01" ||
      custodyError?.message.includes("public.custodies") ||
      balanceError?.message.includes("public.custody_wallet_balances")
    ) {
      setCustodies([]);
      setAllocations([]);
      setLoading(false);
      return;
    }

    if (!custodyError && !balanceError) {
      setCustodies((custodyRows ?? []) as Custody[]);
      setAllocations(
        (balanceRows ?? []).map((row) => ({
          custody_id: row.custody_id as string,
          wallet_id: row.wallet_id as string,
          amount_remaining: Number(row.amount_remaining),
        })),
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const options: CustodyFundingOption[] = useMemo(
    () =>
      buildCustodyFundingOptions({
        walletId,
        custodies,
        allocations,
      }),
    [allocations, custodies, walletId],
  );

  return { options, allocations, loading, reload };
}
