import TransactionMetaIcon from "@/components/expenses/TransactionMetaIcon";
import IconActionButton from "@/components/ui/IconActionButton";

export default function TransactionRowActions({
  canEdit,
  canDelete,
  hasNote,
  note,
  hasAttachment,
  attachmentUrl,
  noteLabel,
  attachmentLabel,
  editLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  canEdit: boolean;
  canDelete: boolean;
  hasNote: boolean;
  note: string | null;
  hasAttachment: boolean;
  attachmentUrl?: string;
  noteLabel: string;
  attachmentLabel: string;
  editLabel: string;
  deleteLabel: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="inline-flex flex-nowrap items-center justify-end gap-1">
      <TransactionMetaIcon icon="📝" label={noteLabel} active={hasNote} detail={note} />
      <TransactionMetaIcon
        icon="📎"
        label={attachmentLabel}
        active={hasAttachment}
        href={attachmentUrl}
      />
      {canEdit ? (
        <IconActionButton icon="✏️" label={editLabel} onClick={onEdit} tone="slate" />
      ) : (
        <span className="inline-block h-8 w-8 shrink-0" aria-hidden />
      )}
      {canDelete ? (
        <IconActionButton icon="🗑️" label={deleteLabel} onClick={onDelete} tone="red" />
      ) : (
        <span className="inline-block h-8 w-8 shrink-0" aria-hidden />
      )}
    </div>
  );
}