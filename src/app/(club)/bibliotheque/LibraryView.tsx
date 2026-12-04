import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { listShelves, membersWithShelves, type ShelfItem } from "@/modules/recos/data/library";
import { memberTops } from "@/modules/recos/data/recos";
import { SHELF_IDS } from "@/modules/recos/domain/shelves";
import { coverProgressOf, missingCoversOf } from "@/modules/recos/data/import";
import { CoversBar } from "./CoversBar";
import { Shelves } from "./Shelves";


export type LibraryParams = { vue?: string; rayon?: string; q?: string; affichage?: string };

/**
 * A Bibliothèque: one's own (/bibliotheque) or another member's (/bibliotheque/de/[id]) — the owner
 * in the path, not in `?de=`: a fiche opened over the shelves needs an address without a query
 * (see Shelves.tsx, « openFiche »).
 */
export async function LibraryView({ de }: { de: string | null }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const others = (await membersWithShelves(me)).filter((m) => m.id !== me);
  const owner = de && de !== me ? others.find((m) => m.id === de) : undefined;
  const ownerId = owner?.id ?? me;
  const [items, topWorks] = await Promise.all([listShelves(ownerId, me), memberTops(ownerId)]);
  // The top 3 of each rayon, rayon by rayon; a work not on the shelves gets a spine all the same.
  const onShelves = new Map(items.map((e) => [e.recoId, e]));
  const tops: ShelfItem[] = topWorks
    .sort((a, b) => SHELF_IDS.indexOf(a.shelf) - SHELF_IDS.indexOf(b.shelf))
    .map(
      (t) =>
        onShelves.get(t.id) ?? {
          recoId: t.id,
          shelf: t.shelf,
          scope: null,
          title: t.title,
          creator: t.creator,
          year: t.year,
          imagePath: t.imagePath,
          coverColor: null,
          status: null,
          finishedOn: null,
          rating: null,
          owned: false,
          itemSlug: null,
          discreet: false,
          recommended: true,
          updatedAt: "",
        },
    );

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
              href={`/bibliotheque/de/${m.id}`}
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
        tops={tops}
        mine={!owner}
        ownerId={ownerId}
        ownerName={owner?.name ?? ""}
        // What's shown is read from the address's « # » once in the browser (see Shelves.tsx).
        initial={{ view: null, shelf: null, q: "", display: "etageres" }}
      />
    </Container>
  );
}
