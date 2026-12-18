import { relationshipOptions } from "@/lib/constants/friendship-options";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import ModalShell from "@/components/ui/ModalShell";
import type { RelationshipType } from "@/lib/types/database";

type FriendInviteFormProps = {
  open: boolean;
  inviteEmail: string;
  relationshipType: RelationshipType;
  shareMyActivity: boolean;
  submitting: boolean;
  onInviteEmailChange: (value: string) => void;
  onRelationshipTypeChange: (value: RelationshipType) => void;
  onShareMyActivityChange: (value: boolean) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
};

export default function FriendInviteForm({
  open,
  inviteEmail,
  relationshipType,
  shareMyActivity,
  submitting,
  onInviteEmailChange,
  onRelationshipTypeChange,
  onShareMyActivityChange,
  onSubmit,
  onClose,
}: FriendInviteFormProps) {
  const t = useTranslations();

  if (!open) {
    return null;
  }

  return (
    <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-lg">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("friends.inviteTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("friends.inviteDesc")}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          {t("friends.close")}
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("friends.email")}</span>
          <input
            type="email"
            required
            value={inviteEmail}
            onChange={(event) => onInviteEmailChange(event.target.value)}
            placeholder="example@email.com"
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("friends.relationshipType")}</span>
          <select
            value={relationshipType}
            onChange={(event) =>
              onRelationshipTypeChange(event.target.value as RelationshipType)
            }
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          >
            {relationshipOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3">
          <input
            type="checkbox"
            checked={shareMyActivity}
            onChange={(event) => onShareMyActivityChange(event.target.checked)}
          />
          <span className="text-sm text-slate-700">{t("friends.shareCheckbox")}</span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {submitting ? t("friends.sending") : t("friends.sendInvite")}
        </button>
      </form>
    </ModalShell>
  );
}
