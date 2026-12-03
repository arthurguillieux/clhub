import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { today } from "@/core/date";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { listWorks } from "@/modules/recos/data/recos";
import { isShelfId } from "@/modules/recos/domain/shelves";
import { NewRecoForm } from "../../recos/nouvelle/NewRecoForm";

export const metadata: Metadata = { title: "Ajouter à ma bibliothèque" };

export default async function AddToLibraryPage({ searchParams }: { searchParams: Promise<{ rayon?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { rayon } = await searchParams;
  const works = await listWorks();
  const known = works.map((w) => ({ id: w.id, shelf: w.shelf, title: w.title, creator: w.creator, year: w.year, imagePath: w.imagePath, voices: "" }));

  return (
    <Container>
      <Link href="/bibliotheque" className="text-sm font-medium text-muted hover:text-ink">
        ← Ma bibliothèque
      </Link>
      <div className="mt-4">
        <PageTitle section="bibliotheque">Ajouter à ma bibliothèque</PageTitle>
        <p className="mt-1 text-sm text-muted">Un livre, une BD, un film, un album, un jeu : ce que tu as fini, ce que tu es en train de lire ou de regarder, ce qui te tente, ce que tu as chez toi.</p>
      </div>
      <NewRecoForm initialShelf={isShelfId(rayon) ? rayon : null} known={known} mode="biblio" today={today()} />
    </Container>
  );
}
