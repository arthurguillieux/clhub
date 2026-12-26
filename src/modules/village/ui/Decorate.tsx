"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/core/ui/components/Button";
import { prizesAction } from "../actions";
import { COAT_NAMES, COATS, FURNITURE, furniture, garden, GARDEN, PIECE_COLOR_NAMES, PIECE_COLORS, WOOD_NAMES, WOODS, type Festivity, type Piece } from "../domain/catalog";
import { pieceKey } from "../domain/chests";
import { toast } from "@/core/ui/components/Toaster";
import { addPiece, dress, emptyStore, furnishRoom, installStore, MAX_DOGS, nameOfPiece, paintPiece, removeRoom, setDogs, setRoom, setRooms, tidy, tintPiece, type Where } from "../domain/edit";
import {
  CLADDINGS, FENCES, FLOOR_COLORS, FRAME_NAMES, FRAMES, INSIDE_COLORS, MAX_ROOMS, OPENINGS, PLANS, ROOF_COLOR_NAMES, ROOF_COLORS, ROOF_SHAPES, ROOM_KINDS, WALL_COLOR_NAMES, WALL_COLORS, type House, type RoomKind,
} from "../domain/house";
import { isWon, prizeKey, PRIZES, type Progress } from "../domain/prizes";
import { asleep } from "../domain/seasonal";
import { useDrawn } from "./useDrawn";
import type { VillageHome } from "../types";
import { useSaveTrouble } from "./store";
import { numberOf, type Decorating } from "./useDecorating";

type Portraits = typeof import("../engine/portraits");

const SHELVES: [name: string, kinds: string][] = [
  ["Salon", "canape fauteuil pouf table manger tapis chem lampe tv piano biblio aqua plante liege"],
  ["Chambre et bureau", "lit berceau armoire commode bureau"],
  ["Cuisine", "fourneau frigo ilot ardoise recettes"],
  ["Salle de bain", "baignoire douche lavabo wc machine"],
  ["Loisirs", "borne photo"],
  ["Animaux", "panier gamelle chat"],
];
const shelved = new Set(SHELVES.flatMap(([, k]) => k.split(" ")));
const named = (all: Record<string, Piece>) => Object.keys(all).filter((k) => all[k]!.n && !all[k]!.dec && !all[k]!.prize && !all[k]!.gift && k !== "tableau");
/** What the catalogue shows all year, inside or in the garden: whatever isn't on a shelf goes to the last one. */
const CATALOGUE: Record<Where, [string, string[]][]> = {
  in: [...SHELVES.map(([n, k]): [string, string[]] => [n, k.split(" ")]), ["Et aussi", named(FURNITURE).filter((k) => !shelved.has(k))]].filter(([, k]) => k!.length) as [string, string[]][],
  out: [["Jardin", named(GARDEN)]],
};
const ofFeast = (where: Where, feast: Festivity) => Object.entries((where === "in" ? FURNITURE : GARDEN) as Record<string, Piece>).filter(([, p]) => p.dec === feast).map(([k]) => k);
const FEASTS: Record<Festivity, { name: string; back: string }> = { noel: { name: "Noël", back: "le 1er décembre" }, hall: { name: "Halloween", back: "le 1er octobre" } };
const INSIDE_NAMES = ["Pêche", "Vert d'eau", "Lilas", "Rose", "Bleu", "Jaune", "Blanc", "Bleu gris", "Ardoise", "Terracotta"];
const FLOOR_NAMES = ["Chêne", "Noyer", "Sable", "Gris bleu", "Bois sombre", "Vert gris"];
const TABS = ["Jardin", "Maison", "Murs", "Toit", "Chiens"] as const;
type Tab = (typeof TABS)[number];

interface Props {
  decor: Decorating;
  mine: VillageHome;
  portraits: Portraits | null;
  festivity: Festivity | null;
  /** What the chests have brought (« in:cage »). */
  granted: string[];
  /** Where the eye is, in cells: a new piece goes there. */
  spot: () => [number, number];
}

/** The panel of who decorates their home. What is moved is moved on the picture itself. */
export function Decorate({ decor, mine, portraits, festivity, granted, spot }: Props) {
  const { where, sel } = decor;
  const trouble = useSaveTrouble();
  const [tab, setTab] = useState<Tab>("Jardin");
  const [prizes, setPrizes] = useState(false);
  const progress = useProgress(!!where);
  if (!where) return null;
  const { house } = mine;
  // The house was touched on the picture: its tab.
  const shown = sel === "house" && (tab === "Jardin" || tab === "Chiens") ? "Maison" : tab;
  const piece = sel && /^(yard|it):/.test(sel) ? house[where === "in" ? "items" : "yard"][numberOf(sel)] : undefined;
  const kind = piece && (where === "in" ? furniture(piece.k) : garden(piece.k));
  const room = sel?.startsWith("room:") ? house.rooms[numberOf(sel)] : undefined;
  const open = (t: Tab) => {
    setTab(t);
    decor.select(t === "Jardin" || t === "Chiens" ? null : "house");
  };

  return (
    <>
      <div className="flex shrink-0 items-center gap-1.5 border-b border-line-soft p-2">
        <div role="group" aria-label="Où" className="flex rounded-full bg-surface-raised p-0.5">
          {(["out", "in"] as const).map((w) => (
            <button key={w} type="button" aria-pressed={where === w} onClick={() => where !== w && decor.start(w)} className={`min-h-10 rounded-full px-3.5 text-sm font-semibold ${where === w ? "bg-primary text-primary-ink" : "text-muted hover:text-ink"}`}>
              {w === "out" ? "Dehors" : "Dedans"}
            </button>
          ))}
        </div>
        <Button variant="ghost" className="ml-auto px-3" disabled={!decor.undoable} onClick={decor.undo}>
          Annuler
        </Button>
        <Button className="px-4" onClick={decor.stop}>
          Terminer
        </Button>
      </div>
      {trouble && (
        <p role="status" className="shrink-0 px-4 pt-2 text-xs text-muted">
          Pas encore enregistré : le CLHUB ne répond pas. Nouvel essai dans un instant.
        </p>
      )}
      {!piece && !room && !prizes && where === "out" && (
        <div role="tablist" aria-label="Ton terrain" className="flex shrink-0 overflow-x-auto border-b border-line-soft px-2">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={shown === t} onClick={() => open(t)} className={`min-h-11 flex-1 border-b-2 px-2 text-sm font-semibold ${shown === t ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-6">
        {piece ? (
          <section aria-label={nameOfPiece(where, piece.k)}>
            <Top title={nameOfPiece(where, piece.k)} onClose={() => decor.select(null)} />
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" aria-label="Tourner vers la gauche" onClick={() => decor.turn(-1)}>
                ↺
              </Button>
              <Button variant="ghost" onClick={() => decor.turn(1)}>
                Tourner ↻
              </Button>
              {piece.k !== "tableau" && !(where === "in" && furniture(piece.k)?.one) && (
                <Button variant="ghost" onClick={decor.copy}>
                  Le même en plus
                </Button>
              )}
              <Button variant="ghost" onClick={decor.remove}>
                Retirer
              </Button>
            </div>
            <Pad decor={decor} />
            {where === "out" && (
              <div className="mt-3">
                <GridChoice decor={decor} />
              </div>
            )}
            {kind?.col && (
              <Dots title="Couleur" names={PIECE_COLOR_NAMES} colors={PIECE_COLORS} value={piece.c} onPick={(c) => decor.apply((h) => paintPiece(h, where, numberOf(sel), c))} />
            )}
            {kind?.tint && <Tones title="Couleur" plain="Couleur d'origine" names={PIECE_COLOR_NAMES} colors={PIECE_COLORS} value={piece.t} onPick={(t) => decor.apply((h) => tintPiece(h, where, numberOf(sel), "t", t))} />}
            {kind?.wood && <Tones title="Bois" plain="Bois d'origine" names={WOOD_NAMES} colors={WOODS} value={piece.b} onPick={(b) => decor.apply((h) => tintPiece(h, where, numberOf(sel), "b", b))} />}
            <Hint />
          </section>
        ) : room ? (
          <RoomPanel key={sel} decor={decor} house={house} n={numberOf(sel)} />
        ) : prizes ? (
          <Prizes decor={decor} where={where} portraits={portraits} progress={progress} spot={spot} onClose={() => setPrizes(false)} />
        ) : where === "in" || shown === "Jardin" ? (
          <Catalogue decor={decor} house={house} where={where} portraits={portraits} festivity={festivity} granted={granted} progress={progress} spot={spot} onPrizes={() => setPrizes(true)} />
        ) : shown === "Chiens" ? (
          <Dogs decor={decor} house={house} />
        ) : (
          <Outside decor={decor} house={house} tab={shown} portraits={portraits} festivity={festivity} />
        )}
      </div>
    </>
  );
}

const Top = ({ title, onClose }: { title: string; onClose: () => void }) => (
  <div className="mb-2 flex items-center justify-between gap-2">
    <h2 className="font-display text-lg font-extrabold">{title}</h2>
    <Button variant="ghost" onClick={onClose}>
      ‹ Retour
    </Button>
  </div>
);
const ARROWS = [
  ["l", "Vers la gauche", "←"],
  ["u", "Vers le haut", "↑"],
  ["d", "Vers le bas", "↓"],
  ["r", "Vers la droite", "→"],
] as const;
/** To put something right where one wants, a step at a time. */
const Pad = ({ decor, children }: { decor: Decorating; children?: ReactNode }) => (
  <div role="group" aria-label="Déplacer" className="mt-3 flex flex-wrap items-center gap-2">
    {ARROWS.map(([way, name, sign]) => (
      <Button key={way} variant="ghost" aria-label={name} className="min-w-12 px-0 text-lg" onClick={() => decor.nudge(way)}>
        {sign}
      </Button>
    ))}
    {children}
  </div>
);
const GridChoice = ({ decor }: { decor: Decorating }) => (
  <div role="group" aria-label="Placement" className="flex w-fit rounded-full bg-surface-raised p-0.5">
    {([true, false] as const).map((yes) => (
      <button key={String(yes)} type="button" aria-pressed={decor.grid === yes} onClick={() => decor.setGrid(yes)} className={`min-h-10 rounded-full px-3.5 text-sm font-semibold ${decor.grid === yes ? "bg-primary text-primary-ink" : "text-muted hover:text-ink"}`}>
        {yes ? "Sur la grille" : "Libre"}
      </button>
    ))}
  </div>
);
/** On a computer only: a phone has no keyboard. */
const Hint = () => (
  <p className="mt-4 hidden text-xs text-muted md:block">
    Au clavier : les flèches déplacent, R tourne, Suppr retire, Ctrl + Z annule.
  </p>
);

function Dots({ title, names, colors, value, onPick }: { title: string; names: readonly string[]; colors: readonly string[]; value: number; onPick: (v: number) => void }) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((c, v) => (
          <button key={c} type="button" aria-pressed={value === v} aria-label={names[v]} title={names[v]} onClick={() => onPick(v)} className={`h-10 w-10 rounded-full border-2 ${value === v ? "border-primary ring-2 ring-primary/50" : "border-line"}`} style={{ background: c }} />
        ))}
      </div>
    </fieldset>
  );
}
/** As it comes, or another colour. */
function Tones({ title, plain, names, colors, value, onPick }: { title: string; plain: string; names: readonly string[]; colors: readonly string[]; value: number | undefined; onPick: (v: number | null) => void }) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={value === undefined} aria-label={plain} onClick={() => onPick(null)} className={`min-h-10 rounded-full border px-3.5 text-sm ${value === undefined ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}>
          D&apos;origine
        </button>
        {colors.map((c, v) => (
          <button key={c} type="button" aria-pressed={value === v} aria-label={names[v]} title={names[v]} onClick={() => onPick(v)} className={`h-10 w-10 rounded-full border-2 ${value === v ? "border-primary ring-2 ring-primary/50" : "border-line"}`} style={{ background: c }} />
        ))}
      </div>
    </fieldset>
  );
}
function Words({ title, names, value, onPick }: { title: string; names: readonly string[]; value: number; onPick: (v: number) => void }) {
  return (
    <fieldset className="mt-4">
      <legend className="mb-2 text-sm font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {names.map((name, v) => (
          <button key={name} type="button" aria-pressed={value === v} onClick={() => onPick(v)} className={`min-h-10 rounded-full border px-3.5 text-sm ${value === v ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}>
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Card({ name, src, on, count, label, onClick }: { name: string; src: string | null; on?: boolean; count?: number; label?: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={`relative flex flex-col items-center rounded-xl border bg-surface-raised p-1.5 ${on ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
      {src ? <img src={src} alt="" className="aspect-square w-full" /> : <span className="aspect-square w-full" />}
      <span className="text-center text-xs leading-tight">{name}</span>
      {!!count && count > 1 && <span aria-hidden="true" className="absolute top-1 right-1 rounded-full bg-primary px-1.5 text-xs font-bold text-primary-ink">{count}</span>}
    </button>
  );
}

/** What this home has won so far, asked for when one starts decorating. */
function useProgress(wanted: boolean): Progress | null {
  const [progress, setProgress] = useState<Progress | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    prizesAction().then(
      (p) => here && setProgress(p),
      () => {},
    );
    return () => {
      here = false;
    };
  }, [wanted]);
  return progress;
}

function Prizes({ decor, where, portraits, progress, spot, onClose }: { decor: Decorating; where: Where; portraits: Portraits | null; progress: Progress | null; spot: Props["spot"]; onClose: () => void }) {
  const drawn = useDrawn(PRIZES.length, !!portraits);
  return (
    <section aria-label="Objets à gagner">
      <Top title="Objets à gagner" onClose={onClose} />
      <p className="text-sm text-muted">
        Joue à la{" "}
        <Link href="/jeux/arcade" className="underline">
          borne d&apos;arcade
        </Link>{" "}
        et gagne des badges. Un objet gagné l&apos;est pour toujours, et pour toute la maison.
      </p>
      {(["in", "out"] as const).map((w) => (
        <div key={w}>
          <h3 className="mt-4 mb-2 text-sm font-semibold">{w === "in" ? "Dedans" : "Dehors"}</h3>
          <ul className="space-y-2">
            {PRIZES.map((p, i) => {
              if (p.where !== w) return null;
              const won = isWon(p, progress);
              const done = progress?.[prizeKey(p.where, p.k)] ?? 0;
              return (
                <li key={p.k} className={`flex items-center gap-3 rounded-xl border p-2 ${won ? "border-primary/60" : "border-line"}`}>
                  {portraits && i < drawn ? (
                    // eslint-disable-next-line @next/next/no-img-element -- drawn here
                    <img src={portraits.pieceThumb(w, p.k)} alt="" className={`h-16 w-16 shrink-0 ${won ? "" : "opacity-60"}`} />
                  ) : (
                    <span className="h-16 w-16 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {!won && <span aria-hidden>🔒 </span>}
                      {nameOfPiece(w, p.k)}
                    </p>
                    <p className="text-sm text-muted">
                      {won ? "Gagné" : p.how}
                      {!won && p.of > 1 && progress && ` (${done}\u00a0sur\u00a0${p.of})`}
                    </p>
                  </div>
                  {won && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        onClose();
                        // On the other side of the walls: there first, where it waits on its shelf.
                        if (w !== where) return decor.start(w);
                        const placed = decor.apply((h) => addPiece(h, w, p.k, spot(), decor.gate, undefined, decor.step));
                        if (placed) decor.select(`${w === "in" ? "it" : "yard"}:${placed.at}`);
                      }}
                    >
                      {w === where ? "Poser" : w === "in" ? "Aller dedans" : "Aller dehors"}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

interface CatalogueProps extends Pick<Props, "decor" | "portraits" | "festivity" | "granted" | "spot"> {
  house: House;
  where: Where;
  progress: Progress | null;
  onPrizes: () => void;
}
function Catalogue({ decor, house, where, portraits, festivity, granted, progress, spot, onPrizes }: CatalogueProps) {
  const won = PRIZES.filter((p) => isWon(p, progress));
  const here = won.filter((p) => p.where === where).map((p) => p.k);
  const got = (k: string) => granted.includes(pieceKey(where, k));
  const feast = festivity ? ofFeast(where, festivity).filter(got) : [];
  const gifts = Object.keys(where === "in" ? FURNITURE : GARDEN).filter((k) => (where === "in" ? furniture(k) : garden(k))?.gift && got(k));
  const shelves: [string, string[]][] = [...(gifts.length ? [["Reçus dans les coffres", gifts] as [string, string[]]] : []), ...(festivity && feast.length ? [[FEASTS[festivity].name, feast] as [string, string[]]] : []), ...(here.length ? [["Gagnés", here] as [string, string[]]] : []), ...CATALOGUE[where]];
  const drawn = useDrawn(shelves.reduce((n, [, k]) => n + k.length, 0), !!portraits);
  const all = house[where === "in" ? "store" : "ystore"].map((o, i) => ({ ...o, i, dec: (where === "in" ? furniture(o.k) : garden(o.k))?.dec }));
  const store = all.filter((o) => !asleep(o.dec, festivity));
  const drowsy = (k: string) => asleep((where === "in" ? furniture(k) : garden(k))?.dec, festivity);
  // The same ones together, whatever the colour they were painted.
  const heaps = [...new Set(store.map((o) => o.k))].map((k) => store.filter((o) => o.k === k));
  const resting = (Object.keys(FEASTS) as Festivity[]).map((f) => ({ f, n: all.filter((o) => o.dec === f && asleep(f, festivity)).length })).filter((r) => r.n);
  const add = (k: string, stored?: number) => {
    if (where === "in" && furniture(k)?.one && house.items.some((o) => o.k === k)) return toast(`${furniture(k)?.n} : une seule par maison.`);
    const done = decor.apply((h) => addPiece(h, where, k, spot(), decor.gate, stored, decor.step), where === "in" ? "Il n'y a plus de place dedans." : "Il n'y a plus de place sur le terrain.");
    if (done) decor.select(`${where === "in" ? "it" : "yard"}:${done.at}`);
  };
  if (decor.growing)
    return (
      <>
        <p className="text-sm">Touche un « + » : la nouvelle pièce s&apos;y construit, et la maison grandit aussi dehors.</p>
        <Button variant="ghost" className="mt-3" onClick={() => decor.grow(false)}>
          Ne rien ajouter
        </Button>
      </>
    );
  return (
    <>
      <p className="text-sm text-muted">
        Appuie longtemps sur un objet pour le soulever, puis fais-le glisser. Touche-le pour le tourner{where === "in" ? ", ou touche le sol d'une pièce pour la changer." : " ou le retirer."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {where === "in" && house.rooms.length < MAX_ROOMS && (
          <Button variant="ghost" onClick={() => decor.grow(true)}>
            Agrandir la maison
          </Button>
        )}
        {house[where === "in" ? "items" : "yard"].length > 0 && (
          <Button variant="ghost" aria-label={where === "in" ? "Tout ranger dedans" : "Tout ranger dehors"} onClick={() => decor.apply((h) => tidy(h, where))}>
            Tout ranger
          </Button>
        )}
        <Button variant="ghost" onClick={onPrizes}>
          Objets à gagner{progress ? ` : ${won.length} sur ${PRIZES.length}` : ""}
        </Button>
        {where === "out" && <GridChoice decor={decor} />}
      </div>
      {resting.map(({ f, n }) => (
        <p key={f} className="mt-3 text-sm text-muted">
          {n === 1 ? `Ta déco ${f === "noel" ? "de Noël" : "d'Halloween"} est rangée : elle revient à sa place` : `Tes ${n} décos ${f === "noel" ? "de Noël" : "d'Halloween"} sont rangées : elles reviennent à leur place`} {FEASTS[f].back}.
        </p>
      ))}
      {store.length > 0 && (
        <section aria-label="Rangés" className="mt-3">
          <h3 className="mb-2 text-sm font-semibold">À placer</h3>
          <div className="grid grid-cols-4 gap-2 md:grid-cols-3">
            {heaps.map(([o, ...more]) => (
              <Card key={o!.k} name={nameOfPiece(where, o!.k)} label={`Placer : ${nameOfPiece(where, o!.k)}${more.length ? ` (${more.length + 1} rangés)` : ""}`} count={more.length + 1} src={portraits?.pieceThumb(where, o!.k, o!.c, o!.t, o!.b) ?? null} onClick={() => add(o!.k, o!.i)} />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => decor.apply((h) => installStore(h, where, decor.gate, drowsy), "Il n'y a plus de place pour le reste.")}>
              Tout remettre en place
            </Button>
            <Button variant="ghost" onClick={() => decor.apply((h) => emptyStore(h, where, drowsy), "Ce qui reste ici est toujours gardé.")}>
              Vider la réserve
            </Button>
          </div>
        </section>
      )}
      {shelves.map(([name, kinds], s) => {
        const first = shelves.slice(0, s).reduce((n, [, k]) => n + k.length, 0);
        return (
          <section key={name} aria-label={name || "Ajouter"} className="mt-3">
            {name && <h3 className="mb-2 text-sm font-semibold">{name}</h3>}
            <div className="grid grid-cols-4 gap-2 md:grid-cols-3">
              {kinds.map((k, i) => (
                <Card key={k} name={nameOfPiece(where, k)} src={portraits && first + i < drawn ? portraits.pieceThumb(where, k) : null} onClick={() => add(k)} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

function RoomPanel({ decor, house, n }: { decor: Decorating; house: House; n: number }) {
  const room = house.rooms[n]!;
  const set = (s: Parameters<typeof setRoom>[2]) => decor.apply((h) => setRoom(h, n, s, decor.gate));
  const kinds = Object.keys(ROOM_KINDS) as RoomKind[];
  return (
    <section aria-label="La pièce">
      <Top title={ROOM_KINDS[room.t]} onClose={() => decor.select(null)} />
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => decor.apply((h) => furnishRoom(h, n), "Rien de plus ne tient dans cette pièce.")}>
          La meubler d&apos;un coup
        </Button>
        <Button variant="ghost" onClick={() => decor.apply((h) => tidy(h, "in", n), "Cette pièce est déjà vide.")}>
          Tout ranger
        </Button>
        {house.rooms.length > 1 && (
          <Button
            variant="ghost"
            onClick={() => {
              if (decor.apply((h) => removeRoom(h, n, decor.gate), "Cette pièce relie les autres : retire d'abord celles du bout.")) decor.select(null);
            }}
          >
            Retirer la pièce
          </Button>
        )}
      </div>
      <Words title="C'est" names={kinds.map((k) => ROOM_KINDS[k])} value={kinds.indexOf(room.t)} onPick={(v) => set({ t: kinds[v]! })} />
      <Dots title="Murs" names={INSIDE_NAMES} colors={INSIDE_COLORS} value={room.w} onPick={(w) => set({ w })} />
      <Dots title="Sol" names={FLOOR_NAMES} colors={FLOOR_COLORS} value={room.f} onPick={(f) => set({ f })} />
    </section>
  );
}

const sameRooms = (h: House, cells: [number, number][]) => cells.length === h.rooms.length && cells.every(([x, y]) => h.rooms.some((a) => a.x === x && a.y === y));

function Outside({ decor, house, tab, portraits, festivity }: { decor: Decorating; house: House; tab: Tab; portraits: Portraits | null; festivity: Festivity | null }) {
  const drawn = useDrawn(PLANS.length, !!portraits && tab === "Maison");
  const set = (s: Parameters<typeof dress>[1]) => decor.apply((h) => dress(h, s));
  if (tab === "Murs")
    return (
      <>
        <Words title="Façade" names={CLADDINGS} value={house.clad} onPick={(clad) => set({ clad })} />
        <Dots title="Couleur" names={WALL_COLOR_NAMES} colors={WALL_COLORS} value={house.wall} onPick={(wall) => set({ wall })} />
        <Words title="Ouvertures" names={OPENINGS} value={house.win} onPick={(win) => set({ win })} />
        <Dots title="Cadres" names={FRAME_NAMES} colors={FRAMES} value={house.fr} onPick={(fr) => set({ fr })} />
      </>
    );
  if (tab === "Toit")
    return (
      <>
        <Words title="Forme" names={ROOF_SHAPES} value={house.sh} onPick={(sh) => set({ sh })} />
        <Dots title="Couleur" names={ROOF_COLOR_NAMES} colors={ROOF_COLORS} value={house.roof} onPick={(roof) => set({ roof })} />
      </>
    );
  return (
    <>
      <p className="text-sm text-muted">Attrape la maison et pose-la où tu veux sur la grille. Les flèches la déplacent d&apos;une case, et le jardin lui fait de la place.</p>
      <Pad decor={decor}>
        <Button onClick={() => decor.turn()}>Tourner la maison</Button>
      </Pad>
      <Words title="Niveaux" names={["Plain-pied", "Avec un étage"]} value={house.lv - 1} onPick={(v) => set({ lv: v + 1 })} />
      {festivity === "noel" && <Words title="Guirlandes de Noël" names={["Sans", "Avec"]} value={house.lights === false ? 0 : 1} onPick={(v) => set({ lights: v === 1 })} />}
      <Words title="Clôture" names={FENCES} value={house.fence} onPick={(fence) => set({ fence })} />
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-semibold">Forme</legend>
        <p className="mb-2 text-sm text-muted">Le plan change aussi dedans.</p>
        <div className="grid grid-cols-3 gap-2">
          {PLANS.map(([name, cells], i) => (
            <Card
              key={name}
              name={name}
              on={sameRooms(house, cells)}
              src={portraits && i < drawn ? portraits.houseThumb({ ...house, rooms: cells.map(([x, y]) => ({ x, y, t: x || y ? "chambre" : "salon", w: 0, f: 0 })), items: [], yard: [], store: [], ystore: [], dogs: [], hr: 0 }) : null}
              onClick={() => decor.apply((h) => setRooms(h, cells, decor.gate), "Cette forme ne tient pas sur le terrain.")}
            />
          ))}
        </div>
      </fieldset>
    </>
  );
}

function Dogs({ decor, house }: { decor: Decorating; house: House }) {
  const { dogs } = house;
  const save = (list: House["dogs"]) => decor.apply((h) => setDogs(h, list));
  return (
    <>
      <p className="text-sm text-muted">Il se promène au village et chez toi. Son panier est dedans.</p>
      <ul className="mt-3 space-y-4">
        {dogs.map((d, i) => (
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
                    if (n !== d.n) save(dogs.map((o, j) => (j === i ? { ...o, n } : o)));
                  }}
                  className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-ground px-3 text-base font-normal"
                />
              </label>
              <Button variant="ghost" onClick={() => save(dogs.filter((_, j) => j !== i))}>
                Retirer
              </Button>
            </div>
            <Dots title="Pelage" names={COAT_NAMES} colors={COATS.map((c) => c[0]!)} value={d.c} onPick={(c) => save(dogs.map((o, j) => (j === i ? { ...o, c } : o)))} />
          </li>
        ))}
      </ul>
      {dogs.length < MAX_DOGS && (
        <Button variant="ghost" className="mt-3" onClick={() => save([...dogs, { n: "", c: dogs.length }])}>
          Ajouter un chien
        </Button>
      )}
    </>
  );
}
