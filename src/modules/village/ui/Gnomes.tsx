"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { toast } from "@/core/ui/components/Toaster";
import { breakGnomeAction, saveGnomeAction } from "../actions";
import { changeGnomes, FIRST_GNOME, GNOME_NAME, holdsGnome, nameFor, PARTS, randomGnome, readGnome, writeGnome, type GnomeLook, type GnomePart } from "../domain/gnomes";
import type { HomeGnome } from "../types";
import { changeHouse, patchVillage, villageNow } from "./store";
import { useDrawn } from "./useDrawn";

type Portraits = typeof import("../engine/portraits");

const FAILED = "Ça n'a pas marché. Réessaie dans un instant.";
const TABS: { name: string; parts: GnomePart[] }[] = [
  { name: "Tête", parts: ["hat", "hatTone", "beard", "beardTone", "face", "skin"] },
  { name: "Habits", parts: ["coat", "coatTone", "legsTone"] },
  { name: "Pose", parts: ["pose", "held", "base", "size"] },
];
const roll = (n: number) => Math.floor(Math.random() * n);

/** In my house, those that looked like this now look like that, or are gone; unless another of mine still looks the same. */
function follow(gnomes: HomeGnome[], from: string, to: string | null) {
  const d = villageNow();
  const home = d?.homes.find((h) => h.members.includes(d.me));
  if (!home || from === to || gnomes.some((g) => g.code === from) || !holdsGnome(home.house, from)) return;
  changeHouse(home.id, changeGnomes(home.house, from, to));
}

interface Props {
  gnomes: HomeGnome[];
  /** My house stands somewhere: they can go to its garden. */
  up: boolean;
  portraits: Portraits | null;
  onPlace: (gnome: HomeGnome) => void;
}

/** The bench of the garden gnomes, in L'Atelier: mine and those of my home, one being painted, or the one just out of the kiln. */
export function GnomesBody({ gnomes, up, portraits, onPlace }: Props) {
  const mine = gnomes.filter((g) => g.mine);
  const [on, setOn] = useState<{ paint: HomeGnome | null; name: string } | { done: HomeGnome } | null>(() => (gnomes.length ? null : { paint: null, name: nameFor([], roll) }));
  const drawn = useDrawn(gnomes.length, !!portraits);
  const paint = (g: HomeGnome | null) => setOn({ paint: g, name: g?.name ?? nameFor(mine, roll) });

  if (on && "paint" in on) return <Painting key={on.paint?.id ?? "new"} {...on} portraits={portraits} onBack={gnomes.length ? () => setOn(null) : null} onDone={(g) => setOn(on.paint ? null : { done: g })} />;
  if (on)
    return (
      <div className="flex flex-col items-center gap-3 overflow-y-auto p-5 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn here, a moment ago */}
        {portraits && <img src={portraits.gnomeThumb(on.done.code, 320)} alt={`${on.done.name}, en image`} className="vg-fired h-48 w-48" />}
        <h2 className="font-display text-xl font-extrabold">{on.done.name} sort du four !</h2>
        <p className="text-sm text-muted">{up ? "Il est dans ta déco, dedans comme dehors, à l'onglet «\u00a0Nains de jardin\u00a0»." : "Il t'attendra dans ta déco, dès que ta maison sera au village."}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {up && <Button onClick={() => onPlace(on.done)}>Le poser dans mon jardin</Button>}
          <Button variant="ghost" onClick={() => paint(null)}>
            En faire un autre
          </Button>
          <Button variant="ghost" onClick={() => setOn(null)}>
            Voir mes nains
          </Button>
        </div>
      </div>
    );
  return (
    <div className="flex flex-col gap-4 overflow-y-auto px-5 pt-4 pb-6">
      <h2 className="pr-12 font-display text-xl font-extrabold">L&apos;établi aux nains</h2>
      <p className="text-sm text-muted">Chaque nain terminé va dans ta déco. Fais-en autant que tu veux.</p>
      <Button className="self-start" onClick={() => paint(null)}>
        Fabriquer un nain
      </Button>
      <ul className="flex flex-col gap-3">
        {gnomes.map((g, i) => (
          <li key={g.id} className="vg-gnome">
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
            {portraits && i < drawn ? <img src={portraits.gnomeThumb(g.code)} alt="" className="h-24 w-24 shrink-0" /> : <span className="h-24 w-24 shrink-0" />}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
              <b className="break-words">{g.name}</b>
              <div className="flex flex-wrap gap-1.5">
                {up && (
                  <button type="button" className="vg-pick" onClick={() => onPlace(g)}>
                    Le poser au jardin
                  </button>
                )}
                {g.mine && (
                  <button type="button" className="vg-pick" onClick={() => paint(g)}>
                    Le repeindre
                  </button>
                )}
              </div>
              {g.mine && (
                <ConfirmDeleteButton
                  quiet
                  triggerLabel="M'en séparer"
                  question={`Te séparer de ${g.name} ? Il quittera aussi ta maison et ton jardin.`}
                  confirmLabel="Lui dire adieu"
                  keepLabel="Le garder"
                  pendingLabel="Il s'en va…"
                  onConfirm={async () => {
                    try {
                      await breakGnomeAction(g.id);
                    } catch {
                      return toast(FAILED);
                    }
                    const left = gnomes.filter((o) => o.id !== g.id);
                    patchVillage((d) => ({ ...d, gnomes: left }));
                    follow(left, g.code, null);
                  }}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Painting({ paint: old, name: first, portraits, onBack, onDone }: { paint: HomeGnome | null; name: string; portraits: Portraits | null; onBack: (() => void) | null; onDone: (g: HomeGnome) => void }) {
  const [look, setLook] = useState<GnomeLook>(old ? readGnome(old.code) : FIRST_GNOME);
  const [name, setName] = useState(first);
  const [side, setSide] = useState(0);
  const [tab, setTab] = useState(TABS[0]!);
  const [pending, start] = useTransition();
  const code = writeGnome(look);
  const save = () =>
    start(async () => {
      let id: string | null;
      try {
        id = await saveGnomeAction(name, code, old?.id);
      } catch {
        id = null;
      }
      if (!id) return void toast(FAILED);
      const g: HomeGnome = { id, name: name.trim(), code, mine: true };
      const all = villageNow()?.gnomes ?? [];
      const next = old ? all.map((o) => (o.id === id ? g : o)) : [g, ...all];
      patchVillage((d) => ({ ...d, gnomes: next }));
      if (old) {
        follow(next, old.code, code);
        toast(`${g.name} est tout frais repeint.`);
      }
      onDone(g);
    });

  return (
    <form
      data-keep=""
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="flex shrink-0 items-center gap-3 px-5 pt-4 pb-3">
        <button type="button" onClick={() => setSide((s) => (s + 1) % 4)} aria-label="Le tourner" title="Le tourner" className="vg-turntable">
          {/* eslint-disable-next-line @next/next/no-img-element -- redrawn at each change */}
          {portraits && <img src={portraits.gnomeThumb(code, 320, 0.42 + (side * Math.PI) / 2)} alt="Aperçu du nain" />}
          <span aria-hidden="true">↻</span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <label className="w-full pr-9 text-sm font-semibold">
            Son nom
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={GNOME_NAME} required className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-ground px-3 text-base font-normal" />
          </label>
          <Button type="submit" disabled={pending || !name.trim()}>
            {pending ? "Au four…" : old ? "Garder ces couleurs" : "Passer au four"}
          </Button>
          <div className="flex flex-wrap gap-x-4">
            <button type="button" className="min-h-10 text-sm font-semibold underline underline-offset-4" onClick={() => setLook(randomGnome(roll))}>
              Au hasard
            </button>
            {onBack && (
              <button type="button" className="min-h-10 text-sm font-semibold underline underline-offset-4" onClick={onBack}>
                {old ? "Ne rien changer" : "Voir mes nains"}
              </button>
            )}
          </div>
        </div>
      </div>
      <div role="tablist" aria-label="Parties du nain" className="flex shrink-0 border-b border-line-soft px-3">
        {TABS.map((t) => (
          <button key={t.name} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-11 flex-1 border-b-2 text-sm font-semibold ${tab === t ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"}`}>
            {t.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={tab.name} className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {tab.parts.map((k) => {
          const p = PARTS.find((q) => q.k === k)!;
          const pick = (v: number) => setLook({ ...look, [k]: v });
          return (
            <fieldset key={k} className="mt-4">
              <legend className="mb-2 text-sm font-semibold">{p.title}</legend>
              <div className="flex flex-wrap gap-2">
                {"tones" in p
                  ? p.tones.map(([n, c], v) => <button key={n} type="button" aria-pressed={look[k] === v} aria-label={n} title={n} onClick={() => pick(v)} className="vg-paint" style={{ background: c }} />)
                  : p.names.map((n, v) => (
                      <button key={n} type="button" aria-pressed={look[k] === v} onClick={() => pick(v)} className="vg-pick">
                        {n}
                      </button>
                    ))}
              </div>
            </fieldset>
          );
        })}
      </div>
    </form>
  );
}
