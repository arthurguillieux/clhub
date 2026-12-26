import { Intro } from "@/core/ui/components/Intro";
import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { getSession } from "@/core/auth/session";
import { cardArt } from "@/modules/loups/data/games";
import { ROLES } from "@/modules/loups/domain/roles";
import { CardUploads } from "./CardUploads";

export const metadata: Metadata = { title: "Les cartes · Loups-garous" };

/** The meneur's own pictures of their cards, uploaded once and kept on the NAS. */
export default async function CardsPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const art = await cardArt(session.member.id);
  return (
    <Container size="md">
      <Link href="/jeux/loups" className="text-sm font-medium text-muted hover:text-ink">
        ← Loups-garous
      </Link>
      <div className="mt-2">
        <PageTitle section="jeux">Tes cartes</PageTitle>
      </div>
      <Intro className="mt-3" more={<>Photographie ou scanne tes propres cartes : le dos une fois, puis la face de chaque carte que tu joues. Elles apparaissent quand une carte se retourne (sur ton téléphone, ceux des joueurs et
        l&apos;écran de la salle). Elles restent sur le NAS du CLHUB, visibles seulement par tes parties. Une carte sans image garde le dessin du CLHUB.</>}>
Tes propres cartes, à la place des dessins du CLHUB.
</Intro>
      <CardUploads art={art} faces={[{ id: "verso", name: "Le dos des cartes" }, ...ROLES.map((r) => ({ id: r.id, name: r.name }))]} />
    </Container>
  );
}
