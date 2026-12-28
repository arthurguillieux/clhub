"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { Button } from "@/core/ui/components/Button";
import { toast } from "@/core/ui/components/Toaster";
import { prizesAction } from "../actions";
import { choicesOf, FURNITURE, furniture, garden, GARDEN, PIECE_COLOR_NAMES, PIECE_COLORS, STYLE_NAMES, WOOD_NAMES, WOODS, type Festivity, type Piece } from "../domain/catalog";
import { pieceKey } from "../domain/chests";
import { addPiece, dress, emptyStore, firstWalls, furnishRoom, nameOfPiece, paintPiece, putBackAll, removeRoom, restyle, restyleRoom, setRoom, setRooms, tidy, tintPiece, type Where } from "../domain/edit";
import {
  CLADDINGS, FENCES, FLOORS, FRAME_NAMES, FRAMES, INSIDE_COLORS, INSIDE_NAMES, MAX_ROOMS, OPENINGS, PLANS, ROOF_COLOR_NAMES, ROOF_COLORS, ROOF_SHAPES, piecesOf, ROOM_KINDS, STAIRS, WALL_COLOR_NAMES, WALL_COLORS, type House, type Placed, type RoomKind,
} from "../domain/house";
import { allCells, facesOf, paintFloor, paintWalls } from "../domain/paint";
import { firstPanes, panesMoved } from "../domain/panes";
import { isWon, prizeKey, PRIZES, type Progress } from "../domain/prizes";
import { asleep } from "../domain/seasonal";
import { opensTo } from "../domain/sites";
import { upstairs } from "../domain/storey";
import type { HomeGnome, VillageHome } from "../types";
import { useSaveTrouble, useVillageData, type loadEngine } from "./store";
import { useDrawn } from "./useDrawn";
import { numberOf, type Decorating } from "./useDecorating";

type Engine = Awaited<ReturnType<typeof loadEngine>>;
type Portraits = typeof import("../engine/portraits");

const pieceOf = (where: Where, k: string) => (where === "in" ? furniture(k) : garden(k));
const catalogOf = (where: Where) => (where === "in" ? FURNITURE : GARDEN) as Record<string, Piece>;
const SHELVES: [name: string, kinds: string][] = [
  ["Salon", "canape fauteuil pouf table manger tapis chem lampe tv piano biblio liege"],
  ["Plantes", "monstera figuier oiseau palmier fougere calathea oxalis pilea orchidee sanse cactus grasses pothos plante"],
  ["Chambre", "lit berceau armoire commode bureau"],
  ["Au mur", "cadres etagere miroir rideaux horloge pothos liege"],
  ["Cuisine", "fourneau frigo ilot lavevaisselle microondes grillepain bouilloire robotpatissier ardoise recettes"],
  ["Café", "cafegrains cafedosettes cafefiltre cafeitalienne percolateur"],
  ["Salle de bain", "baignoire douche lavabo wc machine sechelinge"],
  ["Loisirs", "borne photo"],
  ["Animaux", "panier gamelle bocal aqua grandaqua"],
];
const shelved = new Set(SHELVES.flatMap(([, k]) => k.split(" ")));
const named = (where: Where) => Object.entries(catalogOf(where)).flatMap(([k, p]) => (p.n && !p.dec && !p.prize && !p.gift && !p.made && k !== "tableau" && k !== STAIRS ? [k] : []));
/** What the catalogue shows all year, inside or in the garden: whatever isn't on a shelf goes to the last one. */
const CATALOGUE: Record<Where, [string, string[]][]> = {
  in: [...SHELVES.map(([n, k]): [string, string[]] => [n, k.split(" ")]), ["Et aussi", named("in").filter((k) => !shelved.has(k))] as [string, string[]]].filter(([, k]) => k.length),
  out: [["Jardin", named("out")]],
};
const FEASTS: Record<Festivity, { name: string; of: string; back: string }> = { noel: { name: "Noël", of: "de Noël", back: "le 1er décembre" }, hall: { name: "Halloween", of: "d'Halloween", back: "le 1er octobre" } };
const TO_PLACE = "À placer";
const TO_WIN = "À gagner";
const GNOMES = "Nains de jardin";
const HOUSE = "La maison";
const FACADE = "Façade";
const ROOF = "Toit";
const PAINT = "Peinture";
const WALLS = "Murs";
const WINDOWS = "Fenêtres";
const ABOVE = "Étage";

interface Props {
  decor: Decorating;
  engine: RefObject<Engine | null>;
  mine: VillageHome;
  portraits: Portraits | null;
  festivity: Festivity | null;
  /** What the chests have brought (« in:cage »). */
  granted: string[];
  /** What covers the bottom of the picture. */
  tray: Ref<HTMLElement>;
}

/** Decorating my home: a bar at the top, a tray of objects at the bottom, and a bubble beside what is touched. What is moved is moved on the picture itself. */
export function Decorate({ decor, engine, mine, portraits, festivity, granted, tray }: Props) {
  const { where, sel, tool } = decor;
  const trouble = useSaveTrouble();
  const progress = useProgress();
  const [chosen, setChosen] = useState<string | null>(null);
  const [style, setStyle] = useState(0);
  /** Nothing has been touched yet: how to is said once. */
  const [fresh, setFresh] = useState(true);
  if (sel && fresh) setFresh(false);
  if (!where) return null;
  const house = (decor.up && upstairs(mine.house)) || mine.house;
  const piece = sel && /^(yard|it):/.test(sel) ? house[where === "in" ? "items" : "yard"][numberOf(sel)] : undefined;
  const room = sel?.startsWith("room:") ? house.rooms[numberOf(sel)] : undefined;

  return (
    <>
      <TopBar decor={decor} house={house} where={where} festivity={festivity} engine={engine} />
      {where === "in" && upstairs(mine.house) && <Floors decor={decor} />}
      {trouble && (
        <p role="status" className="absolute inset-x-0 top-17 mx-auto w-fit max-w-[92%] rounded-full bg-[#0c0c14]/85 px-4 py-2 text-xs text-white">
          Pas encore enregistré : le CLHUB ne répond pas. Nouvel essai dans un instant.
        </p>
      )}
      {decor.warning > 0 && <Farewell decor={decor} />}
      {fresh && !decor.growing && !decor.warning && (
        <p className="pointer-events-none absolute inset-x-0 bottom-[calc(15rem+0.75rem)] mx-auto w-fit max-w-[92%] rounded-2xl bg-white px-4 py-2 text-center text-sm font-semibold text-[#0c0c14] shadow-xl">Touche un objet pour le changer, garde le doigt dessus pour le déplacer.</p>
      )}
      {(piece || room || sel === "house") && <Bubble key={sel} decor={decor} engine={engine} where={where} piece={piece} house={house} />}
      <aside ref={tray} aria-label="Décorer" className="vg-tray absolute inset-x-0 bottom-0 mx-auto flex h-60 max-w-5xl flex-col rounded-t-3xl border border-b-0 border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl">
        {decor.growing ? (
          <div className="grid flex-1 place-content-center justify-items-center gap-3 px-6 text-center text-sm">
            <p>Touche un « + » : la nouvelle pièce s&apos;y construit, et la maison grandit aussi dehors.</p>
            <Button variant="ghost" className="min-h-11" onClick={() => decor.grow(false)}>
              Ne rien ajouter
            </Button>
          </div>
        ) : piece && tool ? (
          <PieceTray key={sel! + tool} decor={decor} where={where} piece={piece} portraits={portraits} />
        ) : room ? (
          <RoomTray
            key={sel}
            decor={decor}
            house={house}
            n={numberOf(sel)}
            paint={() => {
              decor.select(null);
              setChosen(PAINT);
            }}
          />
        ) : (
          <Catalogue decor={decor} engine={engine} house={house} where={where} portraits={portraits} festivity={festivity} granted={granted} progress={progress} chosen={sel === "house" && ![HOUSE, FACADE, ROOF].includes(chosen ?? "") ? HOUSE : chosen} choose={setChosen} style={style} setStyle={setStyle} />
        )}
      </aside>
    </>
  );
}

const DARK = "bg-[#0c0c14]/85 text-white shadow-xl";

const MenuRow = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} className="min-h-11 rounded-xl px-3 text-left font-semibold hover:bg-white/15">
    {children}
  </button>
);

/** Which floor one decorates. */
const Floors = ({ decor }: { decor: Decorating }) => (
  <div role="group" aria-label="Quel niveau" className={`absolute top-16 left-2 flex rounded-full p-0.5 text-sm md:top-17 md:left-3 ${DARK}`}>
    {([false, true] as const).map((up) => (
      <button key={String(up)} type="button" aria-pressed={decor.up === up} onClick={() => decor.up !== up && decor.climb(up)} className={`min-h-10 rounded-full px-3 font-semibold ${decor.up === up ? "bg-white text-[#0c0c14]" : ""}`}>
        {up ? "Étage" : "Rez-de-chaussée"}
      </button>
    ))}
  </div>
);

/** Without a staircase nobody goes up any more: said before, never after. */
function Farewell({ decor }: { decor: Decorating }) {
  const n = decor.warning;
  return (
    <div role="alertdialog" aria-label="Ranger l'étage" className="absolute inset-x-0 bottom-[calc(15rem+0.75rem)] z-10 mx-auto flex w-[min(92%,26rem)] flex-col gap-3 rounded-2xl bg-white p-4 text-sm text-[#0c0c14] shadow-xl">
      <p>
        Sans escalier, on ne peut plus monter. {n === 1 ? "Le meuble de l'étage ira" : `Les ${n} meubles de l'étage iront`} dans « {TO_PLACE} », et {n === 1 ? "reviendra là-haut" : "reviendront là-haut"}{" "}avec l&apos;escalier.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" autoFocus onClick={() => decor.answer(false)}>
          Garder l&apos;étage
        </Button>
        <button type="button" onClick={() => decor.answer(true)} className="min-h-11 rounded-full border border-[#0c0c14]/25 px-4 font-semibold">
          Ranger l&apos;étage
        </button>
      </div>
    </div>
  );
}

function TopBar({ decor, house, where, festivity, engine }: { decor: Decorating; house: House; where: Where; festivity: Festivity | null; engine: RefObject<Engine | null> }) {
  const [more, setMore] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!more) return;
    const away = (e: PointerEvent) => menu.current?.contains(e.target as Node) || setMore(false);
    // Escape closes the menu, and only that.
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      setMore(false);
    };
    addEventListener("pointerdown", away);
    addEventListener("keydown", key, true);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", key, true);
    };
  }, [more]);
  const resting = (Object.keys(FEASTS) as Festivity[]).map((f) => ({ f, n: house[where === "in" ? "store" : "ystore"].filter((o) => pieceOf(where, o.k)?.dec === f && asleep(f, festivity)).length })).filter((r) => r.n);
  /** Does it, and closes the menu. */
  const then = (f: () => void) => () => {
    setMore(false);
    f();
  };
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-2 text-sm md:p-3">
      <div role="group" aria-label="Où" className={`pointer-events-auto flex rounded-full p-0.5 ${DARK}`}>
        {(["in", "out"] as const).map((w) => (
          <button key={w} type="button" aria-pressed={where === w} onClick={() => where !== w && decor.start(w)} className={`min-h-10 rounded-full px-3 font-semibold ${where === w ? "bg-white text-[#0c0c14]" : "hover:bg-white/15"}`}>
            {w === "out" ? "Dehors" : "Dedans"}
          </button>
        ))}
      </div>
      <div className="flex gap-1">
        <button type="button" aria-label="Annuler" title="Annuler" disabled={!decor.undoable} onClick={decor.undo} className={`pointer-events-auto grid h-11 w-11 place-items-center rounded-full text-xl disabled:text-white/40 ${DARK}`}>
          ↶
        </button>
        <div ref={menu} className="pointer-events-auto relative">
          <button type="button" aria-label="Autres réglages" title="Autres réglages" aria-expanded={more} onClick={() => setMore(!more)} className={`grid h-11 w-11 place-items-center rounded-full text-xl font-bold ${DARK}`}>
            …
          </button>
          {more && (
            <div className={`absolute top-13 right-0 z-10 flex w-64 flex-col rounded-2xl bg-[#0c0c14] p-1.5 text-white shadow-xl`}>
              {where === "in" && !decor.up && house.rooms.length < MAX_ROOMS && <MenuRow onClick={then(() => decor.grow(true))}>Agrandir la maison</MenuRow>}
              {house[where === "in" ? "items" : "yard"].length > 0 && <MenuRow onClick={then(() => decor.apply((h) => tidy(h, where)))}>{decor.up ? "Tout ranger à l'étage" : where === "in" ? "Tout ranger dedans" : "Tout ranger dehors"}</MenuRow>}
              <MenuRow onClick={then(() => engine.current?.turnView(Math.PI / 4))}>Tourner la vue</MenuRow>
              {where === "out" && (
                <div role="group" aria-label="Placement" className="m-1.5 flex rounded-full bg-white/10 p-0.5">
                  {([true, false] as const).map((yes) => (
                    <button key={String(yes)} type="button" aria-pressed={decor.grid === yes} onClick={() => decor.setGrid(yes)} className={`min-h-10 flex-1 rounded-full font-semibold ${decor.grid === yes ? "bg-white text-[#0c0c14]" : "hover:bg-white/15"}`}>
                      {yes ? "Sur la grille" : "Libre"}
                    </button>
                  ))}
                </div>
              )}
              {resting.map(({ f, n }) => (
                <p key={f} className="px-3 py-2 text-xs text-white/75">
                  {n === 1 ? `Ta déco ${FEASTS[f].of} est rangée : elle revient à sa place` : `Tes ${n} décos ${FEASTS[f].of} sont rangées : elles reviennent à leur place`} {FEASTS[f].back}.
                </p>
              ))}
              {/* On a computer only: a phone has no keyboard. */}
              <p className="hidden px-3 py-2 text-xs text-white/75 md:block">Au clavier : les flèches déplacent, R tourne, Suppr retire, Ctrl + Z annule.</p>
            </div>
          )}
        </div>
        <Button className="pointer-events-auto min-h-11 px-3.5 shadow-xl" onClick={decor.stop}>
          Terminer
        </Button>
      </div>
    </div>
  );
}

const ARROWS = [
  ["l", "Vers la gauche", "←"],
  ["u", "Vers le haut", "↑"],
  ["d", "Vers le bas", "↓"],
  ["r", "Vers la droite", "→"],
] as const;

const BubbleButton = ({ sign, on, label, onClick, children }: { sign: string; on?: boolean; label?: string; onClick: () => void; children: string }) => (
  <button type="button" aria-label={label} aria-pressed={on} onClick={onClick} className={`min-h-13 min-w-14 rounded-xl px-1.5 text-[11px] font-semibold ${on ? "bg-white/25" : "hover:bg-white/15"}`}>
    <span aria-hidden="true" className="block text-lg leading-6">
      {sign}
    </span>
    {children}
  </button>
);

/** Beside what is chosen, wherever it is on the picture: engine/village.js carries it along. */
function Bubble({ decor, engine, where, piece, house }: { decor: Decorating; engine: RefObject<Engine | null>; where: Where; piece: Placed | undefined; house: House }) {
  const box = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const running = engine.current;
    running?.hang(box.current);
    return () => running?.hang(null);
  }, [engine]);
  const n = numberOf(decor.sel);
  const can = piece && choicesOf(where, piece);
  const kind = piece && pieceOf(where, piece.k);
  return (
    <div ref={box} role="group" aria-label={piece ? nameOfPiece(where, piece.k) : decor.sel === "house" ? HOUSE : "La pièce"} className={`absolute top-0 left-0 z-[1] rounded-2xl p-1 ${DARK}`} style={{ visibility: "hidden" }}>
      <div className="flex justify-center">
        {piece ? (
          <>
            <BubbleButton sign="↻" onClick={() => decor.turn(1)}>
              Tourner
            </BubbleButton>
            {(can!.c || can!.t || can!.b) && (
              <BubbleButton sign="🎨" on={decor.tool === "color"} onClick={() => decor.setTool(decor.tool === "color" ? null : "color")}>
                Couleur
              </BubbleButton>
            )}
            {kind?.sty && (
              <BubbleButton sign="🛋️" on={decor.tool === "style"} onClick={() => decor.setTool(decor.tool === "style" ? null : "style")}>
                Style
              </BubbleButton>
            )}
            <BubbleButton sign="✕" onClick={decor.remove}>
              Retirer
            </BubbleButton>
          </>
        ) : decor.sel === "house" ? (
          <BubbleButton sign="↻" label="Tourner la maison" onClick={() => decor.turn()}>
            Tourner
          </BubbleButton>
        ) : (
          <>
            <BubbleButton sign="🛋️" label="La meubler d'un coup" onClick={() => decor.apply((h) => furnishRoom(h, n), "Rien de plus ne tient dans cette pièce.")}>
              Meubler
            </BubbleButton>
            <BubbleButton sign="📦" label="Tout ranger dans la pièce" onClick={() => decor.apply((h) => tidy(h, "in", n), "Cette pièce est déjà vide.")}>
              Tout ranger
            </BubbleButton>
            {house.rooms.length > 1 && !decor.up && (
              <BubbleButton
                sign="✕"
                label="Retirer la pièce"
                onClick={() => {
                  if (decor.apply((h) => removeRoom(h, n, decor.gate), "Cette pièce relie les autres : retire d'abord celles du bout.")) decor.select(null);
                }}
              >
                Retirer
              </BubbleButton>
            )}
          </>
        )}
        {(piece || decor.sel === "house") && (
          <button type="button" aria-label="Plus de gestes" title="Plus de gestes" aria-expanded={more} onClick={() => setMore(!more)} className="min-h-13 w-9 rounded-xl text-xl font-bold hover:bg-white/15">
            …
          </button>
        )}
      </div>
      {more && (
        <div role="group" aria-label="Déplacer" className="mt-1 flex flex-wrap justify-center gap-0.5 border-t border-white/20 pt-1">
          {ARROWS.map(([way, name, sign]) => (
            <button key={way} type="button" aria-label={name} onClick={() => decor.nudge(way)} className="grid h-11 w-11 place-items-center rounded-xl text-lg hover:bg-white/15">
              {sign}
            </button>
          ))}
          {piece && where === "out" && !decor.grid && (
            <button type="button" aria-label="Tourner vers la gauche" onClick={() => decor.turn(-1)} className="grid h-11 w-11 place-items-center rounded-xl text-lg hover:bg-white/15">
              ↺
            </button>
          )}
          {piece && piece.k !== "tableau" && !kind?.one && (
            <button type="button" onClick={decor.copy} className="min-h-11 w-full rounded-xl px-3 text-sm font-semibold hover:bg-white/15">
              Le même en plus
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ───────── The tray ─────────

/** Slides under the thumb; with a mouse, its wheel does it. */
const Strip = ({ children, label }: { children: ReactNode; label: string }) => (
  <div role="group" aria-label={label} onWheel={(e) => !e.deltaX && (e.currentTarget.scrollLeft += e.deltaY)} className="vg-strip flex min-h-0 flex-1 items-start gap-2 overflow-x-auto px-3 pt-1 pb-3">
    {children}
  </div>
);
const Back = ({ title, onClose }: { title: string; onClose: () => void }) => (
  <div className="flex shrink-0 items-center gap-1 px-2 pt-2 pb-1">
    <button type="button" aria-label="Revenir aux objets" title="Revenir aux objets" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full text-xl hover:bg-surface-raised">
      ‹
    </button>
    <h2 className="font-display text-base font-extrabold">{title}</h2>
  </div>
);
const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="shrink-0 pr-4">
    <legend className="mb-2 text-sm font-semibold text-muted">{title}</legend>
    <div className="flex gap-2">{children}</div>
  </fieldset>
);
const Word = ({ on, label, onClick, children }: { on?: boolean; label?: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${on ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}>
    {children}
  </button>
);
const Words = ({ title, names, value, onPick }: { title: string; names: readonly string[]; value: number; onPick: (v: number) => void }) => (
  <Group title={title}>
    {names.map((name, v) => (
      <Word key={name} on={value === v} onClick={() => onPick(v)}>
        {name}
      </Word>
    ))}
  </Group>
);
const Dots = ({ title, names, colors, value, onPick, children }: { title: string; names: readonly string[]; colors: readonly string[]; value: number | undefined; onPick: (v: number) => void; children?: ReactNode }) => (
  <Group title={title}>
    {children}
    {colors.map((c, v) => (
      <button key={c} type="button" aria-pressed={value === v} aria-label={names[v]} title={names[v]} onClick={() => onPick(v)} className={`h-11 w-11 shrink-0 rounded-full border-2 ${value === v ? "border-primary ring-2 ring-primary/50" : "border-line"}`} style={{ background: c }} />
    ))}
  </Group>
);

function Card({ name, src, on, count, label, note, faded, onClick }: { name: string; src: string | null; on?: boolean; count?: number; label?: string; note?: string; faded?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={`relative flex shrink-0 flex-col items-center rounded-xl border bg-surface-raised p-1 ${note ? "w-34" : "w-23"} ${on ? "border-primary ring-1 ring-primary" : "border-line hover:border-primary/50"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
      {src ? <img src={src} alt="" draggable={false} className={`h-19 w-19 ${faded ? "opacity-60" : ""}`} /> : <span className="h-19 w-19" />}
      <span className="text-center text-xs leading-tight">{name}</span>
      {note && <span className="mt-0.5 text-center text-[11px] leading-tight text-muted">{note}</span>}
      {!!count && count > 1 && (
        <span aria-hidden="true" className="absolute top-1 right-1 rounded-full bg-primary px-1.5 text-xs font-bold text-primary-ink">
          {count}
        </span>
      )}
    </button>
  );
}

/** The styles, or the colours, of the chosen piece. */
function PieceTray({ decor, where, piece, portraits }: { decor: Decorating; where: Where; piece: Placed; portraits: Portraits | null }) {
  const n = numberOf(decor.sel);
  const name = nameOfPiece(where, piece.k);
  const drawn = useDrawn(STYLE_NAMES.length, !!portraits && decor.tool === "style");
  const can = choicesOf(where, piece);
  const back = () => decor.setTool(null);
  if (decor.tool === "style")
    return (
      <>
        <Back title={`${name} : style`} onClose={back} />
        <Strip label="Style">
          {STYLE_NAMES.map((s, v) => (
            <Card key={s} name={s} on={(piece.s ?? 0) === v} src={portraits && v < drawn ? portraits.pieceThumb(where, piece.k, piece.c, piece.t, piece.b, v || undefined) : null} onClick={() => decor.apply((h) => restyle(h, n, v), "Il est trop haut pour cet endroit.")} />
          ))}
        </Strip>
      </>
    );
  const plain = (what: "t" | "b", label: string) => (
    <Word on={piece[what] === undefined} label={label} onClick={() => decor.apply((h) => tintPiece(h, where, n, what, null))}>
      D&apos;origine
    </Word>
  );
  return (
    <>
      <Back title={`${name} : couleur`} onClose={back} />
      <Strip label="Couleur">
        {can.c && <Dots title="Couleur" names={PIECE_COLOR_NAMES} colors={PIECE_COLORS} value={piece.c} onPick={(c) => decor.apply((h) => paintPiece(h, where, n, c))} />}
        {can.t && (
          <Dots title="Couleur" names={PIECE_COLOR_NAMES} colors={PIECE_COLORS} value={piece.t} onPick={(t) => decor.apply((h) => tintPiece(h, where, n, "t", t))}>
            {plain("t", "Couleur d'origine")}
          </Dots>
        )}
        {can.b && (
          <Dots title="Bois" names={WOOD_NAMES} colors={WOODS} value={piece.b} onPick={(b) => decor.apply((h) => tintPiece(h, where, n, "b", b))}>
            {plain("b", "Bois d'origine")}
          </Dots>
        )}
        {!can.c && !can.t && !can.b && <p className="text-sm text-muted">Dans ce style, sa couleur ne change pas.</p>}
      </Strip>
    </>
  );
}

function RoomTray({ decor, house, n, paint }: { decor: Decorating; house: House; n: number; paint: () => void }) {
  const room = house.rooms[n]!;
  const kinds = Object.keys(ROOM_KINDS) as RoomKind[];
  return (
    <>
      <Back title={ROOM_KINDS[room.t]} onClose={() => decor.select(null)} />
      <Strip label="La pièce">
        <Group title="Couleurs">
          <Word onClick={paint}>Peindre le sol et les murs</Word>
        </Group>
        <Words title="Tous ses meubles en" names={STYLE_NAMES} value={-1} onPick={(s) => decor.apply((h) => restyleRoom(h, n, s), "Rien à changer dans cette pièce.")} />
        <Words title="C'est" names={kinds.map((k) => ROOM_KINDS[k])} value={kinds.indexOf(room.t)} onPick={(v) => decor.apply((h) => setRoom(h, n, kinds[v]!, decor.gate))} />
      </Strip>
    </>
  );
}

/** What this home has won so far, asked for when one starts decorating. */
function useProgress(): Progress | null {
  const [progress, setProgress] = useState<Progress | null>(null);
  useEffect(() => {
    let here = true;
    prizesAction().then(
      (p) => here && setProgress(p),
      () => {},
    );
    return () => {
      here = false;
    };
  }, []);
  return progress;
}

interface CatalogueProps extends Pick<Props, "decor" | "engine" | "portraits" | "festivity" | "granted"> {
  house: House;
  where: Where;
  progress: Progress | null;
  chosen: string | null;
  choose: (shelf: string) => void;
  style: number;
  setStyle: (s: number) => void;
}
function Catalogue({ decor, engine, house, where, portraits, festivity, granted, progress, chosen, choose, style, setStyle }: CatalogueProps) {
  const got = (k: string) => granted.includes(pieceKey(where, k));
  const drowsy = (k: string) => asleep(pieceOf(where, k)?.dec, festivity);
  const all = Object.entries(catalogOf(where));
  const feast = festivity ? all.flatMap(([k, p]) => (p.dec === festivity && got(k) ? [k] : [])) : [];
  const gnomes = useVillageData()?.gnomes ?? [];
  const gifts = all.flatMap(([k, p]) => (p.gift && got(k) ? [k] : []));
  const store = house[where === "in" ? "store" : "ystore"].map((o, i) => ({ ...o, i })).filter((o) => !drowsy(o.k));
  const shelves: [name: string, kinds: string[]][] = [
    ...(store.length ? [[TO_PLACE, []] as [string, string[]]] : []),
    ...(gifts.length ? [["Reçus", gifts] as [string, string[]]] : []),
    ...(festivity && feast.length ? [[FEASTS[festivity].name, feast] as [string, string[]]] : []),
    ...CATALOGUE[where].slice(0, 1),
    ...(where === "in" ? [PAINT, WALLS, WINDOWS, ABOVE].map((n): [string, string[]] => [n, []]) : []),
    ...CATALOGUE[where].slice(1),
    ...(gnomes.length ? [[GNOMES, []] as [string, string[]]] : []),
    ...(where === "out" ? [HOUSE, FACADE, ROOF].map((n): [string, string[]] => [n, []]) : []),
    [TO_WIN, []],
  ];
  const [name, kinds] = shelves.find(([n]) => n === chosen) ?? shelves[0]!;
  const styled = kinds.some((k) => pieceOf(where, k)?.sty);
  const add = (k: string, stored?: number, n?: string) => {
    if (where === "in" && furniture(k)?.one && piecesOf(house).some((o) => o.k === k)) return toast(`${furniture(k)?.n} : une seule par maison.`);
    const why = pieceOf(where, k)?.wall && where === "in" ? "Il n'y a plus de place sur les murs du fond." : where === "in" ? "Il n'y a plus de place dedans." : "Il n'y a plus de place sur le terrain.";
    const like = { ...(style && pieceOf(where, k)?.sty ? { s: style } : {}), ...(n ? { n } : {}) };
    const done = decor.apply((h) => addPiece(h, where, k, engine.current?.spot() ?? [6, 6], decor.gate, stored, decor.step, like), why);
    if (done) decor.select(`${where === "in" ? "it" : "yard"}:${done.at}`);
  };
  const props = { decor, house, where, portraits };
  return (
    <>
      <div role="tablist" aria-label="Objets" className="vg-strip flex shrink-0 gap-1 overflow-x-auto px-2 pt-2">
        {shelves.map(([n]) => (
          <button key={n} type="button" role="tab" aria-selected={n === name} onClick={() => choose(n)} className={`min-h-11 shrink-0 rounded-full px-3.5 text-sm font-semibold ${n === name ? "bg-surface-raised text-ink ring-1 ring-line" : "text-muted hover:text-ink"}`}>
            {n}
            {n === TO_WIN && <span aria-hidden="true"> 🔒</span>}
            {n === TO_PLACE && <span className="ml-1.5 rounded-full bg-primary px-1.5 text-xs text-primary-ink">{store.length}</span>}
          </button>
        ))}
      </div>
      {styled && (
        <div role="group" aria-label="Style des meubles" className="vg-strip flex shrink-0 gap-1 overflow-x-auto px-3 text-sm">
          {STYLE_NAMES.map((s, v) => (
            <button key={s} type="button" aria-pressed={style === v} onClick={() => setStyle(v)} className={`min-h-11 shrink-0 border-b-2 px-2 ${style === v ? "border-primary font-semibold text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {s}
            </button>
          ))}
        </div>
      )}
      {name === TO_PLACE ? (
        <Store key={where} {...props} store={store} drowsy={drowsy} onAdd={add} />
      ) : name === TO_WIN ? (
        <Prizes key={where} {...props} progress={progress} onAdd={add} />
      ) : name === GNOMES ? (
        <Gnomes gnomes={gnomes} portraits={portraits} onAdd={(code) => add("nain", undefined, code)} />
      ) : kinds.length ? (
        <Objects key={name + (styled ? style : "")} {...props} name={name} kinds={kinds} style={style} onAdd={add} />
      ) : name === ABOVE ? (
        <Above {...props} onAdd={() => add(STAIRS)} />
      ) : name === WALLS ? (
        <Walls decor={decor} house={house} />
      ) : name === WINDOWS ? (
        <Windows decor={decor} house={house} />
      ) : where === "in" ? (
        <Paint decor={decor} />
      ) : (
        <Outside key={name} {...props} tab={name} festivity={festivity} />
      )}
    </>
  );
}

interface ShelfProps {
  decor: Decorating;
  house: House;
  where: Where;
  portraits: Portraits | null;
}
function Objects({ where, portraits, name, kinds, style, onAdd }: ShelfProps & { name: string; kinds: string[]; style: number; onAdd: (k: string) => void }) {
  const drawn = useDrawn(kinds.length, !!portraits);
  return (
    <Strip label={name}>
      {kinds.map((k, i) => (
        <Card key={k} name={nameOfPiece(where, k)} src={portraits && i < drawn ? portraits.pieceThumb(where, k, 0, undefined, undefined, (pieceOf(where, k)?.sty && style) || undefined) : null} onClick={() => onAdd(k)} />
      ))}
    </Strip>
  );
}

/** Those that came out of the kiln of L'Atelier: each as many times as one likes. */
function Gnomes({ gnomes, portraits, onAdd }: { gnomes: HomeGnome[]; portraits: Portraits | null; onAdd: (code: string) => void }) {
  const drawn = useDrawn(gnomes.length, !!portraits);
  return (
    <Strip label={GNOMES}>
      {gnomes.map((g, i) => (
        <Card key={g.id} name={g.name} src={portraits && i < drawn ? portraits.gnomeThumb(g.code) : null} onClick={() => onAdd(g.code)} />
      ))}
    </Strip>
  );
}

/** The way to a floor above: a storey, its staircase, then going up to furnish it. */
function Above({ decor, house, portraits, onAdd }: ShelfProps & { onAdd: () => void }) {
  if (decor.up)
    return (
      <div className="flex flex-1 flex-col items-start gap-3 overflow-y-auto px-4 pt-2 pb-3 text-sm">
        <p>Tu décores l&apos;étage. L&apos;escalier se déplace depuis le rez-de-chaussée, et les pièces d&apos;ici suivent celles d&apos;en bas.</p>
        <Word onClick={() => decor.climb(false)}>Décorer le rez-de-chaussée</Word>
      </div>
    );
  if (house.items.some((o) => o.k === STAIRS))
    return (
      <div className="flex flex-1 flex-col items-start gap-3 overflow-y-auto px-4 pt-2 pb-3 text-sm">
        <p>L&apos;escalier est posé : l&apos;étage est à toi. Il se meuble et se peint comme le reste.</p>
        <Word onClick={() => decor.climb(true)}>Décorer l&apos;étage</Word>
      </div>
    );
  return (
    <Strip label={ABOVE}>
      {house.lv === 2 ? (
        <>
          <Card name="Escalier" src={portraits?.pieceThumb("in", STAIRS) ?? null} onClick={onAdd} />
          <p className="w-64 shrink-0 text-sm text-muted">Pose l&apos;escalier où tu veux dans la partie la plus large de la maison : il mène à un étage vide, à meubler comme le reste.</p>
        </>
      ) : (
        <div className="flex w-72 shrink-0 flex-col items-start gap-3 text-sm">
          <p>Ta maison est de plain-pied. Avec un étage, elle grandit aussi dehors, et tu pourras poser un escalier.</p>
          <Word onClick={() => decor.apply((h) => dress(h, { lv: 2 }))}>Ajouter un étage</Word>
        </div>
      )}
    </Strip>
  );
}

/** While this shelf is open, a finger on the picture builds the inner walls, or takes them down. */
function Walls({ decor, house }: Pick<ShelfProps, "decor" | "house">) {
  const wall = useEffectEvent(decor.wall);
  useEffect(() => {
    wall(true);
    return () => wall(false);
  }, []);
  return (
    <div className="flex flex-1 flex-col items-start gap-3 overflow-y-auto px-4 pt-2 pb-3 text-sm">
      <p>Glisse sur les lignes du sol : un mur se monte. Repasse sur un mur : il s&apos;enlève, ou une ouverture s&apos;y fait.</p>
      <p className="text-muted">
        <span className="md:hidden">Avec deux doigts, tu déplaces la vue.</span>
        <span className="hidden md:inline">La molette zoome ; un glissé à côté de la maison déplace la vue.</span>
      </p>
      {(!!house.walls?.length || !!house.gaps?.length) && <Word onClick={() => decor.apply(firstWalls)}>Remettre les murs du début</Word>}
    </div>
  );
}

/** While this shelf is open, a finger on a wall puts its window there, or takes it away. */
function Windows({ decor, house }: Pick<ShelfProps, "decor" | "house">) {
  const brush = useEffectEvent(decor.brush);
  useEffect(() => {
    brush({ what: "windows", whole: false, color: 0 });
    return () => brush(null);
  }, []);
  return (
    <div className="flex flex-1 flex-col items-start gap-3 overflow-y-auto px-4 pt-2 pb-3 text-sm">
      <p>Touche un mur : sa fenêtre vient là. Touche la fenêtre : elle s&apos;enlève.</p>
      <p className="text-muted">Dehors, elle change de place aussi. Celles des murs bas sont dessinées en bleu.</p>
      {panesMoved(house) && <Word onClick={() => decor.apply(firstPanes)}>Remettre les fenêtres du début</Word>}
    </div>
  );
}

const Choice = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`min-h-10 shrink-0 rounded-full px-3 font-semibold ${on ? "bg-ink text-surface" : "text-muted hover:text-ink"}`}>
    {children}
  </button>
);
const Pot = ({ name, look, on, onClick }: { name: string; look: string; on: boolean; onClick: () => void }) => (
  <button type="button" aria-pressed={on} aria-label={name} title={name} onClick={onClick} className={`h-11 w-11 shrink-0 rounded-full border-2 ${on ? "border-primary ring-2 ring-primary/50" : "border-line"}`} style={{ background: look }} />
);
const FLOOR_KINDS = { wood: "Bois", tiles: "Carrelage", carpet: "Moquette" } as const;

/** While this shelf is open, a finger on the picture paints: a room up to its walls, as they stand now, or one cell after the other. */
function Paint({ decor }: Pick<ShelfProps, "decor">) {
  const [what, setWhat] = useState<"floor" | "walls">("walls");
  const [whole, setWhole] = useState(true);
  const [colors, setColors] = useState({ floor: 0, walls: 4 });
  const color = colors[what];
  const pick = (v: number) => setColors({ ...colors, [what]: v });
  const brush = useEffectEvent(decor.brush);
  useEffect(() => brush({ what, whole, color }), [what, whole, color]);
  useEffect(() => () => brush(null), []);
  return (
    <>
      <div className="vg-strip flex shrink-0 items-center gap-2 overflow-x-auto px-3 pt-1 text-sm">
        <div role="group" aria-label="Quoi" className="flex shrink-0 rounded-full border border-line p-0.5">
          <Choice on={what === "walls"} onClick={() => setWhat("walls")}>Les murs</Choice>
          <Choice on={what === "floor"} onClick={() => setWhat("floor")}>Le sol</Choice>
        </div>
        <div role="group" aria-label="Comment" className="flex shrink-0 rounded-full border border-line p-0.5">
          <Choice on={whole} onClick={() => setWhole(true)}>Une pièce</Choice>
          <Choice on={!whole} onClick={() => setWhole(false)}>{what === "walls" ? "Bout par bout" : "Case par case"}</Choice>
        </div>
        <Word onClick={() => decor.apply((h) => ({ house: what === "floor" ? paintFloor(h, allCells(h), color) : paintWalls(h, facesOf(allCells(h)), color) }))}>{decor.up ? "Peindre tout l'étage" : "Peindre toute la maison"}</Word>
      </div>
      <p className="shrink-0 px-4 pt-1.5 text-xs text-muted">
        Choisis une couleur, puis {whole ? "touche une pièce : elle se remplit jusqu'à ses murs." : what === "walls" ? "touche un mur, ou glisse le long." : "touche une case, ou glisse sur le sol."}
      </p>
      <Strip label={PAINT}>
        {what === "walls" ? (
          <Group title="Couleur des murs">
            {INSIDE_COLORS.map((c, v) => (
              <Pot key={c} name={INSIDE_NAMES[v]!} look={c} on={v === color} onClick={() => pick(v)} />
            ))}
          </Group>
        ) : (
          (Object.keys(FLOOR_KINDS) as (keyof typeof FLOOR_KINDS)[]).map((of) => (
            <Group key={of} title={FLOOR_KINDS[of]}>
              {FLOORS.map((f, v) => f.of === of && <Pot key={v} name={`${FLOOR_KINDS[of]} : ${f.n}`} look={f.and ? `repeating-conic-gradient(${f.and} 0 25%, ${f.c} 0 50%) 50% / 16px 16px` : f.c} on={v === color} onClick={() => pick(v)} />)}
            </Group>
          ))
        )}
      </Strip>
    </>
  );
}

/** What was put away: the same ones together, whatever the colour they were painted. */
function Store({ decor, where, portraits, store, drowsy, onAdd }: ShelfProps & { store: (Placed & { i: number })[]; drowsy: (k: string) => boolean; onAdd: (k: string, stored: number) => void }) {
  const kindOf = (o: Placed) => `${o.k}/${o.s ?? 0}/${o.n ?? ""}`;
  const heaps = [...new Set(store.map(kindOf))].map((k) => store.filter((o) => kindOf(o) === k));
  return (
    <Strip label={TO_PLACE}>
      <div className="flex shrink-0 flex-col gap-1.5">
        <Word onClick={() => decor.applyWhole((h) => putBackAll(h, where, decor.up, decor.gate, drowsy), "Il n'y a plus de place pour le reste.")}>Tout remettre en place</Word>
        <Word onClick={() => decor.apply((h) => emptyStore(h, where, drowsy), "Ce qui reste ici est toujours gardé.")}>Vider la réserve</Word>
      </div>
      {heaps.map(([o, ...more]) => (
        <Card key={kindOf(o!)} name={nameOfPiece(where, o!.k)} label={`Placer : ${nameOfPiece(where, o!.k)}${more.length ? ` (${more.length + 1} rangés)` : ""}`} count={more.length + 1} src={portraits?.pieceThumb(where, o!.k, o!.c, o!.t, o!.b, o!.s, o!.n) ?? null} onClick={() => onAdd(o!.k, o!.i)} />
      ))}
    </Strip>
  );
}

function Prizes({ where, portraits, progress, onAdd }: ShelfProps & { progress: Progress | null; onAdd: (k: string) => void }) {
  const drawn = useDrawn(PRIZES.length, !!portraits);
  const builder = !!useVillageData()?.builder;
  return (
    <Strip label="Objets à gagner">
      {PRIZES.map((p, i) => {
        if (p.where !== where) return null;
        const won = isWon(p, progress);
        if (p.site && !won && !opensTo(p.site, builder)) return null;
        const done = progress?.[prizeKey(p.where, p.k)] ?? 0;
        const name = nameOfPiece(where, p.k);
        return (
          <Card
            key={p.k}
            name={won ? name : `🔒 ${name}`}
            label={won ? `${name} (gagné)` : `${name}, à gagner : ${p.how}`}
            note={won ? "Gagné" : `${p.how}${p.of > 1 && progress ? ` (${done}\u00a0sur\u00a0${p.of})` : ""}`}
            faded={!won}
            src={portraits && i < drawn ? portraits.pieceThumb(where, p.k) : null}
            onClick={() => (won ? onAdd(p.k) : toast(`${name} : ${p.how.toLowerCase()}.`))}
          />
        );
      })}
      <p className="w-48 shrink-0 text-sm text-muted">
        Un objet gagné l&apos;est pour toujours, et pour toute la maison.{" "}
        <Link href="/jeux/arcade" className="font-semibold text-ink underline">
          Aller à la borne
        </Link>
      </p>
    </Strip>
  );
}

const sameRooms = (h: House, cells: [number, number][]) => cells.length === h.rooms.length && cells.every(([x, y]) => h.rooms.some((a) => a.x === x && a.y === y));

function Outside({ decor, house, tab, portraits, festivity }: ShelfProps & { tab: string; festivity: Festivity | null }) {
  const drawn = useDrawn(PLANS.length, !!portraits && tab === HOUSE);
  const set = (s: Parameters<typeof dress>[1]) => decor.apply((h) => dress(h, s));
  if (tab === FACADE)
    return (
      <Strip label={tab}>
        <Dots title="Couleur" names={WALL_COLOR_NAMES} colors={WALL_COLORS} value={house.wall} onPick={(wall) => set({ wall })} />
        <Words title="Façade" names={CLADDINGS} value={house.clad} onPick={(clad) => set({ clad })} />
        <Words title="Ouvertures" names={OPENINGS} value={house.win} onPick={(win) => set({ win })} />
        <Dots title="Cadres" names={FRAME_NAMES} colors={FRAMES} value={house.fr} onPick={(fr) => set({ fr })} />
      </Strip>
    );
  if (tab === ROOF)
    return (
      <Strip label={tab}>
        <Dots title="Couleur" names={ROOF_COLOR_NAMES} colors={ROOF_COLORS} value={house.roof} onPick={(roof) => set({ roof })} />
        <Words title="Forme" names={ROOF_SHAPES} value={house.sh} onPick={(sh) => set({ sh })} />
      </Strip>
    );
  return (
    <Strip label={tab}>
      <Group title="Forme (le plan change aussi dedans)">
        {PLANS.map(([name, cells], i) => (
          <Card
            key={name}
            name={name}
            on={sameRooms(house, cells)}
            src={portraits && i < drawn ? portraits.houseThumb({ ...house, rooms: cells.map(([x, y]) => ({ x, y, t: x || y ? "chambre" : "salon", w: 0, f: 0 })), items: [], yard: [], store: [], ystore: [], dogs: [], hr: 0 }) : null}
            onClick={() => decor.apply((h) => setRooms(h, cells, decor.gate), "Cette forme ne tient pas sur le terrain.")}
          />
        ))}
      </Group>
      <Words title="Niveaux" names={["Plain-pied", "Avec un étage"]} value={house.lv - 1} onPick={(v) => set({ lv: v + 1 })} />
      {house.lv === 2 && !house.items.some((o) => o.k === STAIRS) && <p className="w-48 shrink-0 self-center text-sm text-muted">L&apos;escalier t&apos;attend dedans, dans « {ABOVE} ».</p>}
      <Words title="Clôture" names={FENCES} value={house.fence} onPick={(fence) => set({ fence })} />
      {festivity === "noel" && <Words title="Guirlandes de Noël" names={["Sans", "Avec"]} value={house.lights === false ? 0 : 1} onPick={(v) => set({ lights: v === 1 })} />}
    </Strip>
  );
}
