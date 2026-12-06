import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { LinkButton } from "@/core/ui/components/Button";
import { listHelpRequests, type HelpSummary } from "@/modules/coup-de-main/data";
import { whenLabel } from "@/modules/coup-de-main/domain/ask";

export const metadata: Metadata = { title: "Besoin d'un coup de main ?" };

function Row({ h, me }: { h: HelpSummary; me: string }) {
  const mine = h.requesterId === me;
  const bits = [
    h.things ? `${h.thingsFound} objet${h.thingsFound > 1 ? "s" : ""} sur ${h.things}` : null,
    h.peopleNeeded ? `${h.hands} personne${h.hands > 1 ? "s" : ""} sur ${h.peopleNeeded}` : null,
  ].filter(Boolean);
  return (
    <Link href={`/pretotheque/coup-de-main/${h.id}`} className="flex min-h-14 flex-wrap items-center justify-between gap-2 p-4 hover:bg-surface">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{h.title}</span>
        <span className="block text-xs text-muted">
          {mine ? "Ta demande" : h.requesterName} · {whenLabel(h.startsOn, h.endsOn)}
          {bits.length ? ` · ${bits.join(" · ")}` : ""}
        </span>
      </span>
      {!mine && h.status === "open" && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${h.answered ? "bg-green-600/15 text-green-700 dark:text-green-400" : "bg-accent text-accent-ink"}`}>{h.answered ? "Tu as répondu" : "À toi de répondre"}</span>}
    </Link>
  );
}

export default async function HelpListPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const me = session.member.id;
  const all = await listHelpRequests(me);
  const open = all.filter((h) => h.status === "open");
  const toAnswer = open.filter((h) => h.requesterId !== me);
  const mine = open.filter((h) => h.requesterId === me);
  const done = all.filter((h) => h.status !== "open").reverse();

  return (
    <Container size="md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageTitle section="pretotheque">Un coup de main ?</PageTitle>
          <p className="mt-1 text-sm text-muted">Du matériel à emprunter ou des bras pour un jour J : tout le club est prévenu, chacun répond d&apos;un geste.</p>
        </div>
        <LinkButton href="/pretotheque/coup-de-main/nouveau" variant="accent">
          Besoin d&apos;un coup de main ?
        </LinkButton>
      </div>

      <section className="mt-8">
        <SectionTitle>On a besoin de toi</SectionTitle>
        {toAnswer.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Personne n&apos;a besoin d&apos;un coup de main pour l&apos;instant.</p>
        ) : (
          <Card className="mt-3 divide-y divide-line-soft">
            {toAnswer.map((h) => (
              <Row key={h.id} h={h} me={me} />
            ))}
          </Card>
        )}
      </section>

      {mine.length > 0 && (
        <section className="mt-8">
          <SectionTitle>Tes demandes</SectionTitle>
          <Card className="mt-3 divide-y divide-line-soft">
            {mine.map((h) => (
              <Row key={h.id} h={h} me={me} />
            ))}
          </Card>
        </section>
      )}

      {done.length > 0 && (
        <section className="mt-8">
          <SectionTitle>Terminées</SectionTitle>
          <Card className="mt-3 divide-y divide-line-soft">
            {done.map((h) => (
              <Row key={h.id} h={h} me={me} />
            ))}
          </Card>
        </section>
      )}

      <p className="mt-10 text-xs text-muted">
        Les anciennes demandes d&apos;objets : <Link href="/pretotheque/recherches" className="underline underline-offset-2 hover:text-ink">les Recherches</Link>.
      </p>
    </Container>
  );
}
