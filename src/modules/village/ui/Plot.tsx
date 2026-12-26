"use client";

import { useState } from "react";
import { Button, LinkButton } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { raiseHouseAction } from "../actions";
import { householdLabel } from "../domain/homes";
import type { VillageData, VillageHome } from "../types";
import { patchVillage, reloadVillage, type loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

/** Kept, then shown: the house of this home stands from now on. */
export async function raise(home: string, me: string, engine: Engine | null): Promise<boolean> {
  if (!(await raiseHouseAction().then(() => true, () => false))) {
    toast("La magie n'a pas pris. Vérifie ta connexion, puis réessaie.");
    return false;
  }
  const show = () => {
    patchVillage((d) => ({ ...d, homes: d.homes.map((h) => (h.id === home ? { ...h, up: true } : h)), people: d.people.map((p) => (p.id === me ? { ...p, came: true } : p)) }));
    void reloadVillage(); // the welcome chest is at the door now
  };
  if (engine) await engine.conjure(show);
  else show();
  return true;
}

/** My plot, still empty: the first thing to do in the village. */
export function RaiseBody({ onRaise }: { onRaise: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="overflow-y-auto px-5 pt-5 pb-6 text-center">
      <h2 className="px-10 font-display text-2xl font-extrabold text-balance">Ce terrain est à toi</h2>
      <p className="mx-auto mt-2 max-w-[34ch] text-balance text-muted">On te l&apos;a gardé. Il ne lui manque que ta maison.</p>
      <Button
        className="mt-5 min-h-13 px-6 text-base"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void onRaise().finally(() => setBusy(false));
        }}
      >
        <span aria-hidden="true">✨</span> Faire apparaître ma maison
      </Button>
    </div>
  );
}
/** It stands: what one does next. */
export function RaisedBody({ onEnter, onLook }: { onEnter: () => void; onLook: () => void }) {
  return (
    <div className="overflow-y-auto px-5 pt-5 pb-6 text-center">
      <h2 className="px-10 font-display text-2xl font-extrabold">Te voilà chez toi !</h2>
      <p className="mx-auto mt-2 max-w-[34ch] text-balance text-muted">Tout le club voit maintenant ta maison. Un coffre de bienvenue t&apos;attend devant la porte.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button onClick={onEnter}>Entrer chez moi</Button>
        <Button variant="ghost" onClick={onLook}>
          Créer mon avatar
        </Button>
      </div>
    </div>
  );
}
/** Someone else's, who hasn't come yet. */
export function WaitingBody({ home, data, onWave }: { home: VillageHome; data: VillageData; onWave: (who: string) => void }) {
  const those = home.members.map((id) => ({ id, name: data.people.find((p) => p.id === id)?.name ?? "un membre" }));
  return (
    <div className="overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="pr-10 font-display text-xl font-extrabold break-words">Terrain réservé : {householdLabel(those.map((t) => t.name))}</h2>
      <p className="mt-2 text-sm text-muted">On attend encore la première visite. La maison apparaîtra ce jour-là.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {those.map((t) => (
          <span key={t.id} className="flex flex-wrap gap-2">
            <Button onClick={() => onWave(t.id)}>
              <span aria-hidden="true">👋</span> Faire coucou à {t.name}
            </Button>
            <LinkButton variant="ghost" href={`/membres/${t.id}`}>
              Voir sa fiche
            </LinkButton>
          </span>
        ))}
      </div>
    </div>
  );
}
