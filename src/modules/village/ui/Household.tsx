"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { chooseHouseAction } from "../actions";
import { COAT_NAMES, COATS } from "../domain/catalog";
import { MAX_DOGS, setCats, setDogs, setFish } from "../domain/edit";
import { householdLabel } from "../domain/homes";
import { piecesOf, type House } from "../domain/house";
import { CAT_COATS, CAT_NAMES, FISH, FISH_NAMES, MAX_CATS, MAX_FISH, type Pet } from "../domain/pets";
import type { VillageData, VillageHome } from "../types";
import { BedtimeChoice } from "./Bedtime";
import { changeHouse, reloadVillage } from "./store";

/** Who lives with me: the children, the animals, and whether we share a roof. */
export function HouseholdBody({ data, mine, onLook, onMoved }: { data: VillageData; mine: VillageHome; onLook: (child: string) => void; onMoved: () => void }) {
  const kids = mine.kids.filter((k) => k.mine);
  return (
    <div className="overflow-y-auto px-5 pb-6">
      <h3 className="mb-1 font-semibold">Les enfants</h3>
      {kids.length > 0 && (
        <ul className="divide-y divide-line-soft">
          {kids.map((k) => (
            <li key={k.id} className="py-1 text-sm">
              <div className="flex min-h-13 items-center gap-3">
                <b className="min-w-0 flex-1 truncate">{k.name}</b>
                {k.baby ? (
                  <span className="text-xs text-muted">Encore au berceau</span>
                ) : (
                  <Button variant="ghost" className="min-h-11" onClick={() => onLook(k.id)}>
                    Changer son avatar
                  </Button>
                )}
              </div>
              {!k.baby && <BedtimeChoice kid={k} />}
              {k.bed && !piecesOf(mine.house).some((o) => o.k === "lit") && <p className="pb-2 text-xs text-muted">Il manque un lit chez vous : ajoute-le dans la déco pour l&apos;y voir dormir.</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted">
        {kids.length ? "On les ajoute et on les retire dans " : "Tu as des enfants ? Ils peuvent vivre au village, sans compte : ajoute-les dans "}
        <Link href="/settings/foyer" className="font-semibold text-ink underline">
          ton foyer
        </Link>
        .
      </p>
      {KINDS.map((kind) => (
        <Pets key={kind.title} kind={kind} house={mine.house} onChange={(house) => changeHouse(mine.id, house)} />
      ))}
      {data.household.length > 0 && <Roof data={data} onMoved={onMoved} />}
    </div>
  );
}

interface Kind {
  title: string;
  about: string;
  /** « Ajouter un chien » */
  add: string;
  most: number;
  coats: readonly (readonly string[])[];
  names: string[];
  legend: string;
  of: (h: House) => Pet[];
  set: (h: House, list: Pet[]) => { house: House } | null;
  full: string;
}
const KINDS: Kind[] = [
  { title: "Les chiens", about: "Un chien se promène au village et chez toi. Son panier est dedans.", add: "Adopter un chien", most: MAX_DOGS, coats: COATS, names: COAT_NAMES, legend: "Pelage", of: (h) => h.dogs, set: setDogs, full: "Il n'y a plus de place pour son panier dans la maison." },
  { title: "Les chats", about: "Un chat va où il veut : chez toi, dans le village, ou sur le lit des autres. La nuit, il rentre.", add: "Adopter un chat", most: MAX_CATS, coats: CAT_COATS, names: CAT_NAMES, legend: "Pelage", of: (h) => h.cats ?? [], set: setCats, full: "" },
  { title: "Les poissons", about: "Ils vivent dans les aquariums et les bocaux de ta maison. L'eau verdit au bout de quelques jours : un coup d'éponge et c'est reparti.", add: "Adopter un poisson", most: MAX_FISH, coats: FISH, names: FISH_NAMES, legend: "Espèce", of: (h) => h.fish ?? [], set: setFish, full: "Il n'y a plus de place pour un aquarium dans la maison." },
];

/** Everyone who has no hands: adopted here, never placed like a chair. */
function Pets({ kind, house, onChange }: { kind: Kind; house: House; onChange: (house: House) => void }) {
  const list = kind.of(house);
  const save = (next: Pet[]) => {
    const change = kind.set(house, next);
    if (change) onChange(change.house);
    else toast(kind.full);
  };
  return (
    <section aria-label={kind.title}>
      <h3 className="mt-6 mb-1 font-semibold">{kind.title}</h3>
      <p className="text-sm text-muted">{kind.about}</p>
      <ul className="mt-3 space-y-3">
        {list.map((d, i) => (
          <li key={i} className="rounded-xl border border-line p-3">
            <div className="flex items-end gap-2">
              <label className="min-w-0 flex-1 text-sm font-semibold">
                Son nom
                <input
                  defaultValue={d.n}
                  key={d.n}
                  maxLength={20}
                  autoComplete="off"
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  onBlur={(e) => {
                    const n = e.target.value.trim();
                    if (n !== d.n) save(list.map((o, j) => (j === i ? { ...o, n } : o)));
                  }}
                  className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-ground px-3 text-base font-normal"
                />
              </label>
              <Button variant="ghost" className="min-h-11" onClick={() => save(list.filter((_, j) => j !== i))}>
                Retirer
              </Button>
            </div>
            <fieldset className="mt-3">
              <legend className="mb-2 text-sm font-semibold">
                {kind.legend} : <span className="font-normal">{kind.names[d.c]}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {kind.coats.map(([main, light, dark], c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={d.c === c}
                    aria-label={kind.names[c]}
                    title={kind.names[c]}
                    onClick={() => save(list.map((o, j) => (j === i ? { ...o, c } : o)))}
                    className={`h-11 w-11 rounded-full border-2 ${d.c === c ? "border-primary ring-2 ring-primary/50" : "border-line"}`}
                    style={{ background: kind.coats === COATS ? main : `linear-gradient(120deg, ${main} 55%, ${light} 55% 78%, ${dark} 78%)` }}
                  />
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ul>
      {list.length < kind.most && (
        <Button variant="ghost" className="mt-3 min-h-11" onClick={() => save([...list, { n: "", c: list.length % kind.coats.length }])}>
          {kind.add}
        </Button>
      )}
    </section>
  );
}

/** One house for the household, or one each: everyone decides for themselves. */
function Roof({ data, onMoved }: { data: VillageData; onMoved: () => void }) {
  const [pending, start] = useTransition();
  const others = householdLabel(data.household);
  const choose = () =>
    start(async () => {
      try {
        await chooseHouseAction(!data.ownHouse);
        await reloadVillage();
        onMoved(); // the open card may now be someone else's
        toast(data.ownHouse ? "Vous voilà sous le même toit" : "Ta maison est construite");
      } catch {
        toast("Ça n'a pas marché. Réessaie.");
      }
    });
  return (
    <>
      <h3 className="mt-6 mb-1 font-semibold">Le toit</h3>
      <p className="text-sm text-muted">{data.ownHouse ? `Tu as ta maison à toi. ${others} : même foyer, autre toit.` : `Tu partages cette maison avec ${others}.`}</p>
      <Button variant="ghost" className="mt-2 min-h-11" disabled={pending} onClick={choose}>
        {data.ownHouse ? "Revenir dans la maison du foyer" : "Avoir une maison à moi"}
      </Button>
    </>
  );
}
