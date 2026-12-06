"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { restoreItemAction, retireItemAction } from "./actions";

/** « Retirer de la Prêtothèque » (history kept; refused while it is out on loan), or putting it back. */
export function RetireItemButton({ itemId, itemSlug, name, retired }: { itemId: string; itemSlug: string; name: string; retired: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (retired) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await restoreItemAction(itemId, itemSlug);
            if (r.ok) toast(`« ${name} » est de retour dans la Prêtothèque`);
            else setError(r.message);
            router.refresh();
          })
        }
        className="min-h-11 text-sm font-semibold text-primary underline underline-offset-2 disabled:opacity-60"
      >
        Remettre dans la Prêtothèque
      </button>
    );
  }
  return (
    <span className="flex flex-col gap-1">
      <ConfirmDeleteButton
        question={`Retirer « ${name} » de la Prêtothèque ? Les réservations à venir seront annulées et leurs auteurs prévenus. Tu pourras le remettre.`}
        confirmLabel="Retirer de la Prêtothèque"
        keepLabel="Le laisser"
        pendingLabel="Retrait…"
        triggerLabel="Retirer de la Prêtothèque"
        onConfirm={async () => {
          const r = await retireItemAction(itemId, itemSlug);
          if (r.ok) {
            toast(`« ${name} » retiré de la Prêtothèque`);
            router.refresh();
          } else setError(r.message);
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
