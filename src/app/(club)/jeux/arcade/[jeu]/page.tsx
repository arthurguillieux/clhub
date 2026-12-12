import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { clubRecord, myStats } from "@/modules/arcade/data";
import { gameById, scoreLabel } from "@/modules/arcade/domain/games";
import { Cabinet } from "../Cabinet";
import { Leaderboards } from "../Leaderboards";
import { Snake } from "../games/Snake";
import { Minesweeper } from "../games/Minesweeper";
import { Breakout } from "../games/Breakout";
import { Glouton } from "../games/Glouton";
import { Demenagement } from "../games/Demenagement";
import { DeuxMille } from "../games/DeuxMille";
import { SauteNuages } from "../games/SauteNuages";
import { Dindon } from "../games/Dindon";
import { Pigeon } from "../games/Pigeon";
import { Espiegle } from "../games/Espiegle";
import { ShootEmUp } from "../games/ShootEmUp";
import { BeatYourDindon } from "../games/BeatYourDindon";
import { Hopital } from "../games/Hopital";
import { Antenne } from "../games/Antenne";
import { Cube } from "../games/Cube";
import { MyScores } from "../MyScores";
import { HashScroll } from "../HashScroll";

export async function generateMetadata({ params }: { params: Promise<{ jeu: string }> }): Promise<Metadata> {
  const game = gameById((await params).jeu);
  return { title: game ? `${game.name} · Borne d'arcade` : "Borne d'arcade" };
}

const SCREENS: Record<string, (best: number | null) => React.ReactNode> = {
  serpent: (best) => <Snake best={best} />,
  demineur: (best) => <Minesweeper best={best} />,
  "casse-briques": (best) => <Breakout best={best} />,
  glouton: (best) => <Glouton best={best} />,
  demenagement: (best) => <Demenagement best={best} />,
  "2048": (best) => <DeuxMille best={best} />,
  "saute-nuages": (best) => <SauteNuages best={best} />,
  dindon: (best) => <Dindon best={best} />,
  pigeon: (best) => <Pigeon best={best} />,
  buffet: (best) => <Espiegle best={best} />,
  shoot: (best) => <ShootEmUp best={best} />,
  "beat-your-dindon": (best) => <BeatYourDindon best={best} />,
  hopital: (best) => <Hopital best={best} />,
  antenne: (best) => <Antenne best={best} />,
  cube: (best) => <Cube best={best} />,
};

export default async function ArcadeGamePage({ params }: { params: Promise<{ jeu: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const game = gameById((await params).jeu);
  const screen = game ? SCREENS[game.id] : null;
  if (!game || !screen) notFound();
  const [stats, record] = await Promise.all([myStats(game, session.member.id), clubRecord(game)]);

  return (
    <Container size="lg">
      <Link href="/jeux/arcade" className="inline-block py-2 text-sm font-medium text-muted hover:text-ink">
        ← La borne d&apos;arcade
      </Link>
      <div className="mt-3">
        <Cabinet title={game.name} color={game.color} wide={game.id === "buffet" || game.id === "dindon"} clear={["shoot", "hopital", "antenne"].includes(game.id)}
          records={{
            mine: stats.best === null ? null : scoreLabel(game, stats.best),
            club: record ? { score: scoreLabel(game, record.score), holder: record.memberId === session.member.id ? "toi" : record.name } : null,
          }}
        >
          {screen(record?.score ?? null)}
        </Cabinet>
      </div>
      {game.formerly && <p className="mt-2 text-center text-xs text-muted">ex « {game.formerly} »</p>}
      <p className="mx-auto mt-4 max-w-[540px] text-sm text-muted [text-align:justify]">{game.how}</p>
      <p className="mx-auto mt-3 max-w-[540px] text-center">
        <a href="#classements" className="inline-block py-2 text-sm font-medium text-primary hover:underline">
          Voir les 10 meilleurs scores ↓
        </a>
      </p>
      <HashScroll />
      <MyScores game={game} stats={stats} />
      <Leaderboards game={game} viewerId={session.member.id} />
    </Container>
  );
}
