import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { listUnlockedBadges, syncMemberAchievements } from "@/core/achievements/engine";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { boardsFor } from "@/modules/arcade/data";
import { GAMES, gameById, isFresh, scoreLabel } from "@/modules/arcade/domain/games";
import { SKIN_COOKIE, WHOLE_ROOM_KEY, skinOf } from "@/modules/arcade/domain/skins";
import { ArcadeHub, type HubGame } from "./ArcadeHub";
import { Skins } from "./Skins";

export const metadata: Metadata = { title: "La borne d'arcade" };

/** The cabinet's attract screen: every game, with the club's podium on the chosen one. */
export default async function ArcadeHubPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const today = new Date();
  const games: HubGame[] = await Promise.all(
    GAMES.map(async (g) => {
      const b = await boardsFor(g, me, 3);
      return {
        id: g.id,
        name: g.name,
        short: g.short ?? g.name,
        formerly: g.formerly ?? null,
        tagline: g.tagline,
        color: g.color,
        podium: b.allTime.map((r) => ({ id: r.id, name: r.name, score: scoreLabel(g, r.score), me: r.memberId === me })),
        mine: b.mine.allTime === null ? null : scoreLabel(g, b.mine.allTime),
        champion: b.allTime[0]?.memberId === me,
        fresh: b.mine.allTime === null && isFresh(g, today),
      };
    }),
  );
  // A score on every game earns the badge, and the badge keeps the looks for good.
  const tour = games.filter((g) => !gameById(g.id)?.apart);
  const played = tour.filter((g) => g.mine !== null).length;
  if (played === tour.length) await syncMemberAchievements(me);
  const unlocked = (await listUnlockedBadges(me)).some((b) => b.key === WHOLE_ROOM_KEY);
  const skin = skinOf((await cookies()).get(SKIN_COOKIE)?.value);
  // Open on something new if there is any.
  const start = games.findLast((g) => g.fresh) ?? games[0]!;

  return (
    <Container size="lg">
      <Link href="/jouer" className="-mt-6 inline-block py-1 sm:mt-0 text-sm font-medium text-muted hover:text-ink">
        ← Quitter la borne
      </Link>
      <ArcadeHub games={games} start={start.id}>
        <Skins unlocked={unlocked} current={skin} played={played} total={tour.length} />
      </ArcadeHub>
    </Container>
  );
}
