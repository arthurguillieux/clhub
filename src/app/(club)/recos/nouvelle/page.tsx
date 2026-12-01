import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { listLibrary } from "@/modules/recos/data/recos";
import { isShelfId, voicesLine } from "@/modules/recos/domain/shelves";
import { NewRecoForm } from "./NewRecoForm";

export const metadata: Metadata = { title: "Recommander" };

export default async function NewRecoPage({ searchParams }: { searchParams: Promise<{ rayon?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { rayon } = await searchParams;
  const library = await listLibrary();
  const known = library.map((e) => ({ id: e.id, shelf: e.shelf, title: e.title, creator: e.creator, year: e.year, imagePath: e.imagePath, voices: voicesLine(e.voices.map((v) => v.name)) }));

  return (
    <Container>
      <Link href="/recos" className="text-sm font-medium text-muted hover:text-ink">
        ← Les recos
      </Link>
      <div className="mt-4">
        <PageTitle section="recos">Recommander</PageTitle>
        <p className="mt-1 text-sm text-muted">Un film, une série, une BD, un roman, de la musique, un podcast, un jeu : ce que tu as aimé et que les copains devraient connaître.</p>
      </div>
      <NewRecoForm initialShelf={isShelfId(rayon) ? rayon : null} known={known} />
    </Container>
  );
}
