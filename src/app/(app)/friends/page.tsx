"use client";

import FriendActivitySummary from "@/components/friends/FriendActivitySummary";
import FriendInviteForm from "@/components/friends/FriendInviteForm";
import FriendTransferForm from "@/components/friends/FriendTransferForm";
import FriendsTable from "@/components/friends/FriendsTable";
import RecentTransfersList from "@/components/friends/RecentTransfersList";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import PageLoading from "@/components/ui/PageLoading";
import { useFriendsPage } from "@/hooks/useFriendsPage";

export default function FriendsPage() {
  const t = useTranslations();
  const friends = useFriendsPage();

  if (friends.loading) {
    return <PageLoading label={t("friends.loading")} />;
  }

  return (
    <div data-tour="friends-heading" className="space-y-6">
      <FeedbackBanner error={friends.error} message={friends.message} />

      <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{t("friends.title")}</h1>
            <p className="mt-1 text-sm text-slate-500">{t("friends.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={friends.openInvite}
            className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
          >
            {t("friends.add")}
          </button>
        </div>

        <div className="mt-5">
          <FriendsTable
            friendships={friends.tableFriendships}
            currentUserId={friends.currentUserId}
            selectedFriendId={friends.selectedFriendId}
            pendingShareBack={friends.pendingShareBack}
            onSelectFriend={friends.handleSelectFriend}
            onViewActivity={friends.handleViewActivity}
            onRelationshipChange={friends.handleRelationshipChange}
            onShareChange={friends.handleShareChange}
            onPendingShareBackChange={friends.handlePendingShareBackChange}
            onRespond={friends.handleRespond}
          />
        </div>
      </section>

      {(friends.selectedFriendId || friends.friendActivity) && (
        <section className="grid gap-6 xl:grid-cols-2">
          {friends.selectedFriendId ? (
            <FriendTransferForm
              myWallets={friends.myWallets}
              friendWallets={friends.friendWallets}
              senderWalletId={friends.senderWalletId}
              receiverWalletId={friends.receiverWalletId}
              transferAmount={friends.transferAmount}
              transferNote={friends.transferNote}
              submitting={friends.submitting}
              onSenderWalletChange={friends.setSenderWalletId}
              onReceiverWalletChange={friends.setReceiverWalletId}
              onTransferAmountChange={friends.setTransferAmount}
              onTransferNoteChange={friends.setTransferNote}
              onSubmit={friends.handleTransfer}
            />
          ) : null}

          {friends.friendActivity ? (
            <FriendActivitySummary
              activity={friends.friendActivity}
              currency={friends.currency}
              myMonthExpenses={friends.myMonthExpenses}
              myMonthIncome={friends.myMonthIncome}
            />
          ) : null}
        </section>
      )}

      <RecentTransfersList
        transfers={friends.transfers}
        currentUserId={friends.currentUserId}
        currency={friends.currency}
      />

      <FriendInviteForm
        open={friends.inviteOpen}
        inviteEmail={friends.inviteEmail}
        relationshipType={friends.relationshipType}
        shareMyActivity={friends.shareMyActivity}
        submitting={friends.submitting}
        onInviteEmailChange={friends.setInviteEmail}
        onRelationshipTypeChange={friends.setRelationshipType}
        onShareMyActivityChange={friends.setShareMyActivity}
        onSubmit={friends.handleInvite}
        onClose={friends.closeInvite}
      />
    </div>
  );
}
