"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { RANK_LABELS, RANK_NAMES, SUITS, SUIT_NAMES, autoUp, canFinish, deal, destinations, drawStock, finishStep, hasMoves, isRed, isWon, move, readGame, type Card, type Dst, type Game, type Src, type TCard } from "@/modules/salon/domain/solitaire";
import { P, SERIF, WOOLS } from "../palette";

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

const inFoundations = (g: Game) => g.foundations.reduce((n, f) => n + f.length, 0);
const sameSrc = (a: Src | null, b: Src) => !!a && JSON.stringify(a) === JSON.stringify(b);

/** The win: wool bobbles and leaves drift down over the table, and a card says well done. Nothing to catch, nothing to score. */
function Cheer({ onClose, onNew }: { onClose: () => void; onNew: () => void }) {
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bits = Array.from({ length: calm ? 0 : 46 }, (_, i) => {
    const w = WOOLS[i % WOOLS.length]!;
    const leaf = i % 3 === 0;
    return {
      key: i,
      left: (i * 37 + 11) % 100,
      size: 10 + ((i * 7) % 14),
      delay: ((i * 53) % 22) / 10,
      dur: 4.2 + ((i * 17) % 30) / 10,
      sway: ((i % 5) - 2) * 18,
      color: leaf ? (i % 2 ? P.sage : P.sageD) : w.body,
      ring: leaf ? "transparent" : w.deep,
      leaf,
    };
  });
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {bits.map((b) => (
        <span
          key={b.key}
          aria-hidden
          className="absolute block"
          style={{
            left: `${b.left}%`,
            top: "-24px",
            width: b.size,
            height: b.leaf ? b.size * 1.5 : b.size,
            background: b.color,
            border: b.leaf ? "none" : `2px solid ${b.ring}`,
            borderRadius: b.leaf ? "0 100% 0 100%" : "50%",
            opacity: 0.9,
            ["--sway" as string]: `${b.sway}px`,
            animation: `salon-fall ${b.dur}s ${b.delay}s linear both`,
          }}
        />
      ))}
      <div className="absolute inset-0 grid place-items-center p-4">
        <div role="dialog" aria-label="Bravo" className="pointer-events-auto w-full max-w-sm rounded-3xl border-2 p-6 text-center shadow-xl" style={{ background: P.paper, borderColor: P.sage, animation: calm ? undefined : "salon-pop .7s .25s ease-out both" }}>
          <p className="text-4xl" aria-hidden>
            🌿🃏🌿
          </p>
          <p className={`mt-2 text-2xl ${SERIF}`} style={{ color: P.sageInk }}>
            Bravo, tout est monté !
          </p>
          <p className="mt-1 text-sm" style={{ color: P.muted }}>
            Les quatre piles sont complètes. Prends le temps d’admirer, ou lance une autre donne.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="min-h-11 rounded-full border-2 px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: P.sky, borderColor: P.skyD, color: P.ink, outlineColor: P.sageD }} onClick={onNew}>
              Nouvelle donne
            </button>
            <button type="button" className="min-h-11 rounded-full border-2 px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2" style={{ background: P.cream, borderColor: P.sage, color: P.ink, outlineColor: P.sageD }} onClick={onClose}>
              Voir la table
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes salon-fall{0%{transform:translate(0,-30px) rotate(0)}50%{transform:translate(var(--sway),55vh) rotate(180deg)}100%{transform:translate(calc(var(--sway)*-1),112vh) rotate(360deg)}}@keyframes salon-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}

function Table({ game, hist, save }: { game: Game; hist: Game[]; save: (s: Saved) => void }) {
  const [sel, setSel] = useState<Src | null>(null);
  const won = isWon(game);
  // The win is celebrated when it happens in front of us (not when a won game is merely reopened); a move back ends it.
  const [wasWon, setWasWon] = useState(won);
  const [cheer, setCheer] = useState(false);
  if (won !== wasWon) {
    setWasWon(won);
    setCheer(won);
  }
  const hints = useMemo(() => (sel ? destinations(game, sel) : []), [game, sel]);
  const hintTab = (p: number) => hints.some((d) => d.k === "tab" && d.p === p);
  const hintFound = (f: number) => hints.some((d) => d.k === "found" && d.f === f);
  const stuck = !won && !hasMoves(game);

  const root = useRef<HTMLDivElement>(null);
  const tableau = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<string, { x: number; y: number }>()); // where each card was, relative to the table
  const dragged = useRef(false); // a drag just ended: the click that follows is not a tap
  const busy = useRef(false); // « Tout monter » is playing
  const flyMs = useRef(240);
  const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const measure = () => {
    const m = new Map<string, { x: number; y: number }>();
    const r = root.current;
    if (!r) return m;
    const o = r.getBoundingClientRect();
    r.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
      const b = el.getBoundingClientRect();
      m.set(el.dataset.card!, { x: b.left - o.left, y: b.top - o.top });
    });
    return m;
  };

  // Each time the game changes, the cards that moved glide from where they were to where they are (a card drawn comes out of the stock).
  useLayoutEffect(() => {
    const r = root.current;
    if (!r) return;
    const before = spots.current;
    const after = measure();
    if (before.size && !reduced()) {
      const o = r.getBoundingClientRect();
      const stock = r.querySelector("[data-stock]")?.getBoundingClientRect();
      r.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
        const id = el.dataset.card!;
        const now = after.get(id)!;
        let from = before.get(id);
        if (!from && el.dataset.zone === "waste" && stock) from = { x: stock.left - o.left, y: stock.top - o.top };
        if (!from) return;
        const dx = from.x - now.x;
        const dy = from.y - now.y;
        if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
        const z = el.style.zIndex;
        el.style.zIndex = "50";
        const a = el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: flyMs.current, easing: "cubic-bezier(.25,.8,.3,1)" });
        a.onfinish = a.oncancel = () => {
          el.style.zIndex = z;
        };
      });
    }
    spots.current = after;
  }, [game]);
  useEffect(() => {
    const forget = () => spots.current.clear();
    window.addEventListener("resize", forget);
    return () => window.removeEventListener("resize", forget);
  }, []);

  /** The cards that can go up follow the first one on their own, one after the other, like a row of dominoes. */
  const cascade = (from: Game, base: Game[]) => {
    const steps: Game[] = [];
    let g: Game = from;
    for (let k = 0; k < 60; k++) {
      const n = finishStep(g);
      if (!n) break;
      steps.push(n);
      g = n;
    }
    if (!steps.length) return;
    const lead = reduced() ? 0 : 320;
    const gap = reduced() ? 0 : 210;
    busy.current = true;
    flyMs.current = 230;
    steps.forEach((st, k) =>
      setTimeout(() => {
        save({ game: st, hist: base });
        if (k === steps.length - 1) {
          busy.current = false;
          flyMs.current = 240;
        }
      }, lead + k * gap),
    );
  };

  const play = (next: Game | null) => {
    if (!next || busy.current) return false;
    const base = [...hist, game];
    save({ game: next, hist: base });
    setSel(null);
    // A card that went up to a foundation frees the others: they follow by themselves (one step back takes them all back).
    if (inFoundations(next) > inFoundations(game)) cascade(next, base);
    return true;
  };

  const tapStock = () => {
    if (busy.current) return;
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
    if (busy.current) return;
    const prev = hist[hist.length - 1];
    if (!prev) return;
    save({ game: { ...prev, draw: game.draw }, hist: hist.slice(0, -1) });
    setSel(null);
  };
  // Ctrl+Z (Cmd+Z on a Mac) takes the last move back, like the button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "z") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const again = () => {
    if (busy.current) return;
    save({ game: deal(game.seed, game.draw), hist: [...hist, game] });
    setSel(null);
  };
  const fresh = () => {
    if (busy.current) return;
    save({ game: deal(newSeed(), game.draw), hist: [...hist, game] });
    setSel(null);
  };
  const setDraw = (draw: 1 | 3) => {
    if (draw !== game.draw) save({ game: { ...game, draw }, hist });
  };
  // « Tout monter »: the cards go up one after the other, each one visibly, and one step back takes them all back.
  const finishAll = () => {
    const steps: Game[] = [];
    let g: Game = game;
    for (let k = 0; k < 60; k++) {
      const n = finishStep(g);
      if (!n) break;
      steps.push(n);
      g = n;
    }
    if (!steps.length || busy.current) return;
    const base = [...hist, game];
    const gap = reduced() ? 0 : 150;
    busy.current = true;
    flyMs.current = 170;
    setSel(null);
    steps.forEach((s, k) =>
      setTimeout(() => {
        save({ game: s, hist: base });
        if (k === steps.length - 1) {
          busy.current = false;
          flyMs.current = 240;
        }
      }, k * gap),
    );
  };

  /** Where a card let go at (x, y) lands: a foundation under the finger, else the column nearest to it. Only a move that is allowed counts. */
  const dropAt = (src: Src, x: number, y: number): Game | null => {
    const r = root.current;
    const tab = tableau.current;
    if (!r || !tab) return null;
    for (const el of Array.from(r.querySelectorAll<HTMLElement>("[data-drop^='found:']"))) {
      const b = el.getBoundingClientRect();
      if (x >= b.left - 10 && x <= b.right + 10 && y >= b.top - 10 && y <= b.bottom + 10) {
        const next = move(game, src, { k: "found", f: Number(el.dataset.drop!.slice(6)) });
        if (next) return next;
      }
    }
    const top = tab.getBoundingClientRect().top;
    if (y < top - 30) return null;
    let best: { p: number; d: number; w: number } | null = null;
    r.querySelectorAll<HTMLElement>("[data-drop^='tab:']").forEach((el) => {
      const b = el.getBoundingClientRect();
      const d = Math.abs(x - (b.left + b.right) / 2);
      if (!best || d < best.d) best = { p: Number(el.dataset.drop!.slice(4)), d, w: b.width };
    });
    const hit = best as { p: number; d: number; w: number } | null;
    return hit && hit.d < hit.w ? move(game, src, { k: "tab", p: hit.p }) : null;
  };

  /** A card (and the ones on top of it) taken with a finger or the mouse: it follows, and lands if the move is allowed, otherwise goes back. */
  const grab = (e: React.PointerEvent<HTMLElement>, src: Src) => {
    if (e.button !== 0 || busy.current || !root.current) return;
    const r = root.current;
    const [x0, y0] = [e.clientX, e.clientY];
    const pick = (): HTMLElement[] => {
      if (src.k === "tab") return Array.from(r.querySelectorAll<HTMLElement>(`[data-zone="tab"][data-p="${src.p}"]`)).filter((el) => Number(el.dataset.i) >= src.i);
      return Array.from(r.querySelectorAll<HTMLElement>(src.k === "waste" ? `[data-zone="waste"]:last-child` : `[data-zone="found"][data-f="${src.f}"]`)).slice(-1);
    };
    let els: HTMLElement[] = [];
    let at = { x: 0, y: 0 };
    const move_ = (ev: PointerEvent) => {
      at = { x: ev.clientX - x0, y: ev.clientY - y0 };
      if (!els.length) {
        if (Math.hypot(at.x, at.y) < 8) return;
        els = pick();
        if (!els.length) return;
        dragged.current = true;
        setSel(src);
        els.forEach((el) => {
          el.dataset.z = el.style.zIndex;
          el.style.zIndex = "60";
          el.style.pointerEvents = "none";
          el.style.filter = "drop-shadow(0 6px 8px rgba(70,60,40,.35))";
        });
      }
      els.forEach((el) => (el.style.transform = `translate(${at.x}px, ${at.y}px)`));
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move_);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (!els.length) return;
      const next = ev.type === "pointerup" ? dropAt(src, ev.clientX, ev.clientY) : null;
      const o = r.getBoundingClientRect();
      if (next) {
        // It lands: the glide starts from where the finger let go.
        els.forEach((el) => {
          const b = el.getBoundingClientRect();
          spots.current.set(el.dataset.card!, { x: b.left - o.left, y: b.top - o.top });
          el.style.transform = "";
          el.style.zIndex = el.dataset.z ?? "";
          el.style.filter = "";
          el.style.pointerEvents = "";
        });
        play(next);
      } else {
        els.forEach((el) => {
          if (!reduced()) el.animate([{ transform: `translate(${at.x}px, ${at.y}px)` }, { transform: "translate(0, 0)" }], { duration: 200, easing: "cubic-bezier(.25,.8,.3,1)" });
          el.style.transform = "";
          el.style.zIndex = el.dataset.z ?? "";
          el.style.filter = "";
          el.style.pointerEvents = "";
        });
        setSel(null);
      }
      setTimeout(() => (dragged.current = false), 0);
    };
    window.addEventListener("pointermove", move_);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const wasteShown = game.waste.slice(-(game.draw === 3 ? 3 : 1));

  return (
    <div
      ref={root}
      onClickCapture={(e) => {
        // The click that ends a drag is not a tap.
        if (dragged.current) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      <div className="mt-3 flex justify-center gap-2" role="group" aria-label="Cartes piochées à chaque fois">
        {([1, 3] as const).map((n) => (
          <button key={n} type="button" aria-pressed={game.draw === n} className={btn} style={game.draw === n ? { ...btnStyle, background: P.sky, borderColor: P.skyD } : btnStyle} onClick={() => setDraw(n)}>
            Piocher {n} carte{n > 1 ? "s" : ""}
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-[1.8%]" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {/* Row 1: the stock, the waste (fanned, over two columns), the four foundations. */}
        <div data-stock="" style={{ containerType: "inline-size" }}>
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
                <div
                  key={`${c.s}-${c.r}`}
                  data-card={`${c.s}-${c.r}`}
                  data-zone="waste"
                  onPointerDown={isTop ? (e) => grab(e, src) : undefined}
                  className="absolute top-0 w-full"
                  style={{ left: `${i * 48}%`, fontSize: "14.5cqw", touchAction: isTop ? "none" : undefined, cursor: isTop ? "grab" : undefined }}
                >
                  {isTop ? <Face card={c} label={`Défausse : ${cardName(c)}`} selected={sameSrc(sel, src)} onClick={() => tapCard(src)} /> : <Face card={c} label={cardName(c)} onClick={undefined} />}
                </div>
              );
            })}
          </div>
        </div>
        {game.foundations.map((f, i) => {
          const c = f[f.length - 1];
          return (
            <div key={i} data-drop={`found:${i}`} style={{ containerType: "inline-size", animation: cheer && !reduced() ? `salon-pop .9s ${i * 0.18}s ease-out both` : undefined }}>
              {c ? (
                <div data-card={`${c.s}-${c.r}`} data-zone="found" data-f={i} onPointerDown={(e) => grab(e, { k: "found", f: i })} style={{ touchAction: "none", cursor: "grab" }}>
                  <Face card={c} label={`Pile des ${SUIT_NAMES[i as 0]}s : ${cardName(c)}`} selected={sameSrc(sel, { k: "found", f: i })} hint={hintFound(i)} onClick={() => tapDst({ k: "found", f: i })} />
                </div>
              ) : (
                <Slot mark={SUITS[i]} label={`Pile des ${SUIT_NAMES[i as 0]}s, vide`} hint={hintFound(i)} onClick={() => tapDst({ k: "found", f: i })} />
              )}
            </div>
          );
        })}
      </div>

      <div ref={tableau} className="mt-3 grid gap-[1.8%]" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
        {game.tableau.map((pile, p) => (
          <div key={p} data-drop={`tab:${p}`} className="min-w-0" style={{ containerType: "inline-size" }}>
            {pile.length === 0 ? (
              <Slot mark="R" label={`Colonne ${p + 1}, vide`} hint={hintTab(p)} onClick={() => tapDst({ k: "tab", p })} />
            ) : (
              pile.map((c: TCard, i) => {
                const lastCard = i === pile.length - 1;
                const src: Src = { k: "tab", p, i };
                return (
                  <div
                    key={`${c.s}-${c.r}`}
                    {...(c.up ? { "data-card": `${c.s}-${c.r}`, "data-zone": "tab", "data-p": p, "data-i": i, onPointerDown: (e: React.PointerEvent<HTMLElement>) => grab(e, src) } : {})}
                    style={{ marginTop: i === 0 ? 0 : `-${(1.4 - (pile[i - 1]!.up ? 0.4 : 0.2)) * 100}%`, fontSize: "29cqw", position: "relative", zIndex: i, touchAction: c.up ? "none" : undefined, cursor: c.up ? "grab" : undefined }}
                  >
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

      {cheer && <Cheer onClose={() => setCheer(false)} onNew={fresh} />}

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
    </div>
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
        Monte les quatre piles de l’as au roi. Fais glisser une carte où la poser, ou touche-la puis l’endroit ; touche-la encore pour l’envoyer en haut. Une carte se pose sur la suivante de l’autre couleur.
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
