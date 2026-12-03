import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { listListings } from "@/modules/dons/data/listings";
import { listDonCategories } from "@/modules/dons/data/categories";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { DonsCatalog } from "./DonsCatalog";

export const metadata: Metadata = { title: "Dons" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function DonsPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; de?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const sp = await searchParams;
  const [categories, listings] = await Promise.all([listDonCategories(), listListings()]);
  const category = categories.find((c) => c.id === sp.category)?.id ?? null;

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageTitle section="dons">Cabanes à dons</PageTitle>
          <p className="mt-1 text-sm text-muted">Dons, troc et petites ventes entre membres.</p>
        </div>
        <LinkButton href="/dons/new" variant="accent">
          + Proposer un objet
        </LinkButton>
      </div>
      <DonsCatalog
        items={listings.map((l) => ({
          id: l.id,
          title: l.title,
          categoryId: l.categoryId,
          photoPath: l.photoPath,
          authorId: l.createdById,
          authorName: l.authorName,
          status: l.status,
          price: l.isFree ? "Gratuit" : l.priceText || "Prix à discuter",
          free: l.isFree,
          interested: l.interestCount,
          words: (l.description ?? "").slice(0, 400),
        }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        me={session.member.id}
        initial={{ category, q: (sp.q ?? "").slice(0, 100), giver: sp.de && UUID.test(sp.de) ? sp.de : null }}
      />
    </Container>
  );
}
