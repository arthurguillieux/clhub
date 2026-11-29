"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { deleteScoreSheetAction } from "../../actions";

/** Removes a sheet saved by mistake; the last one of a game takes the game out of the book. */
export function RemoveSheet({ sheetId }: { sheetId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div className="self-end">
      <ConfirmDeleteButton
        quiet
        triggerLabel="Retirer cette partie"
        question="Retirer cette partie du carnet ?"
        confirmLabel="Retirer la partie"
        keepLabel="Garder"
        pendingLabel="Retrait…"
        onConfirm={async () => {
          const result = await deleteScoreSheetAction(sheetId);
          if (!result.ok) return setError(result.error);
          if (result.gameLeft) router.refresh();
          else router.push("/jeux/points/carnet");
        }}
      />
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
