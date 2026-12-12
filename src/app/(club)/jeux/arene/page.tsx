import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { Glyph } from "@/core/ui/components/SectionIcon";
import { ARENA, RunningList } from "../games";
import { loadRunning } from "../running";
import { Stage } from "./Stage";

export const metadata: Metadata = { title: "L'arène du Clhub" };

/** What each game of the arena wears: its own colours, the way a banner would. */
const LOOK: Record<string, { from: string; to: string; edge: string }> = {
  "/jeux/loups": { from: "#4d4390", to: "#2c2559", edge: "#8d82d6" },
  "/jeux/killer": { from: "#c23a30", to: "#7a1d1a", edge: "#f08a74" },
  "/jeux/quiz": { from: "#e0a82e", to: "#9a6a12", edge: "#ffe08a" },
};
const CREAM = "#f6ead2";
const GOLD = "#f0b84a";

/** L'arène du Clhub: the games played together. Always night and spotlights, whatever the club's theme. */
export default async function ArenePage() {
  const me = (await getSession())!.member.id;
  const running = await loadRunning(me);
  return (
    <Container size="md">
      <Link href="/jouer" className="-mt-6 inline-block py-1 text-sm font-medium text-muted hover:text-ink sm:mt-0">
        ← Quitter l’arène
      </Link>
      <RunningList running={running} />
      <div data-arene-room="" className="relative mt-2 overflow-hidden rounded-[2rem] border" style={{ background: "linear-gradient(180deg, #1b1214 0%, #2a1719 100%)", borderColor: "#5a2f2b", color: CREAM, colorScheme: "dark" }}>
        <Stage />
        <div className="px-4 pb-6 sm:px-6">
          <h1 className="font-display text-4xl font-extrabold uppercase leading-none tracking-wide" style={{ color: GOLD, textShadow: "0 0 24px rgba(240,184,74,.35)" }}>
            L’arène du Clhub
          </h1>
          <p className="mt-2 max-w-prose text-base" style={{ color: "#d9c9a8" }}>
            Les jeux qui se jouent à plusieurs, ensemble, dans la même pièce : on s’y retrouve, on s’y trahit, on y buzze.
          </p>
          <ul className="mt-5 grid gap-3.5">
            {ARENA.map((g) => {
              const look = LOOK[g.href]!;
              return (
                <li key={g.href}>
                  <Link
                    href={g.href}
                    className="group relative flex items-center gap-4 overflow-hidden rounded-[1.4rem] border p-4 shadow-[0_14px_28px_-16px_rgba(0,0,0,.8)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ background: `linear-gradient(135deg, ${look.from}, ${look.to})`, borderColor: look.edge, outlineColor: GOLD, color: CREAM }}
                  >
                    <span aria-hidden className="pointer-events-none absolute -right-6 -top-10 h-32 w-32 rounded-full opacity-25 blur-2xl" style={{ background: look.edge }} />
                    <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl" style={{ background: "rgba(0,0,0,.28)", border: `1.5px solid ${look.edge}` }} aria-hidden>
                      <Glyph name={g.icon} size={28} />
                    </span>
                    <span className="relative min-w-0 flex-1">
                      <b className="block font-display text-xl font-extrabold uppercase tracking-wide">{g.name}</b>
                      <span className="mt-0.5 block text-sm leading-snug" style={{ color: "rgba(246,234,210,.85)" }}>
                        {g.line}
                      </span>
                    </span>
                    <span aria-hidden className="relative text-2xl" style={{ color: look.edge }}>
                      ›
                    </span>
                  </Link>
                </li>
              );
            })}
            <li className="rounded-[1.4rem] border-2 border-dashed p-4 text-center text-sm font-bold" style={{ borderColor: "#6b3b33", color: "#c9a26a" }}>
              D’autres jeux à plusieurs arriveront ici
            </li>
          </ul>
        </div>
      </div>
    </Container>
  );
}
