import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { getDuelView } from "@/modules/duel/data/duels";
import { parseMorpion } from "@/modules/duel/domain/morpion";
import { DuelRoom } from "../DuelRoom";

export const metadata: Metadata = { title: "Duel" };
export const dynamic = "force-dynamic";

/** Une partie de duel : seuls les deux joueurs la voient. */
export default async function DuelPage({ params }: { params: Promise<{ id: string }> }) {
  const me = (await getSession())!.member.id;
  const view = await getDuelView((await params).id, me);
  if (!view) notFound();
  return (
    <Container size="sm">
      <Link href="/jeux/arene/duel" className="-mt-6 inline-block py-1 text-sm font-medium text-muted hover:text-ink sm:mt-0">
        ← Les duels
      </Link>
      <div className="mt-1">
        <DuelRoom
          view={{
            id: view.id,
            gameName: view.gameName,
            status: view.status,
            side: view.side,
            opponent: view.opponent.name,
            state: parseMorpion(view.state),
            myTurn: view.myTurn,
            result: view.result,
            resigned: view.resigned,
            version: view.version,
          }}
        />
      </div>
    </Container>
  );
}
