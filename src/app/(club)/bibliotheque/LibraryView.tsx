import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { listShelves, membersWithShelves, type ShelfItem } from "@/modules/recos/data/library";
import { memberTops } from "@/modules/recos/data/recos";
import { SHELF_IDS } from "@/modules/recos/domain/shelves";
import { coverProgressOf, missingCoversOf } from "@/modules/recos/data/import";
import { listMembersForAnnouncement } from "@/modules/announcements/send";
import { householdNames, householdOf, householdsById } from "@/modules/household/data";
import { CoversBar } from "./CoversBar";
import { Crossings } from "./Crossings";
import { listCrossings } from "@/modules/recos/data/club";
import { Shelves } from "./Shelves";


export type LibraryParams = { vue?: string; rayon?: string; q?: string; affichage?: string };

/**
 * A Bibliothèque: one's own (/bibliotheque) or another member's (/bibliotheque/de/[id]) — the owner
 * in the path, not in `?de=`: a fiche opened over the shelves needs an address without a query
 * (see Shelves.tsx). Members who live together (Paramètres › Mon foyer) have one: what either of
 * them has at home is « Chez nous », what each reads is shown one person at a time.
 */
export async function LibraryView({ de }: { de: string | null }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const [withShelves, households, everyone] = await Promise.all([membersWithShelves(me), householdsById(), listMembersForAnnouncement()]);
  const nameOf = (id: string) => everyone.find((m) => m.id === id)?.name ?? "Un membre";
  const myHome = households.get(me) ?? [me];
  // Whose reading is shown: the member asked for, if they have shelves or live with someone.
  const ownerId = de && de !== me && (withShelves.some((m) => m.id === de) || households.has(de)) ? de : me;
  const mine = ownerId === me;
  const ownerName = mine ? "" : nameOf(ownerId);
  const home = await householdOf(ownerId);
  const ours = !!home && myHome.includes(ownerId);
  const homeName = home ? householdNames(home.members.map((m) => (m.id === me ? "toi" : m.name)).sort((x, y) => (x === "toi" ? 1 : y === "toi" ? -1 : 0))) : null;
  // The list of the club's Bibliothèques: one per household, one's own first.
  const groups: { ids: string[]; label: string }[] = [];
  for (const m of withShelves) {
    const ids = households.get(m.id) ?? [m.id];
    if (ids.includes(me) || groups.some((g) => g.ids.includes(m.id))) continue;
    groups.push({ ids, label: householdNames(ids.map(nameOf)) });
  }
  for (const ids of new Set(households.values())) if (!ids.includes(me) && !groups.some((g) => g.ids.includes(ids[0]!))) groups.push({ ids, label: householdNames(ids.map(nameOf)) });
  groups.sort((x, y) => x.label.localeCompare(y.label, "fr"));
  const partners = home ? home.members.filter((m) => m.id !== ownerId) : [];
  const [own, topWorks, ...theirs] = await Promise.all([listShelves(ownerId, me), memberTops(ownerId), ...partners.map((p) => listShelves(p.id, me))]);
  // « Chez nous »: what the others of the household have at home joins one's shelves; their reading doesn't.
  const byWork = new Map(own.map((e) => [e.recoId, e]));
  for (const e of theirs.flat()) {
    if (!e.owned) continue;
    const there = byWork.get(e.recoId);
    if (there) byWork.set(e.recoId, { ...there, owned: true, itemSlug: there.itemSlug ?? e.itemSlug });
    else byWork.set(e.recoId, { ...e, status: null, finishedOn: null, rating: null, recommended: false });
  }
  const items = [...byWork.values()];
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
          addedAt: "",
          genres: t.genres,
        },
    );

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageTitle section="bibliotheque">{ours ? "Notre bibliothèque" : home ? `La bibliothèque de ${homeName}` : mine ? "Ma bibliothèque" : `La bibliothèque de ${ownerName}`}</PageTitle>
          <p className="mt-1 text-sm text-muted">
            {home
              ? `Ce que ${ours ? "vous avez" : "ils ont"} à la maison est commun ; ce que chacun lit, regarde, écoute et joue reste à lui.`
              : mine
                ? "Ce que tu lis, regardes, écoutes et joues, ce qui te tente, ce que tu as chez toi."
                : "Ce qu'elle ou il lit, regarde, écoute et joue — et ce qu'on peut lui emprunter."}
          </p>
        </div>
        {mine && (
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/bibliotheque/ajouter" variant="accent">
              + Ajouter
            </LinkButton>
            <LinkButton href="/bibliotheque/en-librairie" variant="ghost">
              En librairie
            </LinkButton>
            <LinkButton href="/bibliotheque/importer" variant="ghost">
              Importer de Babelio
            </LinkButton>
          </div>
        )}
      </div>

      {groups.length > 0 && (
        <nav aria-label="Les bibliothèques du club" className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {[{ ids: myHome, label: myHome.length > 1 ? "La nôtre" : "La mienne", href: "/bibliotheque" }, ...groups.map((g) => ({ ...g, href: `/bibliotheque/de/${g.ids[0]}` }))].map((g) => {
            const here = g.ids.includes(ownerId);
            return (
              <Link
                key={g.href}
                href={g.href}
                aria-current={here ? "page" : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${here ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}
              >
                {g.label}
              </Link>
            );
          })}
        </nav>
      )}

      {home && (
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Les lectures de">
          <span className="text-xs text-muted">Les lectures de :</span>
          {home.members.map((m) => (
            <Link
              key={m.id}
              href={m.id === me ? "/bibliotheque" : `/bibliotheque/de/${m.id}`}
              aria-current={m.id === ownerId ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold ${m.id === ownerId ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
            >
              {m.id === me ? "Moi" : m.name}
            </Link>
          ))}
        </div>
      )}

      {mine && <Crossings list={await listCrossings(me)} />}
      {mine && <CoversBar initial={coverProgressOf(me)} missing={await missingCoversOf(me)} />}

      <Shelves
        key={ownerId}
        items={items}
        tops={tops}
        mine={mine}
        ownerId={ownerId}
        ownerName={ownerName}
        home={home ? (ours ? "nous" : homeName) : null}
        // What's shown is read from the address's « # » once in the browser (see Shelves.tsx).
        initial={{ view: null, shelf: null, q: "", display: "etageres" }}
      />
    </Container>
  );
}
