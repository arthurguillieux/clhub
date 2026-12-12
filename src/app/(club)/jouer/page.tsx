import type { Metadata } from "next";
import Link from "next/link";
import { clubGames } from "@/modules/recos/data/club";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PoleHeader } from "@/core/ui/components/PolePage";
import { listGamesForMember as killerGames } from "@/modules/killer/data/games";
import { listGames as wolfGames } from "@/modules/loups/data/games";
import { BIG, EveningTiles, GameRows, RunningList, recentlyStarted, type Running } from "../jeux/games";

export const metadata: Metadata = { title: "Jouer" };

/** Jouer: your games going, then the big games and the game night's tools. */
export default async function JouerPage() {
  const me = (await getSession())!.member.id;
  const [killer, wolves, boardGames] = await Promise.all([killerGames(me), wolfGames(me), clubGames(me)]);
  const [loups, killerGame] = BIG;
  const running: Running[] = [
    ...killer.filter((g) => !g.archivedAt && g.status !== "ended").map((g) => ({ key: `k-${g.id}`, game: killerGame!, text: g.title, href: `/killer/${g.code}/panneau` })),
    ...recentlyStarted(wolves)
      .slice(0, 2)
      .map((g) => ({ key: `w-${g.code}`, game: loups!, text: `Partie de ${g.players} joueurs · à reprendre`, href: `/loups/${g.code}/meneur` })),
  ];
  return (
    <Container size="md">
      <PoleHeader pole="jouer" />
      <RunningList running={running} />
      <GameRows label="Les grands jeux" games={BIG} />
      <Link href="/jeux/arcade" className="mt-6 flex items-center gap-3 rounded-card border border-[#ff3ec9]/60 bg-surface p-4 shadow-[0_0_18px_-6px_#ff3ec9] hover:brightness-110">
        <span aria-hidden="true" className="text-2xl">
          🕹️
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-base text-[#c4169b] dark:text-[#ff3ec9]">La borne d&apos;arcade</b>
          <span className="block text-sm text-muted">Snake in a boot, La Tonte, casse-briques, Ça sent le Pathé, Fin de mois difficile, 2048, Saute-nuages, Le Dindon, Le Pigeon, Un service à l&apos;Espiègle, Shoot&apos;Em Up !, Beat Your Dindon, Une journée à l&apos;hôpital et À l&apos;antenne ! : les records du club, et le n°1 de la semaine.</span>
        </span>
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </Link>
      <Link href="/jeux/salon" className="mt-3 flex items-center gap-3 rounded-card border p-4 hover:brightness-[0.98]" style={{ background: "linear-gradient(135deg, #eef3e6, #f9e8e3)", borderColor: "#b9cdb0", color: "#4a4a40", colorScheme: "light" }}>
        <span aria-hidden="true" className="text-2xl">
          🌿
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-base" style={{ color: "#47624a" }}>
            Le salon du Clhub
          </b>
          <span className="block text-sm" style={{ color: "#7b7a6a" }}>
            Pour chiller mieux : la pelote de laine, le Rubik’s Clhub. Sans chrono, sans classement.
          </span>
        </span>
        <span aria-hidden="true" style={{ color: "#6f8c68" }}>
          ›
        </span>
      </Link>
      <Link href="/jeux/du-club" className="mt-3 flex items-center gap-3 rounded-card border border-line bg-surface p-4 hover:brightness-110">
        <span aria-hidden="true" className="text-2xl">
          🎲
        </span>
        <span className="min-w-0 flex-1">
          <b className="block font-display text-base text-ink">Organiser une soirée jeux</b>
          <span className="block text-sm text-muted">
            {boardGames.length ? `Choisis parmi les ${boardGames.length} jeu${boardGames.length > 1 ? "x" : ""} de société du club : ceux qui les ont sont prévenus.` : "Choisis des jeux de société du club : ceux qui les ont sont prévenus."}
          </span>
        </span>
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </Link>
      <EveningTiles />
    </Container>
  );
}
