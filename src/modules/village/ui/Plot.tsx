"use client";

import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { useTransition } from "react";
import { keepWoodAction, raiseHouseAction } from "../actions";
import { besideOf, keptByWoods, openSides, type Side } from "../domain/grove";
import { householdLabel } from "../domain/homes";
import { lotOf, nextTo, whereIs } from "../domain/lots";
import type { VillageData } from "../types";
import { reloadVillage, type loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

/** The woods of the others and mine, as plots nobody can choose. */
export const inWoods = (homes: VillageData["homes"]) => keptByWoods(homes.flatMap((h) => (h.up && h.plot !== null ? [{ lot: lotOf(h.plot), wood: h.wood }] : [])));

const ON: Record<Side, string> = { est: "À l'est", ouest: "À l'ouest", nord: "Au nord", sud: "Au sud" };
/** The plot beside my house: kept as a wood, whose trees come up to my walls, or given back. */
export function WoodBody({ data, onDone }: { data: VillageData; onDone: () => void }) {
  const [pending, start] = useTransition();
  const mine = data.homes.find((h) => h.members.includes(data.me));
  if (!mine || mine.plot === null) return null;
  const others = data.homes.filter((h) => h.up && h.plot !== null);
  const taken = [...others.map((h) => lotOf(h.plot!)), lotOf(data.park), lotOf(data.play), ...others.flatMap((h) => (h.id !== mine.id && h.wood ? [besideOf(lotOf(h.plot!), h.wood)] : []))];
  const sides = openSides(lotOf(mine.plot), taken);
  const keep = (side: Side | null) =>
    start(async () => {
      const done = await keepWoodAction(side).catch(() => "no" as const);
      if (done !== "done") toast(done === "taken" ? "Ce terrain vient d'être pris. Choisis un autre côté." : "Le bois n'a pas pu pousser. Vérifie ta connexion, puis réessaie.");
      await reloadVillage();
      if (done === "done") onDone();
    });
  return (
    <div className="overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="pr-10 font-display text-2xl font-extrabold">Notre bois</h2>
      <p className="mt-1 text-muted">Le terrain d&apos;à côté reste sans maison, et des arbres y poussent, jusque dans ton jardin, partout où il y a de la place. Rien de ton jardin ne bouge.</p>
      <div className="mt-4 grid gap-2">
        {sides.map((side) => (
          <Button key={side} variant={side === mine.wood ? "primary" : "ghost"} aria-pressed={side === mine.wood} disabled={pending || side === mine.wood} className="min-h-13 w-full" onClick={() => keep(side)}>
            {side === mine.wood ? `Le bois est ${ON[side].toLowerCase()} de chez toi` : `${ON[side]} de chez toi`}
          </Button>
        ))}
        {!sides.length && <p className="text-sm text-muted">Il n&apos;y a pas de terrain libre à côté du tien.</p>}
        {mine.wood && (
          <Button variant="ghost" disabled={pending} className="min-h-13 w-full" onClick={() => keep(null)}>
            Rendre le terrain au village
          </Button>
        )}
      </div>
    </div>
  );
}

/** Its plot is mine, then it is shown: the house of this home stands there from now on. */
export async function raise(plot: number | undefined, engine: Engine | null, move = false): Promise<boolean> {
  // What I was still changing at home is kept first.
  if (move) await reloadVillage();
  const done = await raiseHouseAction(plot, move).catch(() => null);
  if (done !== "up") {
    toast(done ? "Quelqu'un vient de s'installer là. Choisis un autre terrain." : "La magie n'a pas pris. Vérifie ta connexion, puis réessaie.");
    if (done) await reloadVillage();
    return false;
  }
  // The house, and the welcome chest at its door.
  if (engine && plot !== undefined) await engine.conjure(plot, () => void reloadVillage());
  else await reloadVillage();
  return true;
}

/** « au sud de l'Agora, à côté de Léa et Sam » */
function Place({ plot, data }: { plot: number; data: VillageData }) {
  const lot = lotOf(plot);
  const name = (id: string) => data.people.find((p) => p.id === id)?.name ?? "un membre";
  const beside = data.homes.filter((h) => h.up && h.plot !== null && nextTo(lot, lotOf(h.plot))).map((h) => householdLabel(h.members.map(name)));
  const where = whereIs(lot);
  return (
    <span className="min-w-0">
      <span className="block font-semibold">{where.charAt(0).toUpperCase() + where.slice(1)}</span>
      <span className="block text-sm text-muted">{beside.length ? `À côté de chez ${beside.slice(0, 2).join(", et de chez ")}` : "Au calme, sans voisin pour l'instant"}</span>
    </span>
  );
}

/** Where to settle: the plots that shine in the village, and the same ones in words. */
export function RaiseBody({ data, free, moving, plot, onPick, onRaise }: { data: VillageData; free: number[]; moving: boolean; plot: number | undefined; onPick: (plot: number) => void; onRaise: (plot: number) => void }) {
  return (
    <div className="flex min-h-0 flex-col">
      <div className="px-5 pt-4">
        <h2 className="pr-10 font-display text-2xl font-extrabold">{moving ? "Changer de terrain" : "Choisis ton terrain"}</h2>
        <p className="mt-1 text-muted">Touche un terrain qui brille, ou prends-le dans la liste. {moving ? "Ta maison s'y installe avec son jardin et ses meubles." : "Ta maison y apparaît tout de suite. Tu pourras changer de terrain plus tard."}</p>
      </div>
      <div role="radiogroup" aria-label="Les terrains libres" className="mt-3 min-h-0 flex-1 overflow-y-auto border-y border-line-soft px-3 py-1">
        {free.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === plot} onClick={() => onPick(n)} className={`flex min-h-13 w-full items-center gap-3 rounded-xl px-2 py-2 text-left ${n === plot ? "bg-primary/20" : "hover:bg-surface-raised"}`}>
            <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${n === plot ? "border-primary bg-primary text-primary-ink" : "border-line"}`}>
              {n === plot ? "✓" : ""}
            </span>
            <Place plot={n} data={data} />
          </button>
        ))}
      </div>
      <div className="px-5 pt-3 pb-5">
        <Button className="min-h-13 w-full px-6 text-base" disabled={plot === undefined} onClick={() => plot !== undefined && onRaise(plot)}>
          <span aria-hidden="true">✨</span> {moving ? "Installer ma maison ici" : "Faire apparaître ma maison ici"}
        </Button>
      </div>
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
