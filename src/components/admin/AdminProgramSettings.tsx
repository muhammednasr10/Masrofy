"use client";

import AdminAddonPacksPanel from "@/components/admin/AdminAddonPacksPanel";
import AdminAddonReceiptsPanel from "@/components/admin/AdminAddonReceiptsPanel";
import AdminAddonRequestsPanel from "@/components/admin/AdminAddonRequestsPanel";
import AdminAddonsPanel from "@/components/admin/AdminAddonsPanel";
import AdminAddonUsagePanel from "@/components/admin/AdminAddonUsagePanel";
import AdminDefaultsPanel from "@/components/admin/AdminDefaultsPanel";
import AdminPricingPanel from "@/components/admin/AdminPricingPanel";
import AdminSubscribersPanel from "@/components/admin/AdminSubscribersPanel";
import AdminSupportPanel from "@/components/admin/AdminSupportPanel";
import AddonPackCompareMatrix from "@/components/subscriptions/AddonPackCompareMatrix";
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

  const pendingCount = page.requests.filter((row) => row.status === "pending").length;

  const tabs: Array<{ id: AdminProgramTab; label: string }> = [
    { id: "subscribers", label: t("admin.tabSubscribers") },
    { id: "pricing", label: t("admin.tabPricing") },
    {
      id: "requests",
      label:
        pendingCount > 0
          ? t("admin.tabRequestsCount", { count: String(pendingCount) })
          : t("admin.tabRequests"),
    },
    { id: "defaults", label: t("admin.tabDefaults") },
    { id: "support", label: t("admin.tabSupport") },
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
          addons={page.addons}
          onSave={async (input) => page.saveSubscriber(input)}
          onDelete={(userId) => void page.deleteSubscriber(userId)}
          onSetProfileAddon={(input) => page.setProfileAddon(input)}
        />
      ) : null}

      {page.activeTab === "pricing" ? (
        <div className="space-y-6">
          <AdminPricingPanel
            monthlyPrice={page.pricing.monthlyPrice}
            annualDiscountPercent={page.pricing.annualDiscountPercent}
            currency={page.pricing.currency}
            saving={page.actingId === "pricing"}
            error={page.error}
            message={page.message}
            onSave={(input) => page.savePricing(input)}
          />
          <AdminAddonsPanel
            addons={page.addons}
            currency={page.pricing.currency}
            actingId={page.actingId}
            error={page.error}
            message={page.message}
            onSave={(input) => page.saveAddon(input)}
          />
          <AdminAddonPacksPanel
            packs={page.packs}
            currency={page.pricing.currency}
            actingId={page.actingId}
            error={page.error}
            message={page.message}
            onSave={(input) => page.savePack(input)}
          />
          {page.packs.some((pack) => pack.is_active) ? (
            <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
              <AddonPackCompareMatrix
                addons={page.addons}
                packs={page.packs}
                currency={page.pricing.currency}
              />
            </section>
          ) : null}
          <AdminAddonUsagePanel summaries={page.usageSummaries} addons={page.addons} />
        </div>
      ) : null}

      {page.activeTab === "requests" ? (
        <div className="space-y-6">
          <AdminAddonRequestsPanel
            requests={page.requests}
            addons={page.addons}
            packs={page.packs}
            actingId={page.actingId}
            error={page.error}
            message={page.message}
            onResolve={(input) => page.resolveRequest(input)}
          />
          <AdminAddonReceiptsPanel
            receipts={page.receipts}
            addons={page.addons}
            packs={page.packs}
          />
        </div>
      ) : null}

      {page.activeTab === "defaults" ? (
        <AdminDefaultsPanel
          suggestions={page.suggestions}
          catalog={page.catalog}
          error={page.error}
          actingId={page.actingId}
          onReview={(id, approve, edits) => void page.review(id, approve, edits)}
          onReviewMany={(ids, approve) => void page.reviewMany(ids, approve)}
          onSaveEdits={(id, edits) => page.saveEdits(id, edits)}
        />
      ) : null}

      {page.activeTab === "support" ? (
        <AdminSupportPanel
          contact={page.supportContact}
          saving={page.actingId === "support"}
          error={page.error}
          message={page.message}
          onSave={(contact) => page.saveSupportContact(contact)}
        />
      ) : null}
    </div>
  );
}
