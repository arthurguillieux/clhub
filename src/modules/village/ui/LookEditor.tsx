"use client";

import { useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import {
  ACCESSORIES, BEARDS, BLOND_NAMES, BLONDS, BOTTOMS, BUILDS, DISCS, HANDS, OUTFITS, SEKHMET, BERETS, CAPE_COLOR_NAMES, CAPE_COLORS, CAPES, CAPUCHIN, HELD, MUZZLES, TRESSES, mayBe, CLOTH_COLOR_NAMES, CLOTH_COLORS, EXPRESSIONS, EYE_NAMES, EYES, FUR_NAMES, FURS, GLASSES, HAIR_COLOR_NAMES, HAIR_COLORS, HAIRCUTS, HATS, HEIGHTS, MARKINGS, NATURAL_FUR, PATTERNS,
  randomLook, RED_BELOW, SKINS, SPECIES, TOPS, type Look, type LookPart,
} from "../domain/look";
import { saveChildLookAction, saveLookAction, useLookAsPhotoAction as photoAction } from "../actions";
import { patchVillage } from "./store";

type Portraits = typeof import("../engine/portraits");

/** One line of choices. `pictures`: small portraits; `colors`: dots; otherwise words. */
interface Row {
  part: LookPart;
  title: string;
  names: readonly string[];
  colors?: readonly string[];
  pictures?: "head" | "body";
  when?: (l: Look) => boolean;
}
const human = (l: Look) => l.es === 0;
const animal = (l: Look) => l.es > 0 && l.es !== SEKHMET && l.es !== CAPUCHIN;
/** Below, « Rouge » has a number of its own; the dark one stands for who has never chosen. */
const below = (v: number) => (v === 0 ? RED_BELOW : v);
const BACKPACK = 3;
const SKIN_NAMES = SKINS.map((_, i) => `Peau ${i + 1}`);

const TABS: { name: string; rows: Row[] }[] = [
  {
    name: "Qui",
    rows: [
      { part: "es", title: "Tu es", names: SPECIES, pictures: "head" },
      { part: "fu", title: "Pelage ou plumage", names: FUR_NAMES, colors: FURS, when: animal },
      { part: "mk", title: "Motif", names: MARKINGS, pictures: "head", when: animal },
      { part: "sk", title: "Peau", names: SKIN_NAMES, colors: SKINS, when: human },
      { part: "ta", title: "Taille", names: HEIGHTS },
      { part: "si", title: "Carrure", names: BUILDS },
    ],
  },
  {
    name: "Tête",
    rows: [
      { part: "hs", title: "Coupe", names: HAIRCUTS, pictures: "head", when: human },
      { part: "hc", title: "Couleur des cheveux", names: HAIR_COLOR_NAMES, colors: HAIR_COLORS, when: human },
      { part: "ba", title: "Barbe", names: BEARDS, pictures: "head", when: human },
      { part: "ye", title: "Yeux", names: EYE_NAMES, colors: EYES },
      { part: "ex", title: "Expression", names: EXPRESSIONS, pictures: "head" },
      { part: "gl", title: "Lunettes", names: GLASSES, pictures: "head" },
    ],
  },
  {
    name: "Habits",
    rows: [
      { part: "to", title: "Haut", names: TOPS, pictures: "body" },
      { part: "co", title: "Couleur", names: CLOTH_COLOR_NAMES, colors: CLOTH_COLORS },
      { part: "mo", title: "Motif", names: PATTERNS },
      { part: "k2", title: "Couleur du motif et des détails", names: CLOTH_COLOR_NAMES, colors: CLOTH_COLORS },
      { part: "bt", title: "Bas", names: BOTTOMS, when: (l) => l.to < 4 },
      { part: "bc", title: "Couleur du bas", names: CLOTH_COLOR_NAMES, colors: CLOTH_COLORS, when: (l) => l.to !== 4 },
      { part: "sc", title: "Chaussures", names: CLOTH_COLOR_NAMES, colors: CLOTH_COLORS },
    ],
  },
  {
    name: "Accessoires",
    rows: [
      { part: "ht", title: "Sur la tête", names: HATS, pictures: "head" },
      { part: "hk", title: "Couleur", names: CLOTH_COLOR_NAMES, colors: CLOTH_COLORS, when: (l) => l.ht > 0 },
      { part: "ac", title: "Et aussi", names: ACCESSORIES, pictures: "body" },
    ],
  },
];

const WHO: Row = TABS[0]!.rows[0]!;
/** She has clothes, hair and things to hold of her own. */
const HERS: typeof TABS = [
  { name: "Qui", rows: [WHO, { part: "ta", title: "Taille", names: HEIGHTS }] },
  {
    name: "Tenue",
    rows: [
      { part: "sd", title: "Tenue", names: OUTFITS, pictures: "body" },
      { part: "so", title: "Disque solaire", names: DISCS, pictures: "head" },
      { part: "sm", title: "Dans les mains", names: HANDS, pictures: "body" },
    ],
  },
  {
    name: "Cheveux",
    rows: [
      { part: "sh", title: "Coiffure", names: TRESSES, pictures: "body" },
      { part: "sb", title: "Blond", names: BLOND_NAMES, colors: BLONDS },
    ],
  },
];

/** So does he. */
const HIS: typeof TABS = [
  { name: "Qui", rows: [WHO, { part: "cv", title: "Visage", names: MUZZLES, pictures: "head" }, { part: "ta", title: "Taille", names: HEIGHTS }] },
  {
    name: "Tenue",
    rows: [
      { part: "cw", title: "Tenue", names: CAPES, pictures: "body" },
      { part: "cy", title: "Couleurs", names: CAPE_COLOR_NAMES, colors: CAPE_COLORS },
      { part: "ch", title: "Sur la tête", names: BERETS, pictures: "head" },
      { part: "cm", title: "Dans la main", names: HELD, pictures: "body" },
    ],
  },
];

/** The portrait as a photo: the villager's head before a soft sky. */
async function photoOf(portraits: Portraits, look: Look): Promise<string> {
  const size = 512;
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const g = canvas.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, size);
  sky.addColorStop(0, "#8fb4f5");
  sky.addColorStop(1, "#ffd9c4");
  g.fillStyle = sky;
  g.fillRect(0, 0, size, size);
  const head = new Image();
  head.src = portraits.portrait(look, { head: true, size });
  await head.decode();
  g.drawImage(head, 0, 0);
  return canvas.toDataURL("image/png");
}

interface Props {
  portraits: Portraits;
  /** Me, or one of my children. */
  who: { id: string; name: string; look: Look; child: boolean; totem?: number | null };
  onDone: () => void;
}

export function LookEditor({ portraits, who, onDone }: Props) {
  const [look, setLook] = useState(who.look);
  const [tab, setTab] = useState(0);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const { portrait } = portraits;
  const tabs = look.es === SEKHMET ? HERS : look.es === CAPUCHIN ? HIS : TABS;
  const open = tabs[tab] ?? tabs[0]!;

  const set = (part: LookPart, v: number) =>
    setLook((l) => ({
      ...l,
      [part]: v,
      // A fox is ginger until one decides otherwise.
      ...(part === "es" && v > 0 && (l.es === 0 || l.fu === NATURAL_FUR[l.es]) ? { fu: NATURAL_FUR[v]! } : {}),
    }));

  const save = () =>
    start(async () => {
      try {
        await (who.child ? saveChildLookAction(who.id, look) : saveLookAction(look));
      } catch {
        toast("L'avatar n'a pas pu être enregistré. Réessaie.");
        return;
      }
      patchVillage((d) => ({
        ...d,
        people: d.people.map((p) => (p.id === who.id ? { ...p, look, made: true } : p)),
        homes: d.homes.map((h) => ({ ...h, kids: h.kids.map((k) => (k.id === who.id ? { ...k, look } : k)) })),
      }));
      if (who.child) {
        toast("Avatar enregistré");
        onDone();
      } else setSaved(true);
    });
  const everywhere = () =>
    start(async () => {
      try {
        await photoAction(await photoOf(portraits, look));
        toast("C'est ta photo dans tout le CLHUB");
        onDone();
      } catch {
        toast("La photo n'a pas pu être changée. Réessaie.");
      }
    });

  if (saved)
    return (
      <div data-keep="" className="flex flex-col items-center gap-3 p-5 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn here, a moment ago */}
        <img src={portrait(look, { head: true, size: 320 })} alt="" className="h-40 w-40 rounded-full bg-gradient-to-b from-[#8fb4f5] to-[#ffd9c4]" />
        <h2 className="font-display text-xl font-extrabold">Utiliser cet avatar dans tout le CLHUB ?</h2>
        <p className="text-sm text-muted">Il remplacera ta photo de profil. Tu pourras en remettre une quand tu veux, dans ton profil.</p>
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <Button disabled={pending} onClick={everywhere}>
            Oui, partout
          </Button>
          <Button variant="ghost" disabled={pending} onClick={onDone}>
            Non, seulement au village
          </Button>
        </div>
      </div>
    );

  return (
    <div data-keep="" className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-4 px-5 pb-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- redrawn at each change */}
        <img src={portrait(look, { size: 320 })} alt="Aperçu de l'avatar" className="h-32 w-32 shrink-0 rounded-card bg-gradient-to-b from-[#8fb4f5] to-[#ffd9c4] md:h-44 md:w-44" />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Button disabled={pending} onClick={save}>
            Enregistrer l&apos;avatar
          </Button>
          <Button variant="ghost" onClick={() => setLook(randomLook((n) => Math.floor(Math.random() * n)))}>
            Au hasard
          </Button>
        </div>
      </div>
      <div role="tablist" aria-label="Parties de l'avatar" className="flex shrink-0 border-b border-line-soft px-3">
        {tabs.map((t, i) => (
          <button key={t.name} type="button" role="tab" aria-selected={open === t} onClick={() => setTab(i)} className={`min-h-11 flex-1 border-b-2 text-sm font-semibold ${open === t ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"}`}>
            {t.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={open.name} className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
        {open.rows
          .filter((r) => r.when?.(look) ?? true)
          .map((r) => (
            <fieldset key={r.part} className="mt-4">
              <legend className="mb-2 text-sm font-semibold">{r.title}</legend>
              <div className={r.pictures ? "grid grid-cols-4 gap-2" : "flex flex-wrap gap-2"}>
                {r.names.map((name, i) => {
                  const v = r.part === "bc" || r.part === "sc" ? below(i) : i;
                  if (r.part === "es" && !mayBe(v, who.totem)) return null;
                  const on = look[r.part] === v || (v === 5 && look[r.part] === 0 && (r.part === "bc" || r.part === "sc"));
                  const ring = on ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50";
                  const tried = r.part === "es" ? { ...look, es: v, fu: v ? NATURAL_FUR[v]! : look.fu, ht: 0, gl: 0 } : { ...look, [r.part]: v };
                  if (r.colors) return <button key={name} type="button" aria-pressed={on} aria-label={name} title={name} onClick={() => set(r.part, v)} className={`h-10 w-10 rounded-full border-2 ${on ? "border-primary ring-2 ring-primary/50" : "border-line"}`} style={{ background: r.colors[i] }} />;
                  if (!r.pictures)
                    return (
                      <button key={name} type="button" aria-pressed={on} onClick={() => set(r.part, v)} className={`min-h-10 rounded-full border px-3.5 text-sm ${ring}`}>
                        {name}
                      </button>
                    );
                  return (
                    <button key={name} type="button" aria-pressed={on} onClick={() => set(r.part, v)} className={`flex flex-col items-center rounded-xl border bg-surface-raised p-1 ${ring}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
                      <img src={portrait(tried, { head: r.pictures === "head", size: 120, ...(r.part === "ac" && v === BACKPACK ? { a: 2.6 } : {}) })} alt="" className="aspect-square w-full" />
                      <span className="text-[11px] leading-tight">{name}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
      </div>
    </div>
  );
}
