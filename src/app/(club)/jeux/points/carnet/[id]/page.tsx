import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { playerColorByKey } from "@/core/ui/playerColors";
import { getScoreGame } from "@/modules/jeux/data/scores";
import { shortDate } from "../dates";
import { RemoveSheet } from "./RemoveSheet";

export const metadata: Metadata = { title: "Le carnet des scores" };

/** One game of the book: its sheets, the latest first, each player with their colour and score. */
export default async function ScoreGamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [game, session, admin] = await Promise.all([getScoreGame(id), getSession(), isAdminModeActive()]);
  if (!game) notFound();
  return (
    <Container size="md">
      <Link href="/jeux/points/carnet" className="text-sm font-medium text-muted hover:text-ink">
        ← Le carnet des scores
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">{game.name}</PageTitle>
      </div>
      <p className="mt-2 text-sm text-muted">
        {game.sheets.length} partie{game.sheets.length > 1 ? "s" : ""} notée{game.sheets.length > 1 ? "s" : ""}.
      </p>
      <div className="mt-6 flex flex-col gap-3">
        {game.sheets.map((s) => (
          <Card key={s.id} className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display font-bold text-ink">{shortDate(s.playedOn)}</p>
              <p className="text-xs text-muted">{s.savedBy ? `notée par ${s.savedBy}` : ""}</p>
            </div>
            {s.note && <p className="text-sm text-muted">{s.note}</p>}
            <ul className="flex flex-col gap-1.5">
              {s.players.map((p, i) => {
                const color = playerColorByKey(p.colorKey);
                return (
                  <li key={`${p.name}-${i}`} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${color.border} ${color.soft}`}>
                    <span className={`h-3 w-3 shrink-0 rounded-full ${color.bg}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-semibold text-ink">{p.name}</span>
                    <span className="font-display text-lg font-extrabold tabular-nums text-ink">{p.score}</span>
                  </li>
                );
              })}
            </ul>
            {(admin || (session && s.savedById === session.member.id)) && <RemoveSheet sheetId={s.id} />}
          </Card>
        ))}
      </div>
    </Container>
  );
}
