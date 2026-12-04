/**
 * A work's fiche: its cover, one's own shelf, who has it, who recommends it, the comments. Shown as
 * its own page (/recos/[id]) and, opened from the Bibliothèque, in a sheet over the shelves.
 */
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { SectionTitle } from "@/core/ui/components/Heading";
import { ActionLink } from "@/core/ui/components/ActionLink";
import { RelativeTime } from "@/core/ui/components/RelativeTime";
import { memberTops, type getReco } from "@/modules/recos/data/recos";
import { linkLabel, voicesLine } from "@/modules/recos/domain/shelves";
import { creatorLabel, isBookShelf, scopeLabel, shelfOf, type RecoScope, type ShelfId } from "@/modules/recos/domain/shelves";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { Cover } from "../Cover";
import { ShelfIcon } from "../ShelfIcon";
import { hasGenres } from "@/modules/recos/domain/genres";
import { seriesView, type SeriesTome } from "@/modules/recos/data/club";
import { AskButton, CommentForm, DeleteCommentButton, DeleteRecoButton, GenresEditor, MoveShelfButton, TopButton, VoicePanel } from "./RecoControls";
import { today } from "@/core/date";
import { getEntry, workPeople } from "@/modules/recos/data/library";
import { pretothequeCategoryOf, verbsOf } from "@/modules/recos/domain/library";
import { LibraryPanel } from "../../bibliotheque/LibraryPanel";

export type Reco = NonNullable<Awaited<ReturnType<typeof getReco>>>;

function Avatar({ name, image }: { name: string; image: string | null }) {
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element -- a member's avatar
    <img src={image} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-[#08080d]" style={{ background: avatarColor(name) }}>
      {avatarInitial(name)}
    </span>
  );
}

export async function RecoFiche({ reco: r }: { reco: Reco }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const me = session.member.id;
  const admin = await isAdminModeActive();
  const shelf = shelfOf(r.shelf);
  const scope = (r.scope as RecoScope | null) ?? null;
  const myVoice = r.voices.find((v) => v.memberId === me);
  const canEdit = r.createdById === me || admin;
  const myOtherTops = myVoice ? (await memberTops(me)).filter((t) => t.shelf === r.shelf && t.id !== r.id).map((t) => ({ id: t.id, title: t.title })) : [];
  const topOf = r.voices.filter((v) => v.isTop).map((v) => (v.memberId === me ? "toi" : v.name));
  const [entry, people, series] = await Promise.all([getEntry(r.id, me), workPeople(r.id, me), seriesView(r.id, me)]);
  const verbs = verbsOf(r.shelf as ShelfId);
  const myItem = people.owners.find((o) => o.memberId === me)?.itemSlug ?? null;
  const nameOf = (p: { memberId: string; name: string }) => (p.memberId === me ? "toi" : p.name);
  const recommended = r.voices.length > 0;
  // A book in the wrong rayon (BD ↔ roman): anyone who has it on their shelves, or recommends it,
  // puts it right — not only the one who made the fiche.
  const canMove = isBookShelf(r.shelf) && (canEdit || !!entry || !!myVoice);

  return (
    <>

      <div className="grid grid-cols-[7.5rem_1fr] gap-5 sm:grid-cols-[13rem_1fr] sm:gap-8">
        <Cover shelf={r.shelf as ShelfId} title={r.title} src={r.imagePath} className="shadow-xl" full />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold tracking-[0.12em] text-cat-bricolage uppercase">
            <ShelfIcon shelf={r.shelf as ShelfId} size={14} />
            {shelf.name}
            {scopeLabel(scope) && <span className="text-muted">· {scopeLabel(scope)}</span>}
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink text-balance sm:text-4xl">{r.title}</h1>
          {(r.creator || r.year) && (
            <p className="mt-2 text-sm text-muted">
              {r.creator && (
                <>
                  {creatorLabel(r.shelf as ShelfId, scope)} <span className="font-semibold text-ink">{r.creator}</span>
                </>
              )}
              {r.creator && r.year ? " · " : ""}
              {r.year}
            </p>
          )}
          {hasGenres(r.shelf) && <GenresEditor recoId={r.id} genres={r.genres} editable={canEdit || !!entry || !!myVoice} />}
          {topOf.length > 0 && (
            <p className="mt-2 text-sm font-semibold text-cat-bricolage">
              <span aria-hidden="true">★ </span>Dans le top 3 de {voicesLine(topOf, 4)}
            </p>
          )}
          <div className="mt-4 hidden flex-wrap items-center gap-2 sm:flex">
                        {r.link && (
              <a href={r.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold text-ink hover:bg-surface">
                {linkLabel(r.shelf as ShelfId, r.link)} ↗
              </a>
            )}
          </div>
          {(canEdit || canMove) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4">
              {canEdit && <ActionLink href={`/recos/${r.id}/modifier`}>Modifier la fiche</ActionLink>}
              {canMove && isBookShelf(r.shelf) && <MoveShelfButton recoId={r.id} from={r.shelf} />}
              {admin && <DeleteRecoButton recoId={r.id} title={r.title} />}
            </div>
          )}
        </div>
      </div>

      {/* On a phone, the buttons get the full width under the cover. */}
      <div className="mt-4 flex flex-wrap items-center gap-2 sm:hidden">
                {r.link && (
          <a href={r.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm font-semibold text-ink hover:bg-surface">
            {linkLabel(r.shelf as ShelfId, r.link)} ↗
          </a>
        )}
      </div>

      <section className="mt-8">
        <SectionTitle>Ma bibliothèque</SectionTitle>
        <div className="mt-3">
          <LibraryPanel
            recoId={r.id}
            entry={entry ? { status: entry.status as "a-lire" | "en-cours" | "lu" | null, finishedOn: entry.finishedOn, rating: entry.rating, owned: entry.owned, itemSlug: myItem, discreet: entry.discreet } : null}
            verbs={verbs}
            lendable={pretothequeCategoryOf(r.shelf as ShelfId) !== null}
            today={today()}
          />
        </div>
        {(people.owners.some((o) => o.memberId !== me) || people.readers.some((p) => p.memberId !== me) || people.current.some((p) => p.memberId !== me)) && (
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-muted">
            {people.owners.some((o) => o.memberId !== me) && (
              <li>
                <span className="font-semibold text-ink">Chez </span>
                {people.owners
                  .filter((o) => o.memberId !== me)
                  .map((o, i, all) => (
                    <span key={o.memberId}>
                      {o.itemSlug ? (
                        <Link href={`/pretotheque/${o.itemSlug}`} className="font-semibold text-cat-bricolage hover:underline">
                          {o.name} (à emprunter)
                        </Link>
                      ) : (
                        <>
                          {o.name}
                          {!entry?.owned && (
                            <>
                              {" "}
                              (<AskButton recoId={r.id} ownerId={o.memberId} name={o.name} />)
                            </>
                          )}
                        </>
                      )}
                      {i < all.length - 1 ? ", " : ""}
                    </span>
                  ))}
              </li>
            )}
            {people.readers.some((p) => p.memberId !== me) && (
              <li>
                <span className="font-semibold text-ink">{verbs.done} par </span>
                {voicesLine(people.readers.map(nameOf), 6)}
              </li>
            )}
            {people.current.some((p) => p.memberId !== me) && (
              <li>
                <span className="font-semibold text-ink">En cours chez </span>
                {voicesLine(people.current.map(nameOf), 6)}
              </li>
            )}
          </ul>
        )}
      </section>

      {series && <SeriesSection series={series} current={r.id} />}

      <section className="mt-10">
        <SectionTitle>Recommandé par</SectionTitle>
        {!recommended && <p className="mt-3 text-sm text-muted">Personne ne le recommande encore.</p>}
        <ul className="mt-3 flex flex-col gap-3">
          {r.voices.map((v) => (
            <li key={v.memberId} className="flex gap-3 rounded-xl border border-line bg-surface p-4">
              <Avatar name={v.name} image={v.image} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <Link href={`/recos?par=${v.memberId}`} className="font-semibold text-ink hover:underline">
                    {v.memberId === me ? "Toi" : v.name}
                  </Link>{" "}
                  <RelativeTime date={v.createdAt} className="text-xs text-muted" />
                </p>
                {v.note ? <p className="mt-1 text-sm whitespace-pre-line text-ink [text-align:justify] hyphens-auto">{v.note}</p> : <p className="mt-1 text-sm text-muted italic">Sans un mot, mais recommandé quand même.</p>}
              </div>
            </li>
          ))}
        </ul>
        {myVoice && (
          <div className="mt-4">
            <TopButton recoId={r.id} inTop={myVoice.isTop} shelfName={shelf.name} others={myOtherTops} />
          </div>
        )}
        <div className="mt-4">
          <VoicePanel recoId={r.id} mine={!!myVoice} note={myVoice?.note ?? null} onlyVoice={!!myVoice && r.voices.length === 1} first={!recommended} />
        </div>
      </section>

      <section className="mt-10">
        <SectionTitle>Commentaires{r.comments.length > 0 ? ` (${r.comments.length})` : ""}</SectionTitle>
        {r.comments.length > 0 && (
          <ul className="mt-3 flex flex-col gap-3">
            {r.comments.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar name={c.name} image={c.image} />
                <div className="min-w-0 flex-1 rounded-xl bg-surface px-4 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-sm">
                      <span className="font-semibold text-ink">{c.authorId === me ? "Toi" : c.name}</span> <RelativeTime date={c.createdAt} className="text-xs text-muted" />
                    </p>
                    {(c.authorId === me || admin) && <DeleteCommentButton commentId={c.id} />}
                  </div>
                  <p className="mt-1 text-sm whitespace-pre-line text-ink">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <CommentForm recoId={r.id} />
        </div>
      </section>
    </>
  );
}

/**
 * « La série »: every tome the club knows, numbered, the one shown ringed — orange when it's at
 * home, outlined when read; then what one doesn't have and where it is, and the numbers nobody has.
 */
function SeriesSection({ series, current }: { series: { name: string; tomes: SeriesTome[]; nobody: number[] }; current: string }) {
  const missing = series.tomes.filter((t) => !t.mine?.owned);
  const label = (n: number) => (Number.isInteger(n) ? String(n) : n.toLocaleString("fr-FR"));
  return (
    <section className="mt-8" aria-label="La série">
      <SectionTitle>La série · {series.name}</SectionTitle>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {series.tomes.map((t) => {
          const state = t.mine?.owned ? "chez toi" : t.mine?.status === "lu" ? "lu" : t.holders.length ? `chez ${t.holders.map((h) => h.name).join(", ")}` : "au club";
          return (
            <li key={t.recoId}>
              <Link
                href={`/recos/${t.recoId}`}
                title={`${t.title} — ${state}`}
                aria-label={`Tome ${label(t.number)}, ${state}`}
                aria-current={t.recoId === current ? "page" : undefined}
                className={`inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-xs font-bold tabular-nums ${
                  t.mine?.owned ? "bg-cat-bricolage text-black" : t.mine?.status === "lu" ? "border-2 border-cat-bricolage text-ink" : "border border-line text-muted hover:text-ink"
                } ${t.recoId === current ? "ring-2 ring-ink ring-offset-2 ring-offset-ground" : ""}`}
              >
                {label(t.number)}
              </Link>
            </li>
          );
        })}
      </ul>
      {missing.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          <span className="font-semibold text-ink">Pas chez toi : </span>
          {missing.map((t, i) => (
            <span key={t.recoId}>
              {i > 0 && ", "}
              tome {label(t.number)}
              {t.holders.length > 0 &&
                ` (chez ${t.holders.map((h) => h.name + (h.itemSlug ? ", à emprunter" : "")).join(" ; ")})`}
            </span>
          ))}
          .
        </p>
      )}
      {series.nobody.length > 0 && <p className="mt-1 text-sm text-muted">Personne au club n&apos;a le{series.nobody.length > 1 ? "s tomes" : " tome"} {series.nobody.join(", ")}.</p>}
    </section>
  );
}
