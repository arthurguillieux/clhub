"use client";

import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteLogEntryAction } from "./actions";

export function DeleteLogEntryButton({ entryId, itemSlug, issue }: { entryId: string; itemSlug: string; issue: boolean }) {
  return (
    <ConfirmDeleteButton
      quiet
      question={issue ? "Supprimer ce signalement ?" : "Supprimer cette ligne d'entretien ?"}
      confirmLabel={issue ? "Supprimer le signalement" : "Supprimer la ligne"}
      onConfirm={() => deleteLogEntryAction(entryId, itemSlug)}
    />
  );
}
