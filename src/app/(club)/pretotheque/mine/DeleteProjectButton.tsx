"use client";

import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteProjectAction } from "./actions";

export function DeleteProjectButton({ projectId, name }: { projectId: string; name: string }) {
  return (
    <ConfirmDeleteButton
      quiet
      question={`Supprimer le chantier « ${name} » ? Les prêts demandés restent dans « Mes emprunts ».`}
      confirmLabel="Supprimer le chantier"
      keepLabel="Garder le chantier"
      onConfirm={() => deleteProjectAction(projectId)}
    />
  );
}
