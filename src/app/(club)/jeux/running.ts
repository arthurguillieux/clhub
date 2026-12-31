import { listGamesForMember as killerGames } from "@/modules/killer/data/games";
import { listGames as wolfGames } from "@/modules/loups/data/games";
import { openGames } from "@/modules/plouf/data/games";
import { ARENA, recentlyStarted, type Running } from "./games";

/** The games a member has going (Killer and Loups-garous), one tap from either « Jouer » or the arena. */
export async function loadRunning(me: string): Promise<Running[]> {
  const [killer, wolves] = await Promise.all([killerGames(me), wolfGames(me)]);
  const loups = ARENA.find((g) => g.href === "/jeux/loups")!;
  const killerGame = ARENA.find((g) => g.href === "/jeux/killer")!;
  const water = ARENA.find((g) => g.href === "/jeux/plouf")!;
  return [
    // Whoever is there now would like company: shown to everyone.
    ...openGames().map((g) => ({ key: `p-${g.id}`, game: water, text: `${g.names.length > 2 ? `${g.names[0]} et ${g.names.length - 1} autres` : g.names.join(" et ")} ${g.names.length > 1 ? "jouent" : "attend du monde"}`, href: `/jeux/plouf/${g.id}` })),
    ...killer.filter((g) => !g.archivedAt && g.status !== "ended").map((g) => ({ key: `k-${g.id}`, game: killerGame, text: g.title, href: `/killer/${g.code}/panneau` })),
    ...recentlyStarted(wolves)
      .slice(0, 2)
      .map((g) => ({ key: `w-${g.code}`, game: loups, text: `Partie de ${g.players} joueurs · à reprendre`, href: `/loups/${g.code}/meneur` })),
  ];
}
