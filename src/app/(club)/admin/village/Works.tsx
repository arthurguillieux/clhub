"use client";

import { useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { leadWorksAction } from "./actions";

/** Who walks past the « en construction » signs: `name`, or nobody yet. */
export function Works({ name, mine }: { name: string | null; mine: boolean }) {
  const [pending, start] = useTransition();
  const lead = (yes: boolean) =>
    start(async () => {
      const done = await leadWorksAction(yes).catch(() => null);
      toast(done ? (yes ? "Les panneaux te laissent passer" : "Les panneaux ne laissent plus passer personne") : done === false ? "Quelqu'un d'autre les passe déjà." : "Le réglage n'a pas pu être changé. Réessaie.");
    });
  if (name && !mine) return <p className="mt-3 text-sm">En ce moment, c&apos;est {name}.</p>;
  return (
    <Button className="mt-3" variant={mine ? "ghost" : undefined} disabled={pending} onClick={() => lead(!mine)}>
      {mine ? "Ne plus passer les panneaux" : "Passer les panneaux « en construction »"}
    </Button>
  );
}
