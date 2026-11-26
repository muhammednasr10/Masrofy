import { relationshipOptions } from "@/lib/constants/friendship-options";
import ModalShell from "@/components/ui/ModalShell";

type RelationshipType = (typeof relationshipOptions)[number]["value"];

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
  if (!open) {
    return null;
  }

  return (
    <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-lg">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">إضافة علاقة جديدة</h2>
          <p className="mt-1 text-sm text-slate-500">
            ابعت طلب اتصال بالبريد. التشيك بوكس بس اللي بيسمح بمتابعة الملخص والمصروفات والمعاملات.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          إغلاق
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">البريد الإلكتروني</span>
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
          <span className="text-sm font-medium text-slate-700">نوع العلاقة</span>
          <select
            value={relationshipType}
            onChange={(event) =>
              onRelationshipTypeChange(event.target.value as RelationshipType)
            }
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          >
            {relationshipOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
          <span className="text-sm text-slate-700">
            اسمح له يشوف ملخص حسابي ومصروفاتي ومعاملاتي
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {submitting ? "جاري الإرسال..." : "إرسال طلب اتصال"}
        </button>
      </form>
    </ModalShell>
  );
}
