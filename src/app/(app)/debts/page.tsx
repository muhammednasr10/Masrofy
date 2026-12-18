"use client";

import DebtFormModal from "@/components/debts/DebtFormModal";
import DebtPaymentModal from "@/components/debts/DebtPaymentModal";
import DebtsTable from "@/components/debts/DebtsTable";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useDebtsPage } from "@/hooks/useDebtsPage";
import { formatCurrency } from "@/lib/utils/format";
import { FormEvent } from "react";

export default function DebtsPage() {
  const t = useTranslations();
  const page = useDebtsPage();

  if (page.loading) {
    return <PageLoading label={t("debts.loading")} />;
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void page.handleSave();
  }

  return (
    <div data-tour="debts-heading" className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl bg-rose-600 p-5 text-white shadow-sm">
          <p className="text-sm text-rose-100">{t("debts.iOwe")}</p>
          <p className="mt-2 text-3xl font-semibold">{formatCurrency(page.summary.iOwe, page.currency)}</p>
        </div>
        <div className="rounded-3xl bg-emerald-600 p-5 text-white shadow-sm">
          <p className="text-sm text-emerald-100">{t("debts.owedToMe")}</p>
          <p className="mt-2 text-3xl font-semibold">{formatCurrency(page.summary.owedToMe, page.currency)}</p>
        </div>
      </section>

      <FeedbackBanner error={page.error} message={page.message} />

      <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{t("debts.title")}</h1>
            <p className="mt-1 text-sm text-slate-500">{t("debts.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={page.openCreate}
            className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
          >
            {t("debts.add")}
          </button>
        </div>
        <div className="mt-5">
          <DebtsTable
            rows={page.rows}
            categories={page.categories}
            currency={page.currency}
            onEdit={page.openEdit}
            onPayment={page.setPaymentDebt}
            onDelete={(debtId) => void page.handleDelete(debtId)}
          />
        </div>
      </section>

      {page.form ? (
        <DebtFormModal
          title={page.editingId ? t("debts.editTitle") : t("debts.newTitle")}
          form={page.form}
          categories={page.categories}
          wallets={page.wallets}
          submitting={page.submitting}
          onChange={page.setForm}
          onSubmit={handleSave}
          onClose={page.closeForm}
        />
      ) : null}

      {page.paymentDebt ? (
        <DebtPaymentModal
          debt={page.paymentDebt}
          currency={page.currency}
          submitting={page.submitting}
          onSubmit={(amount, paidOn) => void page.handlePayment(amount, paidOn)}
          onClose={() => page.setPaymentDebt(null)}
        />
      ) : null}
    </div>
  );
}
