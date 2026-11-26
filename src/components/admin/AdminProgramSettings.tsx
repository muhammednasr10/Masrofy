"use client";

import AdminDefaultsPanel from "@/components/admin/AdminDefaultsPanel";
import AdminPricingPanel from "@/components/admin/AdminPricingPanel";
import AdminSubscribersPanel from "@/components/admin/AdminSubscribersPanel";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAdminProgramPage, type AdminProgramTab } from "@/hooks/useAdminProgramPage";

export default function AdminProgramSettings() {
  const t = useTranslations();
  const page = useAdminProgramPage();

  if (page.loading) {
    return <p className="text-sm text-slate-500">{t("common.loading")}</p>;
  }

  if (page.forbidden) {
    return null;
  }

  const tabs: Array<{ id: AdminProgramTab; label: string }> = [
    { id: "subscribers", label: t("admin.tabSubscribers") },
    { id: "pricing", label: t("admin.tabPricing") },
    { id: "defaults", label: t("admin.tabDefaults") },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-amber-100 bg-amber-50/50 p-5">
        <h1 className="text-xl font-semibold text-slate-900">{t("admin.settingsTitle")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("admin.settingsDesc")}</p>
      </section>

      <div className="x-scroll flex max-w-full gap-2 pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              page.setActiveTab(tab.id);
              page.clearFeedback();
            }}
            className={`shrink-0 rounded-2xl px-4 py-2.5 text-sm font-medium transition ${
              page.activeTab === tab.id
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {page.activeTab === "subscribers" ? (
        <AdminSubscribersPanel
          profiles={page.profiles}
          query={page.subscriberQuery}
          onQueryChange={page.setSubscriberQuery}
          actingId={page.actingId}
          error={page.error}
          message={page.message}
          onSave={async (input) => page.saveSubscriber(input)}
          onDelete={(userId) => void page.deleteSubscriber(userId)}
        />
      ) : null}

      {page.activeTab === "pricing" ? (
        <AdminPricingPanel
          monthlyPrice={page.pricing.monthlyPrice}
          currency={page.pricing.currency}
          saving={page.actingId === "pricing"}
          error={page.error}
          message={page.message}
          onSave={(monthlyPrice) => page.savePricing(monthlyPrice)}
        />
      ) : null}

      {page.activeTab === "defaults" ? (
        <AdminDefaultsPanel
          suggestions={page.suggestions}
          catalog={page.catalog}
          error={page.error}
          actingId={page.actingId}
          onReview={(id, approve, edits) => void page.review(id, approve, edits)}
          onReviewMany={(ids, approve) => void page.reviewMany(ids, approve)}
          onSaveEdits={(id, edits) => void page.saveEdits(id, edits)}
        />
      ) : null}
    </div>
  );
}
