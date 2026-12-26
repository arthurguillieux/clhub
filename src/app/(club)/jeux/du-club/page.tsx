import { Intro } from "@/core/ui/components/Intro";
import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { today } from "@/core/date";
import { clubGames } from "@/modules/recos/data/club";
import { GameNightPlanner } from "./GameNightPlanner";

export const metadata: Metadata = { title: "Organiser une soirée jeux" };

/** A game night made from the club's board games (the games themselves live in the Bibliothèque and the Prêtothèque, in Partager). */
export default async function ClubGamesPage() {
  const me = (await getSession())!.member.id;
  const games = await clubGames(me);
  return (
    <Container size="md">
      <Link href="/jouer" className="text-sm font-medium text-muted hover:text-ink">
        ← Jouer
      </Link>
      <div className="mt-4">
        <PageTitle section="jeux">Organiser une soirée jeux</PageTitle>
        <Intro className="mt-1" more={<>Coche les jeux de société qui te tentent : la soirée va dans l&apos;agenda, et ceux qui les ont chez eux sont prévenus. Pour ajouter les tiens, ou voir qui prête quoi : ta <Link href="/bibliotheque" className="font-semibold text-cat-bricolage hover:underline">Bibliothèque</Link> et la <Link href="/pretotheque" className="font-semibold text-cat-bricolage hover:underline">Prêtothèque</Link>, dans Partager.</>}>
Coche les jeux de société qui te tentent.
</Intro>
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
