import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { Wallet } from "@/lib/types/database";
import type { FriendWallet } from "@/lib/friends/types";
import WalletSelect from "@/components/wallets/WalletSelect";

type FriendTransferFormProps = {
  myWallets: Wallet[];
  friendWallets: FriendWallet[];
  senderWalletId: string;
  receiverWalletId: string;
  transferAmount: string;
  transferNote: string;
  submitting: boolean;
  onSenderWalletChange: (value: string) => void;
  onReceiverWalletChange: (value: string) => void;
  onTransferAmountChange: (value: string) => void;
  onTransferNoteChange: (value: string) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
};

export default function FriendTransferForm({
  myWallets,
  friendWallets,
  senderWalletId,
  receiverWalletId,
  transferAmount,
  transferNote,
  submitting,
  onSenderWalletChange,
  onReceiverWalletChange,
  onTransferAmountChange,
  onTransferNoteChange,
  onSubmit,
}: FriendTransferFormProps) {
  const t = useTranslations();

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{t("friends.transferTitle")}</h3>
      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("friends.fromWallet")}</span>
          <WalletSelect
            wallets={myWallets}
            value={senderWalletId}
            onChange={onSenderWalletChange}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("friends.toWallet")}</span>
          <select
            value={receiverWalletId}
            onChange={(event) => onReceiverWalletChange(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          >
            {friendWallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.icon} {wallet.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("friends.amount")}</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={transferAmount}
            onChange={(event) => onTransferAmountChange(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("friends.note")}</span>
          <input
            type="text"
            value={transferNote}
            onChange={(event) => onTransferNoteChange(event.target.value)}
            placeholder={t("friends.notePlaceholder")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <button
          type="submit"
          disabled={submitting || !receiverWalletId}
          className="w-full rounded-2xl bg-emerald-600 px-4 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {submitting ? t("friends.transferring") : t("friends.sendTransfer")}
        </button>
      </form>
    </section>
  );
}
