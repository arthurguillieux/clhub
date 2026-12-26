import { Intro } from "@/core/ui/components/Intro";
import type { Metadata } from "next";
import Link from "next/link";
import { inArray } from "drizzle-orm";
import { homeIds } from "@/modules/household/data";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { item } from "@/core/db/schema";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { GARAGE } from "@/modules/pretotheque/garage";
import { fold } from "@/modules/recos/domain/shelves";
import { GarageTour } from "./GarageTour";

export const metadata: Metadata = { title: "Le tour du garage" };

/** « Le tour du garage »: tick what one has, the Prêtothèque is filled. */
export default async function GarageTourPage() {
  const me = (await getSession())!.member.id;
  const mine = (await db.select({ name: item.name }).from(item).where(inArray(item.ownerId, await homeIds(me)))).map((r) => fold(r.name));
  return (
    <Container size="md">
      <Link href="/pretotheque" className="text-sm font-medium text-muted hover:text-ink">
        ← Prêtothèque
      </Link>
      <div className="mt-4">
        <PageTitle section="pretotheque">Le tour du garage</PageTitle>
        <Intro className="mt-1" more={<>Coche ce que tu as et que tu veux bien prêter : tout part dans la Prêtothèque d&apos;un coup, rangé et avec les consignes utiles. Les photos et les détails, plus tard — ou jamais.</>}>
Coche ce que tu veux bien prêter.
</Intro>
      </div>
      <GarageTour rooms={GARAGE.map((r) => ({ room: r.room, things: r.things.map((t) => ({ name: t.name, have: mine.includes(fold(t.name)) })) }))} />
    </Container>
  );
}
