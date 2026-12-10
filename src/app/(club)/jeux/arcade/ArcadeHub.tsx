"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ArcadeGameId } from "@/modules/arcade/domain/games";
import { Deck } from "./Deck";
import { GameIcon } from "./GameIcon";

export interface HubGame {
  id: ArcadeGameId;
  name: string;
  /** The name that fits on a tile. */
  short: string;
  formerly: string | null;
  tagline: string;
  color: string;
  podium: { id: string; name: string; score: string; me: boolean }[];
  mine: string | null;
  /** I hold the club's record. */
  champion: boolean;
  /** Arrived lately and not played yet. */
  fresh: boolean;
}

const MEDALS = ["🥇", "🥈", "🥉"];
/** Any place but the one we are on. */
const another = (from: number, count: number) => (from + 1 + Math.floor(Math.random() * (count - 1))) % count;

const tile = "relative flex h-[clamp(4.1rem,9.4dvh,5rem)] min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 outline-none focus-visible:ring-2 focus-visible:ring-white";

/**
 * The cabinet: a lit marquee, every game on one screen, the chosen one's podium under it, and the control deck.
 * A first touch chooses a game, a second one (or « Jouer ») starts it.
 */
export function ArcadeHub({ games, start, children }: { games: HubGame[]; start: ArcadeGameId; children?: ReactNode }) {
  const router = useRouter();
  const [chosen, setChosen] = useState<ArcadeGameId>(start);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const game = games.find((g) => g.id === chosen) ?? games[0]!;
  const crowns = games.filter((g) => g.champion).length;
  // The roulette: where the light is while it turns, null at rest.
  const [light, setLight] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const spinning = light !== null;

  const press = (id: ArcadeGameId) => {
    if (spinning) return;
    if (id === chosen) router.push(`/jeux/arcade/${id}`);
    else setChosen(id);
  };

  /** « Au hasard »: the light runs round the tiles, slows down and stops on another game. */
  function random() {
    if (spinning) return;
    const from = games.findIndex((g) => g.id === game.id);
    const to = another(from, games.length);
    const land = () => {
      setLight(null);
      setChosen(games[to]!.id);
      navigator.vibrate?.(60);
      tiles.current[to]?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.14)", filter: "brightness(1.8)" }, { transform: "scale(1)" }], { duration: 260, iterations: 3 });
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return land();
    // One full turn, then on to the winner.
    const steps = games.length + ((to - from + games.length) % games.length);
    const turn = (n: number) => {
      setLight((from + n) % games.length);
      if (n === steps) timer.current = setTimeout(land, 320);
      else timer.current = setTimeout(() => turn(n + 1), 45 + 230 * (n / steps) ** 3);
    };
    turn(1);
  }

  function arrows(e: React.KeyboardEvent, i: number) {
    // Four tiles to a row on a phone, five on a wider screen: count them where they are.
    const columns = tiles.current.filter((t) => t?.offsetTop === tiles.current[0]?.offsetTop).length;
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - columns, ArrowDown: i + columns }[e.key];
    if (to === undefined || !games[to]) return;
    e.preventDefault();
    setChosen(games[to].id);
    tiles.current[to]?.focus();
  }

  return (
    <div data-own-theme="" data-arcade-hub="" className="mx-auto flex max-w-md flex-col gap-1.5 rounded-[1.6rem] border-4 border-[#2c2c52] bg-gradient-to-b from-[#1c1c3a] to-[#0a0a14] p-1.5 lg:max-w-2xl font-[family-name:var(--arcade-font)] text-[#e8e8f4]">
      <div className="rounded-2xl border-[3px] border-[#ff3ec9] bg-gradient-to-b from-[#3a0f4f] to-[#190a2c] py-0.5 text-center shadow-[0_0_22px_rgba(255,62,201,0.65)]">
        <h1 className="text-4xl uppercase leading-none tracking-[0.25em] text-white" style={{ textShadow: "0 0 8px #ff3ec9, 0 0 22px #ff3ec9" }}>
          Arcade
        </h1>
        <p className="text-base uppercase leading-none tracking-[0.35em] text-[#29e0ff] [@media(max-height:760px)]:hidden">Le CLHUB</p>
      </div>

      <div className="rounded-2xl border-4 border-[#15152a] bg-[#05050b] p-1 shadow-[inset_0_0_30px_#000]">
        <div className="flex items-baseline justify-between gap-2 px-1 pb-1 text-xl uppercase tracking-widest">
          <h2 className="text-[#29e0ff]">Choisis ton jeu</h2>
          <span className="whitespace-nowrap text-[#ffcc29]" aria-label={`Numéro 1 sur ${crowns} jeu${crowns > 1 ? "x" : ""} sur ${games.length}`}>
            ♛ {crowns}/{games.length}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1 lg:grid-cols-5">
          {games.map((g, i) => {
            const on = spinning ? i === light : g.id === game.id;
            return (
              <button
                key={g.id}
                ref={(el) => {
                  tiles.current[i] = el;
                }}
                type="button"
                aria-pressed={on}
                aria-label={g.name}
                onClick={() => press(g.id)}
                onKeyDown={(e) => arrows(e, i)}
                className={`${tile} ${on ? "bg-white/5" : "border-[#23233f]"}`}
                style={on ? { borderColor: g.color, boxShadow: `0 0 14px ${g.color}, inset 0 0 14px ${g.color}55` } : undefined}
              >
                <GameIcon id={g.id} color={g.color} size={34} />
                <span className="whitespace-pre-line text-center text-[0.95rem] leading-[0.9]" style={{ color: g.color }}>
                  {g.short}
                </span>
                {g.champion && <span aria-hidden className="absolute right-1 top-0 text-xl text-[#ffcc29]">♛</span>}
                {g.fresh && <span aria-hidden className="absolute left-1 top-0.5 rounded bg-[#ff4d5e] px-1 text-sm leading-tight text-white">NEW</span>}
                {!g.fresh && g.mine === null && <span aria-hidden className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#29e0ff]" />}
              </button>
            );
          })}
          <button type="button" onClick={random} aria-disabled={spinning} className={`${tile} ${spinning ? "animate-pulse border-[#ffcc29] text-[#ffcc29]" : "border-[#23233f]"}`}>
            <span aria-hidden className="text-4xl leading-[0.9]">?</span>
            <span className="text-[0.95rem] leading-[0.9]">Au hasard</span>
          </button>
        </div>
      </div>

      <section aria-label="Le jeu choisi" aria-live="polite" className="rounded-xl border-2 bg-[#05050b] px-2.5 py-1.5" style={{ borderColor: game.color }}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="min-w-0 text-2xl uppercase leading-none" style={{ color: game.color, textShadow: `0 0 8px ${game.color}` }}>
            {game.name}
          </h2>
          {game.mine !== null && <span className="whitespace-nowrap text-lg text-[#ffcc29]">Toi : {game.mine}</span>}
        </div>
        {game.formerly && <p className="text-base leading-tight text-[#6c6c8c]">ex « {game.formerly} »</p>}
        <p className="mt-0.5 text-base leading-tight text-[#bdbdd6]">{game.tagline}</p>
        {game.podium.length === 0 ? (
          <p className="mt-1 text-base text-[#8a8aa8]">Aucun record : à toi !</p>
        ) : (
          <ol className="mt-1 flex flex-col text-base leading-tight">
            {game.podium.map((r, i) => (
              <li key={r.id} className={`flex items-baseline gap-2 ${r.me ? "text-[#ffcc29]" : ""}`}>
                <span aria-hidden>{MEDALS[i]}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <span className="whitespace-nowrap tabular-nums">{r.score}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-1.5 flex gap-2 uppercase tracking-widest">
          <Link href={`/jeux/arcade/${game.id}`} className="grid min-h-11 flex-[1.3] place-items-center rounded-lg px-2 text-2xl text-[#12121e]" style={{ background: game.color }}>
            ▶ Jouer
          </Link>
          <Link href={`/jeux/arcade/${game.id}#classements`} className="grid min-h-11 flex-1 place-items-center rounded-lg border-2 border-[#2d2d52] px-2 text-center text-base leading-none hover:bg-white/10">
            Les 10 meilleurs
          </Link>
        </div>
      </section>

      {children}
      <Deck />
    </div>
  );
}
