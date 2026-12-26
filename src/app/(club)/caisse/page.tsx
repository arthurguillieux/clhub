import { Intro } from "@/core/ui/components/Intro";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { listExpenseEvents } from "@/modules/caisse/data/events";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { LinkButton } from "@/core/ui/components/Button";
import { euros } from "@/core/money";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Caisse" };

export default async function CaissePage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const events = await listExpenseEvents();

  return (
    <Container>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle section="caisse">Caisse commune</PageTitle>
        <LinkButton href="/caisse/new">
          + Nouvel évènement
        </LinkButton>
      </div>
      <Intro className="mt-2" more={<>Chaque évènement (un weekend, un camping...) a ses propres dépenses — personne n&apos;avance
        dans un pot commun, on calcule qui doit quoi à qui à la fin.</>}>
Qui doit quoi à qui, évènement par évènement.
</Intro>

      <div className="mt-8">
        {events.length === 0 ? (
          <p className="text-sm text-muted">Aucun évènement pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {events.map((ev) => (
              <li key={ev.id}>
                <Link href={`/caisse/${ev.id}`}>
                  <Card className="flex items-center justify-between gap-3 p-4 transition-colors hover:border-primary">
                    <div>
                      <p className="font-display text-base font-extrabold text-ink">{ev.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {ev.participantCount} participant{ev.participantCount > 1 ? "s" : ""} ·{" "}
                        {ev.createdAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                      </p>
                    </div>
                    <p className="font-mono text-sm font-semibold tabular-nums text-ink">
                      {euros(ev.totalCents)}
                    </p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Container>
  );
}
