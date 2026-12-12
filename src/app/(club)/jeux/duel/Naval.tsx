"use client";

import { useState, type ReactNode } from "react";
import { CELLS, SIZE, defaultFleet, placeShip, randomFleet, rotateShip, type NavalView, type Ship } from "@/modules/duel/domain/naval";

const GOLD = "#f0b84a";
const CREAM = "#f6ead2";
const SEA = "rgba(111,214,194,.08)";
const SEA_EDGE = "#3d4b50";
const HIT = "#ff6b57";
const SHIP = "#8fa6b2";

const btn = "min-h-11 rounded-full px-5 text-sm font-bold uppercase tracking-wide transition active:translate-y-px disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2";
const ghost = { background: "rgba(0,0,0,.35)", color: CREAM, border: "1px solid #6b3b33", outlineColor: GOLD } as const;
const gold = { background: GOLD, color: "#2a1719", outlineColor: GOLD } as const;

const name = (c: number) => `ligne ${Math.floor(c / SIZE) + 1}, colonne ${(c % SIZE) + 1}`;

interface CellLook {
  fill?: string;
  edge?: string;
  mark?: "hit" | "miss" | "aim";
  label: string;
  onClick?: () => void;
}

/** Une grille de 10 × 10 ; ce qui s'y voit, case par case, est donné par `look`. */
function Grid({ title, look }: { title: string; look: (cell: number) => CellLook }) {
  return (
    <div className="mx-auto grid w-full max-w-[22rem] grid-cols-10 gap-[2px]" role="grid" aria-label={title}>
      {Array.from({ length: CELLS }, (_, c) => {
        const l = look(c);
        return (
          <button
            key={c}
            type="button"
            role="gridcell"
            disabled={!l.onClick}
            onClick={l.onClick}
            aria-label={`${title}, ${name(c)} : ${l.label}`}
            className="relative grid aspect-square place-items-center rounded-[5px] border focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-default"
            style={{ background: l.fill ?? SEA, borderColor: l.edge ?? SEA_EDGE, outlineColor: GOLD }}
          >
            {l.mark === "hit" && <span aria-hidden className="h-[55%] w-[55%] rounded-full" style={{ background: HIT, boxShadow: "0 0 8px rgba(255,107,87,.7)" }} />}
            {l.mark === "miss" && <span aria-hidden className="h-[22%] w-[22%] rounded-full" style={{ background: "rgba(246,234,210,.75)" }} />}
            {l.mark === "aim" && (
              <svg aria-hidden viewBox="0 0 20 20" className="h-[80%] w-[80%]">
                <circle cx="10" cy="10" r="6" fill="none" stroke={GOLD} strokeWidth="2" />
                <path d="M10 1v5M10 14v5M1 10h5M14 10h5" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}

const Legend = ({ children }: { children: ReactNode }) => (
  <p className="mt-2 text-center text-sm" style={{ color: "#d9c9a8" }}>
    {children}
  </p>
);

/** Je place ma flotte : toucher un navire le choisit, toucher une case l'y pose, « Pivoter » le tourne. */
function Placing({ canAct, pending, onReady }: { canAct: boolean; pending: boolean; onReady: (ships: Ship[]) => void }) {
  const [fleet, setFleet] = useState<Ship[]>(defaultFleet);
  const [sel, setSel] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const owner = (c: number) => fleet.findIndex((s) => s.cells.includes(c));
  const tap = (c: number) => {
    const i = owner(c);
    if (i >= 0) {
      setSel(i);
      setNote(null);
    } else if (sel !== null) {
      const next = placeShip(fleet, sel, c);
      if (next) {
        setFleet(next);
        setNote(null);
      } else setNote("Le navire ne tient pas ici : il en toucherait un autre.");
    }
  };

  return (
    <div>
      <Grid
        title="Ta flotte"
        look={(c) => {
          const i = owner(c);
          if (i < 0) return { label: "eau", onClick: sel !== null && canAct ? () => tap(c) : undefined };
          return { fill: i === sel ? GOLD : SHIP, edge: i === sel ? "#fff1c9" : "#5b6d76", label: `navire de ${fleet[i]!.cells.length} cases${i === sel ? " (choisi)" : ""}`, onClick: canAct ? () => tap(c) : undefined };
        }}
      />
      <Legend>{sel === null ? "Touche un navire pour le choisir, puis une case pour l’y poser." : "Touche une case libre pour y poser le navire choisi."}</Legend>
      {note && (
        <p className="mt-1 text-center text-sm font-bold" style={{ color: "#ff9b8a" }} role="alert">
          {note}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          className={btn}
          style={ghost}
          disabled={sel === null || !canAct}
          onClick={() => {
            const next = sel === null ? null : rotateShip(fleet, sel);
            if (next) {
              setFleet(next);
              setNote(null);
            } else setNote("Le navire ne peut pas pivoter ici.");
          }}
        >
          Pivoter le navire
        </button>
        <button
          type="button"
          className={btn}
          style={ghost}
          disabled={!canAct}
          onClick={() => {
            setFleet(randomFleet());
            setSel(null);
            setNote(null);
          }}
        >
          Mélanger
        </button>
        <button type="button" className={btn} style={gold} disabled={!canAct || pending} onClick={() => onReady(fleet)}>
          Flotte prête
        </button>
      </div>
    </div>
  );
}

/** Ma flotte pendant la partie : mes navires, et les tirs de l'adversaire. */
function MyWaters({ view }: { view: NavalView }) {
  const mine = new Set((view.myFleet ?? []).flatMap((s) => s.cells));
  const shots = new Map(view.theirShots.map((s) => [s.cell, s.hit]));
  return (
    <Grid
      title="Ta flotte"
      look={(c) => {
        const shot = shots.get(c);
        const ship = mine.has(c);
        return {
          fill: ship ? (shot ? "#5a2f2b" : SHIP) : undefined,
          edge: ship ? "#5b6d76" : undefined,
          mark: shot === undefined ? undefined : shot ? "hit" : "miss",
          label: `${ship ? "navire" : "eau"}${shot === undefined ? "" : shot ? ", touché" : ", dans l'eau"}`,
        };
      }}
    />
  );
}

/** Une bataille navale vue par un joueur : placement, puis tirs. Ce qu'on reçoit ne contient que ce qu'on a le droit de voir. */
export function NavalBoard({ view, canAct, pending, opponent, onMove }: { view: NavalView; canAct: boolean; pending: boolean; opponent: string; onMove: (move: unknown) => void }) {
  const [aim, setAim] = useState<number | null>(null);

  if (view.phase === "placing") {
    if (!view.iAmReady) return <Placing canAct={canAct} pending={pending} onReady={(ships) => onMove({ t: "ready", ships })} />;
    return (
      <div>
        <MyWaters view={view} />
        <Legend>Ta flotte est prête. {view.foeReady ? "" : `${opponent} place encore la sienne.`}</Legend>
      </div>
    );
  }

  const over = view.phase === "over";
  const shots = new Map(view.myShots.map((s) => [s.cell, s.hit]));
  const sunkCells = new Set(view.foeShips.flatMap((s) => s.cells));
  const fire = () => {
    if (aim === null) return;
    onMove({ t: "fire", cell: aim });
    setAim(null);
  };

  return (
    <div className="grid gap-5">
      <section aria-label="Les eaux de l’adversaire">
        <h2 className="mb-2 text-center text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
          Les eaux de {opponent}
        </h2>
        <Grid
          title={`Les eaux de ${opponent}`}
          look={(c) => {
            const shot = shots.get(c);
            const ship = sunkCells.has(c);
            const free = shot === undefined && canAct && !pending && !over;
            return {
              fill: ship ? (shot ? "#5a2f2b" : "#3f4a50") : undefined,
              edge: ship ? "#8fa6b2" : c === aim ? GOLD : undefined,
              mark: c === aim ? "aim" : shot === undefined ? undefined : shot ? "hit" : "miss",
              label: `${shot === undefined ? "pas encore visée" : shot ? "touché" : "dans l'eau"}${ship ? ", navire" : ""}${c === aim ? ", visée" : ""}`,
              onClick: free ? () => setAim(c) : undefined,
            };
          }}
        />
        <Legend>{over ? "La partie est finie : les navires restants sont dévoilés." : `Il reste ${view.foeLeft} navire${view.foeLeft > 1 ? "s" : ""} à ${opponent}.`}</Legend>
        {!over && (
          <div className="mt-3 flex justify-center">
            <button type="button" className={btn} style={gold} disabled={aim === null || !canAct || pending} onClick={fire}>
              {aim === null ? "Touche une case pour viser" : "Feu !"}
            </button>
          </div>
        )}
      </section>
      <section aria-label="Ta flotte">
        <h2 className="mb-2 text-center text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
          Ta flotte
        </h2>
        <MyWaters view={view} />
        <Legend>Il te reste {view.myLeft} navire{view.myLeft > 1 ? "s" : ""}.</Legend>
      </section>
    </div>
  );
}
