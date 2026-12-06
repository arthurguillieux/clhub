"use client";

import { useState } from "react";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteItemAction } from "./actions";

/** A thing added by mistake, never lent: gone for good. */
export function DeleteOwnItemButton({ itemId, name }: { itemId: string; name: string }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex flex-col gap-1">
      <ConfirmDeleteButton
        triggerLabel="Supprimer définitivement"
        question={`Supprimer « ${name} », ses photos et ses commentaires ? C'est définitif.`}
        confirmLabel="Supprimer l'objet"
        keepLabel="Garder l'objet"
        onConfirm={async () => setError((await deleteItemAction(itemId)).message)}
      />
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </span>
  );
}
