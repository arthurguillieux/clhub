import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { getReco } from "@/modules/recos/data/recos";
import type { RecoScope, ShelfId } from "@/modules/recos/domain/shelves";
import { EditRecoForm } from "./EditRecoForm";

export const metadata: Metadata = { title: "Modifier la reco" };

export default async function EditRecoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getReco(id);
  if (!r) notFound();
  if (r.createdById !== session.member.id && !(await isAdminModeActive())) redirect(`/recos/${id}`);
  const mine = r.voices.find((v) => v.memberId === session.member.id);

  return (
    <Container>
      <Link href={`/recos/${id}`} className="text-sm font-medium text-muted hover:text-ink">
        ← {r.title}
      </Link>
      <div className="mt-4">
        <PageTitle section="recos">Modifier la fiche</PageTitle>
      </div>
      <EditRecoForm
        reco={{ id: r.id, shelf: r.shelf as ShelfId, scope: (r.scope as RecoScope | null) ?? null, title: r.title, creator: r.creator, year: r.year, link: r.link, imagePath: r.imagePath }}
        myNote={mine ? mine.note : undefined}
      />
    </Container>
  );
}
