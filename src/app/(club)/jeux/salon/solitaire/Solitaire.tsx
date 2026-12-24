"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { RANK_LABELS, RANK_NAMES, SUITS, SUIT_NAMES, autoUp, canFinish, deal, destinations, drawStock, finishStep, hasMoves, isRed, isWon, move, readGame, type Card, type Dst, type Game, type Src, type TCard } from "@/modules/salon/domain/solitaire";
import { P, SERIF } from "../palette";

const KEY = "salon-solitaire-v1";
const HISTORY_MAX = 60;
const RED = "#b5544c";

/** What is kept on this device: the game in progress and the games before it (to take a move back). */
interface Saved {
  game: Game;
  hist: Game[];
}

const listeners = new Set<() => void>();
const read = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
let memory: string | null = null; // when storage is blocked, the game still lives for this visit

function useSaved() {
  const raw = useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => read() ?? memory,
    () => null,
  );
  const saved = useMemo<Saved | null>(() => {
    if (!raw) return null;
    try {
      const o = JSON.parse(raw) as { game?: unknown; hist?: unknown };
      const game = readGame(o.game, 1);
      const hist = (Array.isArray(o.hist) ? o.hist : []).slice(-HISTORY_MAX).map((h) => readGame(h, 1));
      return { game, hist };
    } catch {
      return null;
    }
  }, [raw]);
  const save = useCallback((s: Saved) => {
    const text = JSON.stringify({ game: s.game, hist: s.hist.slice(-HISTORY_MAX) });
    memory = text;
    try {
      localStorage.setItem(KEY, text);
    } catch {
      /* private mode: the game is kept for this visit only */
    }
    listeners.forEach((l) => l());
  }, []);
  return { saved, save };
}

const newSeed = () => Math.floor(Math.random() * 2_147_483_647) + 1;
const cardName = (c: Card) => `${RANK_NAMES[c.r]} de ${SUIT_NAMES[c.s]}`;

const btn = "min-h-11 rounded-full border-[1.5px] px-4 text-sm font-bold disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2";
const btnStyle = { background: P.paper, borderColor: "#e0d6bf", color: P.sageInk, outlineColor: P.sageD } as const;

/** One card, face up: its rank and suit on the corner, big suit in the middle for the ones that show whole. */
function Face({ card, selected, hint, label, onClick }: { card: Card; selected?: boolean; hint?: boolean; label: string; onClick?: () => void }) {
  const color = isRed(card.s) ? RED : P.ink;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className="relative block w-full rounded-[.5em] border text-left focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ aspectRatio: "5 / 7", background: P.paper, borderColor: selected ? P.butterD : hint ? P.skyD : "#dccfb4", borderWidth: selected || hint ? 2 : 1, boxShadow: selected ? `0 0 0 2px ${P.butter}, 0 4px 8px rgba(90,70,40,.3)` : "0 1px 0 rgba(90,70,40,.12)", color, outlineColor: P.sageD, fontSize: "29cqw", transform: selected ? "translateY(-3px)" : undefined, transition: "transform .12s" }}
    >
      <span className="absolute left-[.18em] top-[.06em] font-bold leading-none tracking-tight">
        {RANK_LABELS[card.r]}
        {SUITS[card.s]}
      </span>
      <span aria-hidden className="absolute bottom-[.08em] right-[.14em] text-[1.5em] leading-none opacity-30">
        {SUITS[card.s]}
      </span>
    </button>
  );
}

/** A card face down: the back of the deck, in sage. */
function Back() {
  return <span aria-hidden className="block w-full rounded-[.5em] border" style={{ aspectRatio: "5 / 7", background: `repeating-linear-gradient(45deg, ${P.sage}, ${P.sage} 4px, #c7d8bf 4px, #c7d8bf 8px)`, borderColor: P.sageD }} />;
}

/** An empty place: a dashed outline, with a faint mark. */
function Slot({ mark, label, hint, onClick }: { mark?: string; label: string; hint?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid w-full place-items-center rounded-[.5em] border-2 border-dashed focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ aspectRatio: "5 / 7", borderColor: hint ? P.skyD : P.sage, background: hint ? "rgba(196,217,232,.45)" : "transparent", color: P.sageD, fontSize: "40cqw", outlineColor: P.sageD }}
    >
      <span aria-hidden className="opacity-50">
        {mark}
      </span>
    </button>
  );
}

const sameSrc = (a: Src | null, b: Src) => !!a && JSON.stringify(a) === JSON.stringify(b);

function Table({ game, hist, save }: { game: Game; hist: Game[]; save: (s: Saved) => void }) {
  const [sel, setSel] = useState<Src | null>(null);
  const won = isWon(game);
  const hints = useMemo(() => (sel ? destinations(game, sel) : []), [game, sel]);
  const hintTab = (p: number) => hints.some((d) => d.k === "tab" && d.p === p);
  const hintFound = (f: number) => hints.some((d) => d.k === "found" && d.f === f);
  const stuck = !won && !hasMoves(game);

  const play = (next: Game | null) => {
    if (!next) return false;
    save({ game: next, hist: [...hist, game] });
    setSel(null);
    return true;
  };

  const tapStock = () => {
    setSel(null);
    play(drawStock(game));
  };
  const tapCard = (src: Src) => {
    if (sameSrc(sel, src)) {
      // A second tap on the chosen card sends it up if it can, otherwise lets it go.
      if (!play(autoUp(game, src))) setSel(null);
      return;
    }
    setSel(src);
  };
  const tapDst = (dst: Dst) => {
    if (sel && play(move(game, sel, dst))) return;
    if (dst.k === "found") {
      if (game.foundations[dst.f]!.length) setSel({ k: "found", f: dst.f });
      else setSel(null);
    } else setSel(null);
  };

  const undo = () => {
    const prev = hist[hist.length - 1];
    if (!prev) return;
    save({ game: { ...prev, draw: game.draw }, hist: hist.slice(0, -1) });
    setSel(null);
  };
  const again = () => {
    save({ game: deal(game.seed, game.draw), hist: [...hist, game] });
    setSel(null);
  };
  const fresh = () => {
    save({ game: deal(newSeed(), game.draw), hist: [...hist, game] });
    setSel(null);
  };
  const setDraw = (draw: 1 | 3) => {
    if (draw !== game.draw) save({ game: { ...game, draw }, hist });
  };
  const finishAll = () => {
    let g: Game = game;
    for (let k = 0; k < 60; k++) {
      const n = finishStep(g);
      if (!n) break;
      g = n;
    }
    play(g);
  };

  const wasteShown = game.waste.slice(-(game.draw === 3 ? 3 : 1));

  return (
    <>
      <div className="mt-3 flex justify-center gap-2" role="group" aria-label="Cartes piochées à chaque fois">
        {([1, 3] as const).map((n) => (
          <button key={n} type="button" aria-pressed={game.draw === n} className={btn} style={game.draw === n ? { ...btnStyle, background: P.sky, borderColor: P.skyD } : btnStyle} onClick={() => setDraw(n)}>
            Piocher {n} carte{n > 1 ? "s" : ""}
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-[1.8%]" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {/* Row 1: the stock, the waste (fanned, over two columns), the four foundations. */}
        <div style={{ containerType: "inline-size" }}>
          {game.stock.length ? (
            <button type="button" aria-label={`Piocher (${game.stock.length} carte${game.stock.length > 1 ? "s" : ""} dans la pioche)`} onClick={tapStock} className="block w-full rounded-[.5em] focus-visible:outline-2 focus-visible:outline-offset-2" style={{ outlineColor: P.sageD }}>
              <Back />
            </button>
          ) : (
            <Slot mark="↻" label={game.waste.length ? "Retourner la défausse pour repiocher" : "Pioche vide"} onClick={tapStock} />
          )}
        </div>
        <div className="col-span-2" style={{ containerType: "inline-size" }}>
          <div className="relative" style={{ width: "50%", aspectRatio: "5 / 7" }}>
            <div className="absolute inset-0 rounded-[.5em] border-2 border-dashed" style={{ borderColor: P.sage }} />
            {wasteShown.map((c, i) => {
              const isTop = i === wasteShown.length - 1;
              const src: Src = { k: "waste" };
              return (
                <div key={`${c.s}-${c.r}`} className="absolute top-0 w-full" style={{ left: `${i * 48}%`, fontSize: "14.5cqw" }}>
                  {isTop ? <Face card={c} label={`Défausse : ${cardName(c)}`} selected={sameSrc(sel, src)} onClick={() => tapCard(src)} /> : <Face card={c} label={cardName(c)} onClick={undefined} />}
                </div>
              );
            })}
          </div>
        </div>
        {game.foundations.map((f, i) => {
          const c = f[f.length - 1];
          return (
            <div key={i} style={{ containerType: "inline-size" }}>
              {c ? (
                <Face card={c} label={`Pile des ${SUIT_NAMES[i as 0]}s : ${cardName(c)}`} selected={sameSrc(sel, { k: "found", f: i })} hint={hintFound(i)} onClick={() => tapDst({ k: "found", f: i })} />
              ) : (
                <Slot mark={SUITS[i]} label={`Pile des ${SUIT_NAMES[i as 0]}s, vide`} hint={hintFound(i)} onClick={() => tapDst({ k: "found", f: i })} />
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-3 grid gap-[1.8%]" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {game.tableau.map((pile, p) => (
          <div key={p} className="min-w-0" style={{ containerType: "inline-size" }}>
            {pile.length === 0 ? (
              <Slot mark="R" label={`Colonne ${p + 1}, vide`} hint={hintTab(p)} onClick={() => tapDst({ k: "tab", p })} />
            ) : (
              pile.map((c: TCard, i) => {
                const lastCard = i === pile.length - 1;
                const src: Src = { k: "tab", p, i };
                return (
                  <div key={`${c.s}-${c.r}`} style={{ marginTop: i === 0 ? 0 : `-${(1.4 - (pile[i - 1]!.up ? 0.4 : 0.2)) * 100}%`, fontSize: "29cqw", position: "relative", zIndex: i }}>
                    {c.up ? (
                      <Face card={c} label={`${cardName(c)}, colonne ${p + 1}`} selected={sameSrc(sel, src) || (sel?.k === "tab" && sel.p === p && sel.i < i)} hint={lastCard && hintTab(p)} onClick={() => (sel && !sameSrc(sel, src) && move(game, sel, { k: "tab", p }) ? tapDst({ k: "tab", p }) : tapCard(src))} />
                    ) : (
                      <Back />
                    )}
                  </div>
                );
              })
            )}
          </div>
        ))}
      </div>

      <p role="status" className={`mt-3 min-h-7 text-center text-lg ${SERIF}`} style={{ color: P.sageInk }}>
        {won ? "Toutes les cartes sont montées 🃏" : stuck ? "Plus aucun coup possible : essaie un coup en arrière, ou une nouvelle donne." : ""}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {canFinish(game) && (
          <button type="button" className={btn} style={{ ...btnStyle, background: P.butter, borderColor: P.butterD }} onClick={finishAll}>
            Tout monter
          </button>
        )}
        <button type="button" className={btn} style={btnStyle} onClick={undo} disabled={hist.length === 0}>
          Un coup en arrière
        </button>
        <button type="button" className={btn} style={btnStyle} onClick={again}>
          Recommencer cette donne
        </button>
        <button type="button" className={btn} style={won ? { ...btnStyle, background: P.sky, borderColor: P.skyD } : btnStyle} onClick={fresh}>
          Nouvelle donne
        </button>
      </div>
    </>
  );
}

export function Solitaire() {
  const { saved, save } = useSaved();
  const stored = saved !== null;
  useEffect(() => {
    // The very first visit on this device: deal a first game (the random seed is drawn here, never while drawing the page).
    if (!stored && read() === null) save({ game: deal(newSeed(), 1), hist: [] });
  }, [stored, save]);

  return (
    <div>
      <h1 className={`text-3xl leading-tight ${SERIF}`} style={{ color: P.sageInk }}>
        Le solitaire
      </h1>
      <p className="mt-1 text-sm" style={{ color: P.muted }}>
        Monte les quatre piles de l’as au roi. Touche une carte puis l’endroit où la poser ; touche-la encore pour l’envoyer en haut. Une carte se pose sur la suivante de l’autre couleur.
      </p>
      {saved ? (
        <Table key={saved.game.seed} game={saved.game} hist={saved.hist} save={save} />
      ) : (
        <p className="mt-6 text-center text-sm" style={{ color: P.muted }}>
          On bat les cartes…
        </p>
      )}
    </div>
  );
}
