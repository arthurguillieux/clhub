import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { SectionTitle } from "@/core/ui/components/Heading";
import { ActionLink } from "@/core/ui/components/ActionLink";
import { RelativeTime } from "@/core/ui/components/RelativeTime";
import { getReco, memberTops } from "@/modules/recos/data/recos";
import { linkLabel, voicesLine } from "@/modules/recos/domain/shelves";
import { creatorLabel, scopeLabel, shelfOf, type RecoScope, type ShelfId } from "@/modules/recos/domain/shelves";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { Cover } from "../Cover";
import { ShelfIcon } from "../ShelfIcon";
import { CommentForm, DeleteCommentButton, DeleteRecoButton, TopButton, VoicePanel } from "./RecoControls";
import { today } from "@/core/date";
import { getEntry, workPeople } from "@/modules/recos/data/library";
import { pretothequeCategoryOf, verbsOf } from "@/modules/recos/domain/library";
import { LibraryPanel } from "../../bibliotheque/LibraryPanel";
import { BackToLibrary } from "./BackToLibrary";

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = isUuid(id) ? await getReco(id) : null;
  return { title: r?.title ?? "Les recos" };
}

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

export default async function RecoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const r = await getReco(id);
  if (!r) notFound();

  const me = session.member.id;
  const admin = await isAdminModeActive();
  const shelf = shelfOf(r.shelf);
  const scope = (r.scope as RecoScope | null) ?? null;
  const myVoice = r.voices.find((v) => v.memberId === me);
  const canEdit = r.createdById === me || admin;
  const myOtherTops = myVoice ? (await memberTops(me)).filter((t) => t.shelf === r.shelf && t.id !== r.id).map((t) => ({ id: t.id, title: t.title })) : [];
  const topOf = r.voices.filter((v) => v.isTop).map((v) => (v.memberId === me ? "toi" : v.name));
  const [entry, people] = await Promise.all([getEntry(r.id, me), workPeople(r.id, me)]);
  const verbs = verbsOf(r.shelf as ShelfId);
  const myItem = people.owners.find((o) => o.memberId === me)?.itemSlug ?? null;
  const nameOf = (p: { memberId: string; name: string }) => (p.memberId === me ? "toi" : p.name);
  const recommended = r.voices.length > 0;

  return (
    <Container size="lg">
      <BackToLibrary recoId={r.id}>
        {recommended ? (
          <Link href={`/recos?rayon=${r.shelf}`} className="text-sm font-medium text-muted hover:text-ink">
            ← {shelf.name}
          </Link>
        ) : (
          <Link href="/bibliotheque" className="text-sm font-medium text-muted hover:text-ink">
            ← Ma bibliothèque
          </Link>
        )}
      </BackToLibrary>

      <div className="mt-5 grid grid-cols-[7.5rem_1fr] gap-5 sm:grid-cols-[13rem_1fr] sm:gap-8">
        <Cover shelf={r.shelf as ShelfId} title={r.title} src={r.imagePath} className="shadow-xl" />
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
          {canEdit && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4">
              <ActionLink href={`/recos/${r.id}/modifier`}>Modifier la fiche</ActionLink>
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
                        o.name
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
    </Container>
  );
}
