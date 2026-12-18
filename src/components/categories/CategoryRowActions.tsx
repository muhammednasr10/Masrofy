"use client";

import IconActionButton from "@/components/ui/IconActionButton";
import { useTranslations } from "@/components/i18n/LocaleProvider";

type CategoryRowActionsProps = {
  onAddSub: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function CategoryRowActions({
  onAddSub,
  onEdit,
  onDelete,
}: CategoryRowActionsProps) {
  const t = useTranslations();

  return (
    <div className="flex items-center gap-1">
      <IconActionButton
        icon="➕"
        label={t("categories.addSub")}
        onClick={onAddSub}
        tone="emerald"
      />
      <IconActionButton icon="✏️" label={t("common.edit")} onClick={onEdit} tone="slate" />
      <IconActionButton icon="🗑️" label={t("common.delete")} onClick={onDelete} tone="red" />
    </div>
  );
}