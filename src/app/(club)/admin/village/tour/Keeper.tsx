"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { keepEastAction, saveEastAction } from "./actions";

export function BecomeKeeper() {
  const [pending, start] = useTransition();
  return (
    <div className="mt-6">
      <p className="text-sm">La tour n&apos;a pas encore de gardien. Le premier qui touche ce bouton le devient : lui seul écrit la plaque, et choisit à qui la tour s&apos;ouvre.</p>
      <Button className="mt-4" disabled={pending} onClick={() => start(() => keepEastAction())}>
        Devenir le gardien de la tour
      </Button>
    </div>
  );
}

/** Who sees the tower besides its keeper, and what is written by its gate. */
export function Keeper({ initial, members }: { initial: { guests: string[]; open: boolean; plaque: string }; members: { id: string; name: string }[] }) {
  const [guests, setGuests] = useState(initial.guests);
  const [open, setOpen] = useState(initial.open);
  const [plaque, setPlaque] = useState(initial.plaque);
  const [pending, start] = useTransition();
  return (
    <div className="mt-6 space-y-6">
      <label className="block">
        <span className="text-sm font-semibold">La plaque, devant la porte</span>
        <span className="mt-1 block text-sm text-muted">Pour dire de qui vient le jeu. Vide, il n&apos;y a pas de plaque.</span>
        <textarea value={plaque} maxLength={280} rows={3} onChange={(e) => setPlaque(e.target.value)} className="mt-2 w-full rounded-card border border-line bg-surface p-3 text-base" />
      </label>
      <fieldset disabled={open} className={open ? "opacity-50" : ""}>
        <legend className="text-sm font-semibold">Qui peut y aller, en plus des admins</legend>
        <ul className="mt-1 grid gap-x-5 sm:grid-cols-2">
          {members.map((m) => (
            <li key={m.id}>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" checked={guests.includes(m.id)} onChange={(e) => setGuests(e.target.checked ? [...guests, m.id] : guests.filter((id) => id !== m.id))} className="h-5 w-5 accent-primary" />
                {m.name}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} className="h-5 w-5 accent-primary" />
        <span>
          <span className="block font-semibold">Ouverte à tout le club</span>
          <span className="block text-muted">Rien n&apos;est envoyé : l&apos;aura disparaît, et la route est libre.</span>
        </span>
      </label>
      <Button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const done = await saveEastAction({ guests, open, plaque }).catch(() => false);
            toast(done ? "C'est enregistré" : "Ça n'a pas pu être enregistré. Réessaie.");
          })
        }
      >
        Enregistrer
      </Button>
    </div>
  );
}
