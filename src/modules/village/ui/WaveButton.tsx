"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { waveAction } from "../actions";
import { UNSENT, waved } from "./waved";

/** « Coucou ! » from someone's page: also to those who have no house in the village. */
export function WaveButton({ to, name }: { to: string; name: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void waveAction(to)
          .then((r) => toast(waved(r, name)), () => toast(UNSENT))
          .finally(() => setBusy(false));
      }}
    >
      <span aria-hidden="true">👋</span> Faire coucou
    </Button>
  );
}
