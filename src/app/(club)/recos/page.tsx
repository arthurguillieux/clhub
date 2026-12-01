import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { listLibrary } from "@/modules/recos/data/recos";
import { isShelfId } from "@/modules/recos/domain/shelves";
import { Library } from "./Library";

export const metadata: Metadata = { title: "Les recos" };

export default async function RecosPage({ searchParams }: { searchParams: Promise<{ rayon?: string; q?: string; par?: string; liste?: string; vue?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const sp = await searchParams;
  const entries = await listLibrary();
  const shelf = isShelfId(sp.rayon) ? sp.rayon : null;

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageTitle section="recos">Les recos</PageTitle>
          <p className="mt-1 text-sm text-muted">Les films, les livres, la musique, les podcasts et les jeux que les copains recommandent.</p>
        </div>
        <LinkButton href={shelf ? `/recos/nouvelle?rayon=${shelf}` : "/recos/nouvelle"} variant="accent">
          + Recommander
        </LinkButton>
      </div>
      <Library
        entries={entries}
        me={session.member.id}
        initial={{ shelf, q: (sp.q ?? "").slice(0, 100), by: sp.par && /^[0-9a-f-]{36}$/i.test(sp.par) ? sp.par : null, mine: sp.liste === "1", tops: sp.vue === "tops" }}
      />
    </Container>
  );
}
