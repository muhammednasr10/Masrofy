"use client";

import { useEffect, useState } from "react";
import {
  goldCostFromGrams,
  goldUnitLabel,
  type GoldPriceQuote,
} from "@/lib/investments/gold-price";
import type { InvestmentFormState } from "@/lib/investments/form";
import { patchInvestmentForm as patchForm } from "@/lib/investments/form";

export function useInvestmentGoldQuote(
  form: InvestmentFormState,
  onChange: (next: InvestmentFormState) => void,
  isGold: boolean,
) {
  const [goldQuote, setGoldQuote] = useState<GoldPriceQuote | null>(null);
  const [goldPriceLoading, setGoldPriceLoading] = useState(false);
  const [goldPriceError, setGoldPriceError] = useState<string | null>(null);

  useEffect(() => {
    if (!isGold) {
      return;
    }

    const controller = new AbortController();
    setGoldPriceLoading(true);
    setGoldPriceError(null);

    void (async () => {
      try {
        const response = await fetch("/api/gold-price", { signal: controller.signal });
        const payload = (await response.json()) as { quote?: GoldPriceQuote; error?: string };

        if (!response.ok || !payload.quote) {
          throw new Error(payload.error ?? "investments.errGoldPrice");
        }

        if (!controller.signal.aborted) {
          setGoldQuote(payload.quote);
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setGoldQuote(null);
        setGoldPriceError(error instanceof Error ? error.message : "investments.errGoldPrice");
      } finally {
        if (!controller.signal.aborted) {
          setGoldPriceLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [isGold]);

  useEffect(() => {
    if (!isGold || !goldQuote) {
      return;
    }

    const grams = Number(form.quantity);
    const price = goldQuote.prices[form.goldKarat];
    const nextCost = goldCostFromGrams(grams, price);

    if (nextCost <= 0) {
      return;
    }

    const nextCostText = String(nextCost);
    const nextUnit = goldUnitLabel(form.goldKarat);

    if (nextCostText === form.costBasis && form.unitLabel === nextUnit) {
      return;
    }

    onChange(
      patchForm(form, {
        costBasis: nextCostText,
        unitLabel: nextUnit,
      }),
    );
    // Recalculate once when the live quote arrives or karat/grams change.
  }, [form.goldKarat, form.quantity, goldQuote, isGold]);

  function applyGoldFields(patch: Partial<InvestmentFormState>) {
    const next = patchForm(form, {
      ...patch,
      investmentType: "gold",
      isFixedReturn: false,
      unitLabel: goldUnitLabel(patch.goldKarat ?? form.goldKarat),
    });

    if (goldQuote) {
      const grams = Number(next.quantity);
      const price = goldQuote.prices[next.goldKarat];
      const nextCost = goldCostFromGrams(grams, price);
      if (nextCost > 0) {
        next.costBasis = String(nextCost);
      }
    }

    onChange(next);
  }

  return {
    goldQuote,
    goldPriceLoading,
    goldPriceError,
    applyGoldFields,
  };
}
