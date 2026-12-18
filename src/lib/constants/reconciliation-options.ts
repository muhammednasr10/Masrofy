import type { ReconciliationResolution } from "@/lib/types/database";

export const reconciliationResolutionOptions: Array<{
  value: ReconciliationResolution;
  labelKey: string;
  descriptionKey: string;
}> = [
  {
    value: "adjust_opening",
    labelKey: "wallets.reconAdjustOpening",
    descriptionKey: "wallets.reconAdjustOpeningDesc",
  },
  {
    value: "adjustment_tx",
    labelKey: "wallets.reconUnknownTx",
    descriptionKey: "wallets.reconUnknownTxDesc",
  },
  {
    value: "log_only",
    labelKey: "wallets.reconLogOnly",
    descriptionKey: "wallets.reconLogOnlyDesc",
  },
];

type Translate = (key: string, params?: Record<string, string>) => string;

export function getReconciliationResolutionLabel(
  resolution: ReconciliationResolution,
  t: Translate,
) {
  if (resolution === "matched") {
    return t("wallets.reconMatchedShort");
  }

  const option = reconciliationResolutionOptions.find((item) => item.value === resolution);
  return option ? t(option.labelKey) : resolution;
}
