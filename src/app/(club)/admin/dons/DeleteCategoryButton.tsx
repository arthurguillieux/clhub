"use client";

import { useState } from "react";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteDonCategoryAction } from "./actions";

export function DeleteCategoryButton({ id, name }: { id: string; name: string }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-end gap-1">
      <ConfirmDeleteButton
        quiet
        question={`Supprimer la catégorie « ${name} » ?`}
        confirmLabel="Supprimer la catégorie"
        keepLabel="Garder la catégorie"
        onConfirm={async () => {
          const r = await deleteDonCategoryAction(id);
          setError(r.ok ? null : r.message);
        }}
      />
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}
