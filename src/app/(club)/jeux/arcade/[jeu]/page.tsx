import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { gameById } from "@/modules/arcade/domain/games";
import { Cabinet } from "../Cabinet";
import { Leaderboards } from "../Leaderboards";
import { Snake } from "../games/Snake";
import { Minesweeper } from "../games/Minesweeper";
import { Breakout } from "../games/Breakout";
import { Glouton } from "../games/Glouton";

export async function generateMetadata({ params }: { params: Promise<{ jeu: string }> }): Promise<Metadata> {
  const game = gameById((await params).jeu);
  return { title: game ? `${game.name} · Borne d'arcade` : "Borne d'arcade" };
}

const SCREENS: Partial<Record<string, React.ReactNode>> = {
  serpent: <Snake />,
  demineur: <Minesweeper />,
  "casse-briques": <Breakout />,
  glouton: <Glouton />,
};

export default async function ArcadeGamePage({ params }: { params: Promise<{ jeu: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const game = gameById((await params).jeu);
  const screen = game ? SCREENS[game.id] : null;
  if (!game || !screen) notFound();

  return (
    <Container size="lg">
      <Link href="/jeux/arcade" className="text-sm font-medium text-muted hover:text-ink">
        ← La borne d&apos;arcade
      </Link>
      <div className="mt-3">
        <Cabinet title={game.name} color={game.color}>
          {screen}
        </Cabinet>
      </div>
      <p className="mx-auto mt-4 max-w-[540px] text-sm text-muted [text-align:justify]">{game.how}</p>
      <Leaderboards game={game} viewerId={session.member.id} />
    </Container>
  );
}
