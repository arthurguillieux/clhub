import Link from "next/link";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { listScoreGames, lendableGameNames } from "@/modules/jeux/data/scores";
import { PointCounter } from "./PointCounter";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Compteur de points" };

export default async function PointsPage() {
  const [games, suggestions] = await Promise.all([listScoreGames(), lendableGameNames()]);
  return (
    <Container size="md">
      <Link href="/jouer" className="text-sm font-medium text-muted hover:text-ink">
        ← Jouer
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">Compteur de points</PageTitle>
      </div>
      <Link href="/jeux/points/carnet" className="mt-2 inline-block py-2 text-sm font-semibold text-primary hover:underline">
        📒 Le carnet des scores{games.length ? ` · ${games.length} jeu${games.length > 1 ? "x" : ""}` : ""}
      </Link>
      <div className="mt-8">
        <PointCounter games={games.map((g) => ({ id: g.id, name: g.name, sheets: g.sheets }))} suggestions={suggestions} />
      </div>
    </Container>
  );
}
