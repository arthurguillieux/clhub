import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { listShelves, membersWithShelves } from "@/modules/recos/data/library";
import { coverProgressOf, missingCoversOf } from "@/modules/recos/data/import";
import { CoversBar } from "./CoversBar";
import { isShelfId } from "@/modules/recos/domain/shelves";
import { Shelves, type ShelfView } from "./Shelves";

export const metadata: Metadata = { title: "La bibliothèque" };

const VIEWS: ShelfView[] = ["en-cours", "a-lire", "lu", "chez-moi", "tout"];

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ de?: string; vue?: string; rayon?: string; q?: string; affichage?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const sp = await searchParams;
  const others = (await membersWithShelves(me)).filter((m) => m.id !== me);
  const owner = sp.de && sp.de !== me ? others.find((m) => m.id === sp.de) : undefined;
  const ownerId = owner?.id ?? me;
  const items = await listShelves(ownerId, me);
  const view = VIEWS.find((v) => v === sp.vue) ?? null;

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageTitle section="bibliotheque">{owner ? `La bibliothèque de ${owner.name}` : "Ma bibliothèque"}</PageTitle>
          <p className="mt-1 text-sm text-muted">
            {owner ? "Ce qu'elle ou il lit, regarde, écoute et joue — et ce qu'on peut lui emprunter." : "Ce que tu lis, regardes, écoutes et joues, ce qui te tente, ce que tu as chez toi."}
          </p>
        </div>
        {!owner && (
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/bibliotheque/ajouter" variant="accent">
              + Ajouter
            </LinkButton>
            <LinkButton href="/bibliotheque/importer" variant="ghost">
              Importer de Babelio
            </LinkButton>
          </div>
        )}
      </div>

      {others.length > 0 && (
        <nav aria-label="Les bibliothèques du club" className="mt-5 flex gap-2 overflow-x-auto pb-1">
          <Link
            href="/bibliotheque"
            aria-current={!owner ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${!owner ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}
          >
            La mienne
          </Link>
          {others.map((m) => (
            <Link
              key={m.id}
              href={`/bibliotheque?de=${m.id}`}
              aria-current={owner?.id === m.id ? "page" : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${owner?.id === m.id ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}
            >
              {m.name}
            </Link>
          ))}
        </nav>
      )}

      {!owner && <CoversBar initial={coverProgressOf(me)} missing={await missingCoversOf(me)} />}

      <Shelves
        key={ownerId}
        items={items}
        mine={!owner}
        ownerId={ownerId}
        ownerName={owner?.name ?? ""}
        initial={{ view, shelf: isShelfId(sp.rayon) ? sp.rayon : null, q: (sp.q ?? "").slice(0, 100), display: sp.affichage === "couvertures" || (view && sp.affichage !== "etageres") ? "couvertures" : "etageres" }}
      />
    </Container>
  );
}
