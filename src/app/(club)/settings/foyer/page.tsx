import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { Card } from "@/core/ui/components/Card";
import { listMembersForAnnouncement } from "@/modules/announcements/send";
import { householdNames, householdOf, householdsById, pendingInvites } from "@/modules/household/data";
import { SettingsHead } from "../SettingsRow";
import { AnswerButtons, CancelInviteButton, InviteForm, LeaveButton } from "./FoyerControls";

export const metadata: Metadata = { title: "Mon foyer" };

/**
 * « Mon foyer »: the member one lives with. Together, what you have at home is one Bibliothèque
 * — « Chez nous » —; what each of you reads stays your own.
 */
export default async function FoyerPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const [home, invites, members, taken] = await Promise.all([householdOf(me), pendingInvites(me), listMembersForAnnouncement(), householdsById()]);
  const others = home ? householdNames(home.members.filter((m) => m.id !== me).map((m) => m.name)) : null;

  return (
    <Container size="sm">
      <SettingsHead title="Mon foyer">
        Tu vis avec quelqu&apos;un du club ? Ce que vous avez à la maison ne fait plus qu&apos;une bibliothèque, « Chez nous », et un seul exemplaire dans la Prêtothèque. Ce que chacun lit, veut lire, a fini, note et recommande reste à lui.
      </SettingsHead>

      {invites.received.map((inv) => (
        <Card key={inv.id} className="mt-6 flex flex-col gap-3 p-5">
          <p className="text-sm text-ink">
            <b>{inv.from.name}</b>{" "}te propose de vivre ensemble au CLHUB : vos bibliothèques ne feront plus qu&apos;une pour ce que vous avez à la maison.
          </p>
          {home ? <p className="text-sm text-muted">Tu vis déjà avec {others} : quitte d&apos;abord ce foyer pour dire oui.</p> : <AnswerButtons inviteId={inv.id} from={inv.from.name} />}
        </Card>
      ))}

      <Card className="mt-6 flex flex-col gap-3 p-5">
        {home ? (
          <>
            <p className="text-sm text-ink">
              Tu vis avec{" "}<b>{others}</b>. Votre bibliothèque est commune pour ce que vous avez à la maison.
            </p>
            <Link href="/bibliotheque" className="inline-flex min-h-11 items-center text-sm font-semibold text-cat-bricolage hover:underline">
              Ouvrir notre bibliothèque ›
            </Link>
            <div>
              <LeaveButton others={others ?? ""} />
            </div>
          </>
        ) : (
          <>
            <InviteForm members={members.filter((m) => m.id !== me && !taken.has(m.id))} />
            {invites.sent.map((inv) => (
              <p key={inv.id} className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                En attente de la réponse de {inv.to.name}.
                <CancelInviteButton inviteId={inv.id} to={inv.to.name} />
              </p>
            ))}
          </>
        )}
      </Card>
    </Container>
  );
}
