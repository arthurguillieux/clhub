import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { boardsFor } from "@/modules/arcade/data";
import { GAMES, scoreLabel } from "@/modules/arcade/domain/games";

export const metadata: Metadata = { title: "La borne d'arcade" };

/** The cabinet's attract screen: one cartridge per game, with the club's record on it. */
export default async function ArcadeHubPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const boards = await Promise.all(GAMES.map(async (g) => ({ g, b: await boardsFor(g, session.member.id, 1) })));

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
          Le CLHUB · cinq jeux · un seul but : le n°1
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {boards.map(({ g, b }) => {
            const top = b.allTime[0];
            return (
              <Link key={g.id} href={`/jeux/arcade/${g.id}`} className="group rounded-2xl border-2 bg-[#05050b] p-4 transition-transform hover:-translate-y-0.5" style={{ borderColor: g.color, boxShadow: `0 0 18px -4px ${g.color}` }}>
                <p className="text-4xl uppercase tracking-[0.12em]" style={{ color: g.color, textShadow: `0 0 12px ${g.color}` }}>
                  {g.name}
                </p>
                <p className="mt-1 text-xl text-[#bdbdd6]">{g.tagline}</p>
                <p className="mt-3 text-xl text-[#8a8aa8]">
                  {top ? (
                    <>
                      Record : <span className="text-[#e8e8f4]">{scoreLabel(g, top.score)}</span> ({top.name})
                    </>
                  ) : (
                    "Aucun record : à toi !"
                  )}
                </p>
                <p className="text-xl text-[#ffcc29]">{b.mine.allTime !== null ? `Ton record : ${scoreLabel(g, b.mine.allTime)}` : "Pas encore joué : pose ton premier score"}</p>
              </Link>
            );
          })}
        </div>
        <p className="mt-5 animate-pulse text-center text-2xl uppercase tracking-[0.3em] text-[#ffcc29]">Insert coin</p>
      </div>
    </Container>
  );
}
