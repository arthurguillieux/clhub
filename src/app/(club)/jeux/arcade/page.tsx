import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { boardsFor } from "@/modules/arcade/data";
import { GameIcon } from "./GameIcon";
import { GAMES, scoreLabel } from "@/modules/arcade/domain/games";

const MEDALS = ["🥇", "🥈", "🥉"];

export const metadata: Metadata = { title: "La borne d'arcade" };

/** The cabinet's attract screen: one cartridge per game, with the club's record on it. */
export default async function ArcadeHubPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const boards = await Promise.all(GAMES.map(async (g) => ({ g, b: await boardsFor(g, session.member.id, 3) })));

  return (
    <Container size="lg">
      <Link href="/jouer" className="inline-block py-2 text-sm font-medium text-muted hover:text-ink">
        ← Quitter la borne
      </Link>
      <div data-own-theme="" className="mt-3 rounded-[2rem] border-[5px] border-[#23233d] bg-gradient-to-b from-[#16162e] via-[#0d0d1c] to-[#08080f] p-5 font-[family-name:var(--arcade-font)] text-[#e8e8f4]">
        <h1 className="text-center text-6xl uppercase leading-none tracking-[0.2em] text-[#ff3ec9]" style={{ textShadow: "0 0 8px #ff3ec9, 0 0 24px #ff3ec9, 0 0 50px #ff3ec9" }}>
          Arcade
        </h1>
        <p className="mt-2 text-center text-2xl uppercase tracking-[0.3em] text-[#29e0ff]" style={{ textShadow: "0 0 10px #29e0ff" }}>
          Le CLHUB · quatorze jeux · un seul but : le n°1
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {boards.map(({ g, b }) => (
            <div key={g.id} className="flex flex-col rounded-2xl border-2 bg-[#05050b] p-4" style={{ borderColor: g.color, boxShadow: `0 0 18px -4px ${g.color}` }}>
              <Link href={`/jeux/arcade/${g.id}`} className="group flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block text-4xl uppercase tracking-[0.12em] transition-transform group-hover:translate-x-0.5" style={{ color: g.color, textShadow: `0 0 12px ${g.color}` }}>
                    {g.name}
                  </span>
                  {g.formerly && <span className="block text-base text-[#6c6c8c]">ex « {g.formerly} »</span>}
                  <span className="mt-1 block text-xl text-[#bdbdd6]">{g.tagline}</span>
                </span>
                <GameIcon id={g.id} color={g.color} size={64} />
              </Link>
              {b.allTime.length === 0 ? (
                <p className="mt-3 text-xl text-[#8a8aa8]">Aucun record : à toi !</p>
              ) : (
                <ol className="mt-3 flex flex-col gap-0.5 text-xl">
                  {b.allTime.map((r, i) => (
                    <li key={r.id} className={`flex items-baseline justify-between gap-3 ${r.memberId === session.member.id ? "text-[#ffcc29]" : "text-[#e8e8f4]"}`}>
                      <span className="min-w-0 truncate">
                        <span className="mr-2 inline-block w-7 text-[#8a8aa8]">{MEDALS[i]}</span>
                        {r.name}
                      </span>
                      <span className="tabular-nums">{scoreLabel(g, r.score)}</span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-2 text-xl text-[#ffcc29]">{b.mine.allTime !== null ? `Ton record : ${scoreLabel(g, b.mine.allTime)}` : "Pas encore joué : pose ton premier score"}</p>
              <div className="mt-3 flex gap-3 text-xl uppercase tracking-widest">
                <Link href={`/jeux/arcade/${g.id}`} className="grid min-h-11 flex-1 place-items-center rounded-md border-2 px-3 hover:bg-white/10" style={{ borderColor: g.color, color: g.color }}>
                  Jouer
                </Link>
                <Link href={`/jeux/arcade/${g.id}#classements`} className="grid min-h-11 flex-1 place-items-center rounded-md border-2 border-[#2d2d52] px-3 text-[#e8e8f4] hover:bg-white/10">
                  Les 10 meilleurs
                </Link>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 animate-pulse text-center text-2xl uppercase tracking-[0.3em] text-[#ffcc29]">Insert coin</p>
      </div>
    </Container>
  );
}
