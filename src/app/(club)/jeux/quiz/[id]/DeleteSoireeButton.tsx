"use client";

import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteSoireeAction } from "../actions";

export function DeleteSoireeButton({ soireeId }: { soireeId: string }) {
  return <ConfirmDeleteButton quiet question="Supprimer les résultats de cette soirée ?" confirmLabel="Supprimer les résultats" keepLabel="Garder les résultats" onConfirm={() => deleteSoireeAction(soireeId)} />;
}
