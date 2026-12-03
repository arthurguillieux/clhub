"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { broadcastListingAction } from "../actions";

/** « Prévenir tout le monde » : once per listing, then it says when it went. */
export function BroadcastButton({ listingId, sentAt }: { listingId: string; sentAt: Date | null }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState<number | null>(null);

  if (sentAt || done !== null) {
    return (
      <p className="text-sm text-muted">
        📣 Tout le club a été prévenu{done !== null ? ` (${done} membre${done > 1 ? "s" : ""})` : ""}.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="ghost" disabled={pending} onClick={() => start(async () => setDone((await broadcastListingAction(listingId)).count))}>
        {pending ? "Envoi…" : "📣 Prévenir tout le monde"}
      </Button>
      <span className="text-xs text-muted">Une notification à tous les membres, une seule fois.</span>
    </div>
  );
}
