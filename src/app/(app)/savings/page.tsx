"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import SavingsContributionModal from "@/components/savings/SavingsContributionModal";
import SavingsGoalFormModal from "@/components/savings/SavingsGoalFormModal";
import SavingsGoalsList from "@/components/savings/SavingsGoalsList";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useSavingsGoalsPage } from "@/hooks/useSavingsGoalsPage";
import { formatCurrency } from "@/lib/utils/format";

export default function SavingsGoalsPage() {
  const t = useTranslations();
  const {
    loading,
    currency,
    goals,
    summary,
    addForm,
    editForm,
    editingGoalId,
    contributionGoal,
    showAddModal,
    submitting,
    error,
    message,
    setAddForm,
    setEditForm,
    setContributionGoal,
    openAddModal,
    closeAddModal,
    openEditModal,
    closeEditModal,
    handleAddSubmit,
    handleEditSubmit,
    handleContribution,
    handleDelete,
  } = useSavingsGoalsPage();

  if (loading) {
    return <PageLoading label={t("savings.loading")} />;
  }

  return (
    <div data-tour="savings-heading" className="space-y-6">
      <section className="rounded-3xl border border-white bg-gradient-to-br from-teal-600 to-emerald-700 p-5 text-white shadow-sm sm:p-6">
        <p className="text-sm text-emerald-100">{t("savings.eyebrow")}</p>
        <p className="mt-2 text-3xl font-semibold">
          {formatCurrency(summary.totalSaved, currency)}
        </p>
        <p className="mt-2 text-sm text-emerald-100">
          {t("savings.summaryLine", {
            active: summary.activeCount,
            progress: summary.overallProgress,
            total: formatCurrency(summary.totalTarget, currency),
          })}
        </p>
      </section>

      <FeedbackBanner error={error} message={message} />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={openAddModal}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
        >
          {t("savings.add")}
        </button>
      </div>

      <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold text-slate-900">{t("savings.listTitle")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("savings.listSubtitle")}</p>
        <SavingsGoalsList
          goals={goals}
          currency={currency}
          onEdit={openEditModal}
          onAddContribution={setContributionGoal}
          onDelete={handleDelete}
        />
      </section>

      {showAddModal ? (
        <SavingsGoalFormModal
          title={t("savings.newTitle")}
          form={addForm}
          submitting={submitting}
          onChange={setAddForm}
          onSubmit={handleAddSubmit}
          onClose={closeAddModal}
        />
      ) : null}

      {editingGoalId && editForm ? (
        <SavingsGoalFormModal
          title={t("savings.editTitle")}
          form={editForm}
          submitting={submitting}
          onChange={setEditForm}
          onSubmit={handleEditSubmit}
          onClose={closeEditModal}
        />
      ) : null}

      {contributionGoal ? (
        <SavingsContributionModal
          goal={contributionGoal}
          submitting={submitting}
          onSubmit={handleContribution}
          onClose={() => setContributionGoal(null)}
        />
      ) : null}
    </div>
  );
}
