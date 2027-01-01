import type { Metadata } from "next";
import Link from "next/link";
import { clubGames } from "@/modules/recos/data/club";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PoleHeader } from "@/core/ui/components/PolePage";
import { EveningTiles, RunningList } from "../jeux/games";
import { loadRunning } from "../jeux/running";

export const metadata: Metadata = { title: "Jouer" };

/** Jouer: your games going, then the three places (arcade, salon, arena) and the game night's tools. */
export default async function JouerPage() {
  const me = (await getSession())!.member.id;
  const [running, boardGames] = await Promise.all([loadRunning(me), clubGames(me)]);
  return (
    <Container size="md">
      <PoleHeader pole="jouer" />
      <RunningList running={running} />
      <Link href="/jeux/arene" className="mt-6 flex items-center gap-3 rounded-card border p-4 hover:brightness-110" style={{ background: "linear-gradient(135deg, #2a1719, #4a2321)", borderColor: "#f0b84a", color: "#f6ead2", colorScheme: "dark" }}>
        <span aria-hidden="true" className="text-2xl">
          🎭
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-base uppercase tracking-wide" style={{ color: "#f0b84a" }}>
            L&apos;arène du Clhub
          </b>
          <span className="block text-sm" style={{ color: "#d9c9a8" }}>
            Loups-garous, Killer, quiz, duels
          </span>
        </span>
        <span aria-hidden="true" style={{ color: "#f0b84a" }}>
          ›
        </span>
      </Link>
      <Link href="/jeux/arcade" className="mt-3 flex items-center gap-3 rounded-card border border-[#ff3ec9]/60 bg-surface p-4 shadow-[0_0_18px_-6px_#ff3ec9] hover:brightness-110">
        <span aria-hidden="true" className="text-2xl">
          🕹️
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-base text-[#c4169b] dark:text-[#ff3ec9]">La borne d&apos;arcade</b>
          <span className="block text-sm text-muted">14 jeux et leurs records</span>
        </span>
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </Link>
      <Link href="/jeux/salon" className="mt-3 flex items-center gap-3 rounded-card border p-4 hover:brightness-[0.98]" style={{ background: "linear-gradient(135deg, #eef3e6, #f9e8e3)", borderColor: "#b9cdb0", color: "#4a4a40", colorScheme: "only light" }}>
        <span aria-hidden="true" className="text-2xl">
          🌿
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-base" style={{ color: "#47624a" }}>
            Le salon du Clhub
          </b>
          <span className="block text-sm" style={{ color: "#7b7a6a" }}>
            Six jeux tranquilles, sans chrono
          </span>
        </span>
        <span aria-hidden="true" style={{ color: "#6f8c68" }}>
          ›
        </span>
      </Link>
      <EveningTiles>
        <Link href="/jeux/du-club" className="group flex min-h-14 items-center gap-3.5 border-b border-line-soft py-3">
          <span aria-hidden="true" className="grid w-11 shrink-0 place-items-center text-2xl">
            🎲
          </span>
          <span className="min-w-0 flex-1">
            <b className="block font-display text-base text-ink group-hover:underline">Organiser une soirée jeux</b>
            <span className="block text-sm text-muted">{boardGames.length ? `Avec les ${boardGames.length} jeu${boardGames.length > 1 ? "x" : ""} de société du club` : "Avec les jeux de société du club"}</span>
          </span>
          <span aria-hidden="true" className="text-muted">
            ›
          </span>
        </Link>
      </EveningTiles>
    </Container>
  );
}
