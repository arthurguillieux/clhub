import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { Glyph, type GlyphName } from "@/core/ui/components/SectionIcon";
import { waitingForMe } from "@/modules/duel/data/duels";
import { waitingPerudo } from "@/modules/perudo/data/tables";
import { ARENA, RunningList } from "../games";
import { loadRunning } from "../running";
import { Stage } from "./Stage";

export const metadata: Metadata = { title: "L'arène du Clhub" };

/** What each game of the arena wears: its own colours, the way a banner would. */
const LOOK: Record<string, { from: string; to: string; edge: string }> = {
  "/jeux/loups": { from: "#4d4390", to: "#2c2559", edge: "#8d82d6" },
  "/jeux/killer": { from: "#c23a30", to: "#7a1d1a", edge: "#f08a74" },
  "/jeux/plouf": { from: "#2487d8", to: "#0f4a86", edge: "#8fd6ff" },
  "/jeux/quiz": { from: "#e0a82e", to: "#9a6a12", edge: "#ffe08a" },
  "/jeux/arene/duel": { from: "#1f7a6d", to: "#0f4a42", edge: "#6fd6c2" },
};
const CREAM = "#f6ead2";
const GOLD = "#f0b84a";

/** L'arène du Clhub: the games played together (a whole table) and the duels (two phones). Always night and spotlights, whatever the club's theme. */
export default async function ArenePage() {
  const me = (await getSession())!.member.id;
  const [running, duels, tables] = await Promise.all([loadRunning(me), waitingForMe(me), waitingPerudo(me)]);
  const waiting = duels + tables;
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
            Les jeux qui se jouent à plusieurs : tous ensemble dans la même pièce, ou en duel, chacun sur son téléphone.
          </p>
          <h2 className="mt-5 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
            Jeux collectifs
          </h2>
          <ul className="mt-2 grid gap-3.5">
            {ARENA.map((g) => (
              <Banner key={g.href} href={g.href} name={g.name} line={g.line} icon={g.icon} />
            ))}
          </ul>
          <h2 className="mt-6 text-sm font-bold uppercase tracking-widest" style={{ color: "#c9a26a" }}>
            Duel
          </h2>
          <ul className="mt-2 grid gap-3.5">
            <Banner href="/jeux/arene/duel" name="Les duels" line="Morpion, Puissance 4, bataille navale, et le Perudo jusqu’à quatre : coup par coup, chacun sur son téléphone. Et on voit qui est le plus dangereux." icon="duel" badge={waiting} />
            <li className="rounded-[1.4rem] border-2 border-dashed p-4 text-center text-sm font-bold" style={{ borderColor: "#6b3b33", color: "#c9a26a" }}>
              D’autres duels arriveront ici
            </li>
          </ul>
        </div>
      </div>
    </Container>
  );
}

/** One banner of the arena: a game, in its own colours. A badge says how many are waiting for the member. */
function Banner({ href, name, line, icon, badge = 0 }: { href: string; name: string; line: string; icon: GlyphName; badge?: number }) {
  const look = LOOK[href]!;
  return (
    <li>
      <Link
        href={href}
        className="group relative flex items-center gap-4 overflow-hidden rounded-[1.4rem] border p-4 shadow-[0_14px_28px_-16px_rgba(0,0,0,.8)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ background: `linear-gradient(135deg, ${look.from}, ${look.to})`, borderColor: look.edge, outlineColor: GOLD, color: CREAM }}
      >
        <span aria-hidden className="pointer-events-none absolute -right-6 -top-10 h-32 w-32 rounded-full opacity-25 blur-2xl" style={{ background: look.edge }} />
        <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-2xl" style={{ background: "rgba(0,0,0,.28)", border: `1.5px solid ${look.edge}` }} aria-hidden>
          <Glyph name={icon} size={28} />
        </span>
        <span className="relative min-w-0 flex-1">
          <b className="block font-display text-xl font-extrabold uppercase tracking-wide">{name}</b>
          <span className="mt-0.5 block text-sm leading-snug" style={{ color: "rgba(246,234,210,.85)" }}>
            {line}
          </span>
        </span>
        {badge > 0 && (
          <span className="relative grid h-7 min-w-7 place-items-center rounded-full px-2 text-sm font-extrabold" style={{ background: GOLD, color: "#2a1719" }} aria-label={`${badge} en attente de toi`}>
            {badge}
          </span>
        )}
        <span aria-hidden className="relative text-2xl" style={{ color: look.edge }}>
          ›
        </span>
      </Link>
    </li>
  );
}
