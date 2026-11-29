import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { listScoreGames } from "@/modules/jeux/data/scores";
import { shortDate } from "./dates";

export const metadata: Metadata = { title: "Le carnet des scores" };

/** The club's score book: every game played with the counter, the most recently played first. */
export default async function ScoreBookPage() {
  const games = await listScoreGames();
  return (
    <Container size="md">
      <Link href="/jeux/points" className="text-sm font-medium text-muted hover:text-ink">
        ← Compteur de points
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">Le carnet des scores</PageTitle>
      </div>
      <p className="mt-2 text-sm text-muted">Les parties notées depuis le compteur de points, jeu par jeu, pour tout le club.</p>
      {games.length === 0 ? (
        <Card className="mt-6 p-5 text-sm text-muted">
          Rien encore. À la fin d&apos;une partie, dans le compteur, touche « Enregistrer la partie dans… ».
        </Card>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {games.map((g) => (
            <Link key={g.id} href={`/jeux/points/carnet/${g.id}`} className="block">
              <Card className="flex items-center justify-between gap-3 p-4 transition-colors hover:border-primary/50">
                <span className="font-display font-bold text-ink">{g.name}</span>
                <span className="text-right text-xs text-muted">
                  {g.sheets} partie{g.sheets > 1 ? "s" : ""}
                  {g.lastPlayed ? ` · la dernière le ${shortDate(g.lastPlayed)}` : ""}
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </Container>
  );
}
