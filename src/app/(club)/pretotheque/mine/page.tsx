import Link from "next/link";
import { DeleteProjectButton } from "./DeleteProjectButton";
import { HideBookingButton } from "./HideBookingButton";
import { DatesEditor, ProposalButtons } from "./DatesEditor";
import { getSession } from "@/core/auth/session";
import { householdNames, householdOf } from "@/modules/household/data";
import { listItems } from "@/modules/pretotheque/data/items";
import {
  listBookingsByBorrower,
  listLoansForOwner,
  listPendingRequestsForOwner,
} from "@/modules/pretotheque/data/bookings";
import { listWaitlistForMember } from "@/modules/pretotheque/data/waitlist";
import { listProjectsForMember } from "@/modules/pretotheque/data/projects";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { Badge } from "@/core/ui/components/Badge";
import { formatFrench, type CalendarDate } from "@/core/date";
import { itemStatusLabel } from "@/core/ui/categories";
import {
  approveRequest,
  cancelMyBooking,
  confirmPickup,
  confirmReturn,
  leaveWaitlistEntry,
  rejectRequest,
} from "./actions";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mes objets" };

const BOOKING_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  approved: "Confirmé",
  active: "En cours",
  returned: "Rendu",
  rejected: "Refusé",
  cancelled: "Annulé",
  expired: "Expiré",
};

function ActionButton({
  action,
  bookingId,
  label,
  variant = "ghost",
}: {
  action: (bookingId: string) => Promise<void>;
  bookingId: string;
  label: string;
  variant?: "primary" | "ghost";
}) {
  const bound = action.bind(null, bookingId);
  const style =
    variant === "primary"
      ? "bg-primary text-primary-ink hover:opacity-90"
      : "border border-line text-ink hover:bg-surface";
  return (
    <form action={bound}>
      <button type="submit" className={`rounded-full px-3 py-1.5 text-xs font-semibold ${style}`}>
        {label}
      </button>
    </form>
  );
}

export default async function MyPretothequePage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const me = session.member.id;
  const home = await householdOf(me);
  const others = home ? householdNames(home.members.filter((m) => m.id !== me).map((m) => m.name)) : null;
  const [myItems, myBookings, pendingRequests, myWaitlist, myProjects, myLoans] = await Promise.all([
    listItems({ ownerIds: home?.members.map((m) => m.id) ?? [me] }),
    listBookingsByBorrower(session.member.id),
    listPendingRequestsForOwner(session.member.id),
    listWaitlistForMember(session.member.id),
    listProjectsForMember(session.member.id),
    listLoansForOwner(session.member.id),
  ]);
  const proposals = myLoans.filter((l) => l.proposedStartDate && l.proposedEndDate);

  return (
    <Container size="lg">
      <PageTitle section="pretotheque">Mon activité</PageTitle>
      {others && <p className="mt-1 text-sm text-muted [text-align:justify]">Votre garage est commun : tu vois et tu gères aussi les objets et les demandes de {others}. Les emprunts restent à chacun.</p>}

      <section className="mt-10">
        <SectionTitle>
          À valider {pendingRequests.length + proposals.length > 0 && <Badge className="ml-2">{pendingRequests.length + proposals.length}</Badge>}
        </SectionTitle>
        {proposals.length > 0 && (
          <Card className="mt-3 divide-y divide-line-soft">
            {proposals.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/pretotheque/${l.itemSlug}`} className="text-sm font-semibold text-ink hover:underline">
                    {l.itemName}
                  </Link>
                  <p className="text-xs text-muted">
                    {l.borrowerName} {l.status === "active" ? "voudrait prolonger" : "voudrait changer les dates"} : du {formatFrench(l.proposedStartDate as CalendarDate)} au {formatFrench(l.proposedEndDate as CalendarDate)} (actuellement du{" "}
                    {formatFrench(l.startDate as CalendarDate)} au {formatFrench(l.endDate as CalendarDate)})
                  </p>
                </div>
                <ProposalButtons bookingId={l.id} />
              </div>
            ))}
          </Card>
        )}
        {pendingRequests.length === 0 && proposals.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Rien à valider pour l&apos;instant.</p>
        ) : pendingRequests.length === 0 ? null : (
          <Card className="mt-3 divide-y divide-line-soft">
            {pendingRequests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/pretotheque/${r.itemSlug}`} className="text-sm font-semibold text-ink hover:underline">
                    {r.itemName}
                  </Link>
                  <p className="text-xs text-muted">
                    {r.borrowerName} — du {formatFrench(r.startDate as CalendarDate)} au{" "}
                    {formatFrench(r.endDate as CalendarDate)}
                  </p>
                  {r.message && <p className="mt-1 text-xs text-ink italic">« {r.message} »</p>}
                </div>
                <div className="flex gap-2">
                  <ActionButton action={approveRequest} bookingId={r.id} label="Accepter" variant="primary" />
                  <ActionButton action={rejectRequest} bookingId={r.id} label="Refuser" />
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      {myLoans.length > 0 && (
        <section className="mt-10">
          <SectionTitle>{home ? "Nos objets prêtés" : "Mes objets prêtés"}</SectionTitle>
          <Card className="mt-3 divide-y divide-line-soft">
            {myLoans.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/pretotheque/${l.itemSlug}`} className="text-sm font-semibold text-ink hover:underline">
                    {l.itemName}
                  </Link>
                  <p className="text-xs text-muted">
                    {l.borrowerName} — du {formatFrench(l.startDate as CalendarDate)} au {formatFrench(l.endDate as CalendarDate)} — {BOOKING_STATUS_LABELS[l.status] ?? l.status}
                  </p>
                </div>
                <DatesEditor bookingId={l.id} start={l.startDate} end={l.endDate} mode="owner" trigger="Changer les dates" />
              </div>
            ))}
          </Card>
        </section>
      )}

      <section className="mt-10">
        <SectionTitle>Mes emprunts</SectionTitle>
        {myBookings.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Tu n&apos;as encore rien emprunté.</p>
        ) : (
          <Card className="mt-3 divide-y divide-line-soft">
            {myBookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/pretotheque/${b.itemSlug}`} className="text-sm font-semibold text-ink hover:underline">
                    {b.itemName}
                  </Link>
                  <p className="text-xs text-muted">
                    Du {formatFrench(b.startDate as CalendarDate)} au{" "}
                    {formatFrench(b.endDate as CalendarDate)} —{" "}
                    {BOOKING_STATUS_LABELS[b.status] ?? b.status}
                  </p>
                  {b.proposedStartDate && b.proposedEndDate && (
                    <p className="mt-1 text-xs text-ink">
                      Demande en attente : du {formatFrench(b.proposedStartDate as CalendarDate)} au {formatFrench(b.proposedEndDate as CalendarDate)}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {(b.status === "pending" || b.status === "approved" || b.status === "active") && (
                    <DatesEditor bookingId={b.id} start={b.startDate} end={b.endDate} mode="borrower" trigger={b.status === "active" ? "Prolonger" : "Changer les dates"} />
                  )}
                  {b.status === "approved" && (
                    <ActionButton action={confirmPickup} bookingId={b.id} label="J'ai récupéré" variant="primary" />
                  )}
                  {b.status === "active" && (
                    <ActionButton action={confirmReturn} bookingId={b.id} label="J'ai rendu" variant="primary" />
                  )}
                  {(b.status === "pending" || b.status === "approved") && (
                    <ActionButton action={cancelMyBooking} bookingId={b.id} label="Annuler" />
                  )}
                  {(b.status === "returned" || b.status === "rejected" || b.status === "cancelled" || b.status === "expired") && (
                    <HideBookingButton bookingId={b.id} itemName={b.itemName} />
                  )}
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <SectionTitle>Mes chantiers</SectionTitle>
          <Link
            href="/pretotheque/coup-de-main"
            className="text-xs font-semibold text-primary underline underline-offset-2"
          >
            Besoin d&apos;un coup de main ?
          </Link>
        </div>
        {myProjects.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Un projet qui demande plusieurs objets, ou des bras ? Demande un coup de main :
            tout le club est prévenu.
          </p>
        ) : (
          <Card className="mt-3 divide-y divide-line-soft">
            {myProjects.map((p) => (
              <div key={p.id} className="p-4">
                <p className="text-sm font-semibold text-ink">{p.name}</p>
                <p className="text-xs text-muted">
                  Du {formatFrench(p.startDate as CalendarDate)} au{" "}
                  {formatFrench(p.endDate as CalendarDate)}
                </p>
                <ul className="mt-2 flex flex-col gap-1">
                  {p.bookings.map((b) => (
                    <li key={b.bookingId} className="flex items-center justify-between text-xs">
                      <Link
                        href={`/pretotheque/${b.itemSlug}`}
                        className="text-ink hover:underline"
                      >
                        {b.itemName}
                      </Link>
                      <span className="text-muted">
                        {BOOKING_STATUS_LABELS[b.status] ?? b.status}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3">
                  <DeleteProjectButton projectId={p.id} name={p.name} />
                </div>
              </div>
            ))}
          </Card>
        )}
      </section>

      {myWaitlist.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Mes listes d&apos;attente</SectionTitle>
          <Card className="mt-3 divide-y divide-line-soft">
            {myWaitlist.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <Link href={`/pretotheque/${w.itemSlug}`} className="text-sm font-semibold text-ink hover:underline">
                    {w.itemName}
                  </Link>
                  <p className="text-xs text-muted">
                    Du {formatFrench(w.startDate as CalendarDate)} au{" "}
                    {formatFrench(w.endDate as CalendarDate)} —{" "}
                    {w.notifiedAt ? "C'est libre !" : "En attente d'une place"}
                  </p>
                </div>
                <ActionButton action={leaveWaitlistEntry} bookingId={w.id} label="Se désinscrire" />
              </div>
            ))}
          </Card>
        </section>
      )}

      <section className="mt-10">
        <SectionTitle>{home ? "Nos objets" : "Mes objets"}</SectionTitle>
        {myItems.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            Tu n&apos;as encore rien ajouté au catalogue —{" "}
            <Link href="/pretotheque/new" className="text-primary underline underline-offset-2">
              ajoute un objet
            </Link>
            .
          </p>
        ) : (
          <Card className="mt-3 divide-y divide-line-soft">
            {myItems.map((it) => (
              <Link
                key={it.id}
                href={`/pretotheque/${it.slug}`}
                className="flex items-center justify-between p-4 text-sm hover:bg-surface"
              >
                <span className="font-medium text-ink">
                  {it.name}
                  {it.ownerId !== me && <span className="block text-xs font-normal text-muted">ajouté par {it.ownerName}</span>}
                </span>
                <span className="text-xs text-muted">
                  {itemStatusLabel(it.status)}
                </span>
              </Link>
            ))}
          </Card>
        )}
      </section>
    </Container>
  );
}
