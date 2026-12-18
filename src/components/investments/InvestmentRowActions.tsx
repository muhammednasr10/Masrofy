import IconActionButton from "@/components/ui/IconActionButton";
import type { InvestmentRowHandlers } from "@/components/investments/investment-row";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { Investment } from "@/lib/types/database";

export default function InvestmentRowActions({
  investment,
  onEditInvestment,
  onLogProfit,
  onUpdateValue,
  onViewHistory,
  onDeleteInvestment,
}: {
  investment: Investment;
} & InvestmentRowHandlers) {
  const t = useTranslations();

  return (
    <div className="flex items-center gap-1">
      <IconActionButton
        icon="🕘"
        label={t("investments.historyLabel")}
        onClick={() => onViewHistory(investment)}
        tone="slate"
      />
      {!investment.is_fixed_return ? (
        <>
          <IconActionButton
            icon="📈"
            label={t("investments.updateValueLabel")}
            onClick={() => onUpdateValue(investment)}
            tone="slate"
          />
          <IconActionButton
            icon="💰"
            label={t("investments.logProfitLabel")}
            onClick={() => onLogProfit(investment)}
            tone="slate"
          />
        </>
      ) : null}
      <IconActionButton
        icon="✏️"
        label={t("common.edit")}
        onClick={() => onEditInvestment(investment)}
        tone="slate"
      />
      <IconActionButton
        icon="🗑️"
        label={t("common.delete")}
        onClick={() => onDeleteInvestment(investment.id)}
        tone="red"
      />
    </div>
  );
}
