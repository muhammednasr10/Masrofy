"use client";

import { useEffect, useRef, useState } from "react";
import CustodyModals from "@/components/custody/CustodyModals";
import CustodySection from "@/components/custody/CustodySection";
import DependentWalletsList from "@/components/friends/DependentWalletsList";
import InternalTransfersList from "@/components/wallets/InternalTransfersList";
import ContextualTip from "@/components/ui/ContextualTip";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import WalletReconciliationHistory from "@/components/wallets/WalletReconciliationHistory";
import WalletsPageModals from "@/components/wallets/WalletsPageModals";
import WalletsSummaryCard from "@/components/wallets/WalletsSummaryCard";
import WalletsTable from "@/components/wallets/WalletsTable";
import WalletsToolbar from "@/components/wallets/WalletsToolbar";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import { useWalletsPage } from "@/hooks/useWalletsPage";
import { useWalletsView } from "@/hooks/useWalletsView";
import {
  readWalletsShowAdvanced,
  shouldShowWalletsAdvanced,
  writeWalletsShowAdvanced,
} from "@/lib/wallets/advanced-disclosure";
import { canRepayCredit } from "@/lib/wallets/credit-repay";
import { useRouter, useSearchParams } from "@/lib/router/navigation";

export default function WalletsPage() {
  const t = useTranslations();
  const page = useWalletsPage();
  const { view, changeView } = useWalletsView();
  const searchParams = useSearchParams();
  const router = useRouter();
  const openedInventoryRef = useRef(false);
  const [showAdvanced, setShowAdvanced] = useState(() => readWalletsShowAdvanced());
  const forceAdvanced =
    searchParams.get("advanced") === "1" ||
    searchParams.get("custody") === "1" ||
    Boolean(page.custodyDeficits?.length);

  useEffect(() => {
    if (page.loading || openedInventoryRef.current) {
      return;
    }
    if (searchParams.get("inventory") === "1") {
      openedInventoryRef.current = true;
      page.openInventoryModal();
      router.replace("/wallets", { scroll: false });
    }
  }, [page.loading, page.openInventoryModal, router, searchParams]);

  useEffect(() => {
    if (readWalletsShowAdvanced() || forceAdvanced) {
      setShowAdvanced(true);
    }
  }, [forceAdvanced, searchParams]);

  if (page.loading) {
    return <PageLoading label={t("wallets.loading")} />;
  }

  const advancedVisible = shouldShowWalletsAdvanced(showAdvanced, forceAdvanced);

  return (
    <div className="space-y-6">
      <WalletsSummaryCard summary={page.portfolioSummary} currency={page.currency} />
      <FeedbackBanner error={page.error} message={page.message} />
      <ContextualTip
        tipId="wallets-basics"
        title={t("tips.wallets.title")}
        body={t("tips.wallets.body")}
      />

      <WalletsToolbar
        hasReconcilableWallets={page.reconcilableWalletIds.size > 0}
        canTransfer={page.transferableWallets.length >= 2}
        canRepayCredit={canRepayCredit(page.wallets)}
        view={view}
        onViewChange={changeView}
        onOpenInventory={() => page.openInventoryModal()}
        onOpenTransfer={page.openTransferModal}
        onOpenCreditRepay={() => page.openCreditRepayModal()}
        onOpenAdd={() => page.openAddModal()}
      />

      <section
        data-tour="wallets-list"
        className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 className="text-xl font-semibold text-slate-900">{t("wallets.sectionTitle")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("wallets.sectionDesc")}</p>
        <WalletsTable
          view={view}
          rows={page.tableRows}
          wallets={page.wallets}
          transactions={page.transactions}
          monthTransactions={page.monthTransactions}
          monthStartDay={page.monthStartDay}
          investments={page.investments}
          currency={page.currency}
          custodyAllocations={page.custodyAllocations}
          reconcilableWalletIds={page.reconcilableWalletIds}
          latestReconciliations={page.latestReconciliations}
          onAddSubWallet={page.openAddModal}
          onInventoryWallet={page.openInventoryModal}
          onEditWallet={page.openEditModal}
          onDeleteWallet={page.handleDelete}
          onSetDefault={page.handleSetDefault}
        />
      </section>

      {!advancedVisible ? (
        <div data-tour="wallets-advanced" className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setShowAdvanced(true);
              writeWalletsShowAdvanced(true);
            }}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {t("wallets.showAdvanced")}
          </button>
        </div>
      ) : (
        <div data-tour="wallets-advanced" className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setShowAdvanced(false);
                writeWalletsShowAdvanced(false);
              }}
              className="rounded-2xl px-3 py-1.5 text-sm text-slate-500 transition hover:bg-slate-100"
            >
              {t("wallets.hideAdvanced")}
            </button>
          </div>

          <div data-tour="wallets-custody">
            <CustodySection
              rows={page.custodyRows}
              currency={page.currency}
              deficits={page.custodyDeficits}
              movementsByCustody={page.custodyMovementsByCustody}
              hardBlock={page.custodyHardBlock}
              onHardBlockChange={page.setCustodyHardBlock}
              cashHardBlock={page.cashHardBlock}
              onCashHardBlockChange={page.setCashHardBlock}
              onReceive={page.openCustodyReceive}
              onAllocate={page.openCustodyAllocate}
              onReturn={page.openCustodyReturn}
              onTransfer={page.openCustodyTransfer}
              onAttachDeficit={(walletId) => page.openCustodyAttach(walletId)}
              onAdjustDeficit={(walletId) => page.openCustodyAdjust(walletId)}
            />
          </div>

          {page.dependentWallets.length > 0 ? (
            <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
              <h2 className="text-xl font-semibold text-slate-900">{t("wallets.dependentTitle")}</h2>
              <p className="mt-1 text-sm text-slate-500">{t("wallets.dependentDesc")}</p>
              <div className="mt-4">
                <DependentWalletsList wallets={page.dependentWallets} currency={page.currency} />
              </div>
            </section>
          ) : null}

          <div data-tour="wallets-transfer">
            <InternalTransfersList
              transfers={page.internalTransfers}
              wallets={page.wallets}
              currency={page.currency}
            />
          </div>

          <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-slate-900">{t("wallets.reconciliationTitle")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("wallets.reconciliationDesc")}</p>
            <WalletReconciliationHistory
              reconciliations={page.reconciliations}
              currency={page.currency}
            />
          </section>
        </div>
      )}

      <WalletsPageModals
        currency={page.currency}
        wallets={page.wallets}
        transactions={page.transactions}
        investments={page.investments}
        custodyAllocations={page.custodyAllocations}
        parentWallets={page.parentWallets}
        takenInvestmentIds={page.takenInvestmentIds}
        transferableWallets={page.transferableWallets}
        addForm={page.addForm}
        editForm={page.editForm}
        editingWalletId={page.editingWalletId}
        transferForm={page.transferForm}
        showAddModal={page.showAddModal}
        showEditModal={Boolean(page.editingWalletId && page.editForm)}
        showInventoryModal={page.showInventoryModal}
        showTransferModal={page.showTransferModal}
        showCreditRepayModal={page.showCreditRepayModal}
        inventoryFocusWalletId={page.inventoryFocusWalletId}
        adding={page.adding}
        savingEdit={page.savingEdit}
        transferring={page.transferring}
        transferError={page.error}
        setAddForm={page.setAddForm}
        setEditForm={page.setEditForm}
        setTransferForm={page.setTransferForm}
        onCloseAdd={page.closeAddModal}
        onCloseEdit={page.closeEditModal}
        onCloseInventory={page.closeInventoryModal}
        onCloseTransfer={page.closeTransferModal}
        onAddSubmit={page.handleAddSubmit}
        onEditSubmit={page.handleEditSubmit}
        onTransferSubmit={page.handleTransferSubmit}
        onInventoryComplete={page.loadData}
      />

      <CustodyModals
        kind={page.custodyModalKind}
        form={page.custodyForm}
        wallets={page.transferableWallets}
        openRows={page.custodyOpenRows}
        recentExpenses={page.custodyRecentExpenses}
        submitting={page.custodySubmitting}
        error={page.error}
        onChange={page.setCustodyForm}
        onSubmit={() => void page.handleCustodySubmit()}
        onClose={page.closeCustodyModal}
      />
    </div>
  );
}
