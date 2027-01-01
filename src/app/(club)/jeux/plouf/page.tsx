import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { openGames, type Open as Game } from "@/modules/plouf/data/games";
import { Open } from "./Open";
import { Rules } from "./Rules";
import "./[id]/plouf.css";

export const metadata: Metadata = { title: "Plouf !" };
export const dynamic = "force-dynamic";

const together = new Intl.ListFormat("fr", { type: "conjunction" });
const says = (g: Game) => (g.phase === "lobby" ? "Ça se prépare" : "Une manche se joue, tu entres à la suivante");

/** « Plouf ! »: the games being played, and the way to open one. */
export default function PloufPage() {
  const games = openGames();
  return (
    <Container size="sm">
      <Link href="/jeux/arene" className="-mt-6 inline-block py-1 text-sm font-medium text-muted hover:text-ink sm:mt-0">
        ← L’arène
      </Link>
      <div className="plouf-card mt-2" style={{ "--ink": "#10243f", "--paper": "#e3f3ff", "--blue": "#1a6fc9", "--sun": "#ffc53d", color: "#10243f", colorScheme: "only light" } as React.CSSProperties}>
        <h1 className="font-display font-extrabold leading-none text-[#1a6fc9]">Plouf !</h1>
        <p>Une bataille d’eau de deux à six, en direct, chacun sur son téléphone ou son ordinateur. Pose tes ballons, arrose les autres et reste au sec. Il manque du monde ? Le club joue les absents.</p>
        {games.length > 0 && (
          <ul className="grid gap-2.5" aria-label="Parties ouvertes">
            {games.map((g) => (
              <li key={g.id}>
                <Link href={`/jeux/plouf/${g.id}`} prefetch={false} className="flex min-h-14 flex-wrap items-center gap-x-3 rounded-2xl border-2 border-[#1a6fc9] bg-white px-4 py-2.5 hover:bg-[#f4faff]">
                  <span className="min-w-0 flex-1">
                    <b className="block">Avec {together.format(g.names)}</b>
                    <span className="text-sm">{says(g)}</span>
                  </span>
                  <b className="text-[#1a6fc9]">Rejoindre la partie</b>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="plouf-row">
          <Open />
          <Rules className="plouf-soft" />
        </div>
      </div>
    </Container>
  );
}
