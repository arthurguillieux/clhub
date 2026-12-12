import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { getTableView } from "@/modules/perudo/data/tables";
import { PerudoRoom } from "../PerudoRoom";

export const metadata: Metadata = { title: "Perudo" };
export const dynamic = "force-dynamic";

/** Une table de Perudo : seuls ses joueurs la voient, et chacun ne voit que ses propres dés. */
export default async function PerudoPage({ params }: { params: Promise<{ id: string }> }) {
  const me = (await getSession())!.member.id;
  const view = await getTableView((await params).id, me);
  if (!view) notFound();
  const { updatedAt: _updatedAt, ...room } = view;
  void _updatedAt;
  return (
    <Container size="sm">
      <Link href="/jeux/arene/duel" className="-mt-6 inline-block py-1 text-sm font-medium text-muted hover:text-ink sm:mt-0">
        ← Les duels
      </Link>
      <div className="mt-1">
        <PerudoRoom view={room} />
      </div>
    </Container>
  );
}
