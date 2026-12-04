import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/core/ui/components/Container";
import { getReco } from "@/modules/recos/data/recos";
import { shelfOf } from "@/modules/recos/domain/shelves";
import { BackToLibrary } from "./BackToLibrary";
import { RecoFiche } from "./RecoFiche";

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = isUuid(id) ? await getReco(id) : null;
  return { title: r?.title ?? "Les recos" };
}

export default async function RecoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const r = await getReco(id);
  if (!r) notFound();
  return (
    <Container size="lg">
      <BackToLibrary recoId={r.id}>
        {r.voices.length > 0 ? (
          <Link href={`/recos?rayon=${r.shelf}`} className="text-sm font-medium text-muted hover:text-ink">
            ← {shelfOf(r.shelf).name}
          </Link>
        ) : (
          <Link href="/bibliotheque" className="text-sm font-medium text-muted hover:text-ink">
            ← Ma bibliothèque
          </Link>
        )}
      </BackToLibrary>
      <div className="mt-5">
        <RecoFiche reco={r} />
      </div>
    </Container>
  );
}
