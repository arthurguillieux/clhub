import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { today } from "@/core/date";
import { clubGames } from "@/modules/recos/data/club";
import { GameNightPlanner } from "./GameNightPlanner";

export const metadata: Metadata = { title: "Les jeux du club" };

/** Every board game on the club's shelves, and a game night made from them. */
export default async function ClubGamesPage() {
  const me = (await getSession())!.member.id;
  const games = await clubGames(me);
  return (
    <Container size="md">
      <Link href="/jouer" className="text-sm font-medium text-muted hover:text-ink">
        ← Jouer
      </Link>
      <div className="mt-4">
        <PageTitle section="jeux">Les jeux du club</PageTitle>
        <p className="mt-1 text-sm text-muted [text-align:justify]">
          Les jeux de société que les membres ont chez eux, d&apos;après leurs bibliothèques. Coche ceux qui te tentent : la soirée va dans l&apos;agenda, et ceux qui les apportent sont prévenus.
        </p>
      </div>
      {games.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          Pas encore de jeu de société dans les bibliothèques.{" "}
          <Link href="/bibliotheque/ajouter?rayon=jeu-societe" className="font-semibold text-cat-bricolage hover:underline">
            Ajoute les tiens
          </Link>
          .
        </p>
      ) : (
        <GameNightPlanner games={games} today={today()} />
      )}
    </Container>
  );
}
