import { useTranslations } from "@/components/i18n/LocaleProvider";
import { formatCurrency } from "@/lib/utils/format";

export default function PlanWealthForecast({
  monthStart,
  expectedMonthEnd,
  expectedYearEnd,
  monthsLeftInYear,
  planYear,
  yearForecastSource,
  currency,
}: {
  monthStart: number;
  expectedMonthEnd: number;
  expectedYearEnd: number | null;
  monthsLeftInYear: number;
  planYear: number;
  yearForecastSource: "horizon" | "annual" | null;
  currency: string;
}) {
  const t = useTranslations();

  return (
    <section className="grid gap-4 rounded-3xl border border-white bg-white p-6 shadow-sm lg:grid-cols-3">
      <ForecastLine label={t("plan.wealthMonthStart")} amount={monthStart} currency={currency} />
      <ForecastLine
        label={t("plan.wealthExpectedMonthEnd")}
        amount={expectedMonthEnd}
        currency={currency}
      />
      <div>
        <p className="text-sm text-slate-500">{t("plan.wealthExpectedYearEnd")}</p>
        {expectedYearEnd == null ? (
          <p className="mt-1 text-sm font-medium text-slate-700">
            {yearForecastSource === "annual"
              ? t("plan.wealthNoAnnualTemplate", { year: String(planYear) })
              : t("plan.wealthNoHorizonCover")}
          </p>
        ) : (
          <>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {formatCurrency(expectedYearEnd, currency)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {yearForecastSource === "horizon"
                ? t("plan.wealthHorizonToYearEnd")
                : t("plan.wealthFromAnnualMonths", {
                    count: String(monthsLeftInYear),
                    year: String(planYear),
                  })}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function ForecastLine({
  label,
  amount,
  currency,
}: {
  label: string;
  amount: number;
  currency: string;
}) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-900">{formatCurrency(amount, currency)}</p>
    </div>
  );
}
