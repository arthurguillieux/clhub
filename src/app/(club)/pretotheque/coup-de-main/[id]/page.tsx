import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { today } from "@/core/date";
import { Container } from "@/core/ui/components/Container";
import { PageTitle, SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { Badge } from "@/core/ui/components/Badge";
import { getHelpRequest, type OfferView } from "@/modules/coup-de-main/data";
import { pickedLabel, whenLabel } from "@/modules/coup-de-main/domain/ask";
import { CloseButton, DeleteHelpButton, HandsForm, OfferThingForm, PickButton } from "./HelpControls";

export const metadata: Metadata = { title: "Un coup de main" };

function offerLine(o: OfferView): string {
  const base = o.how === "have" && o.itemId ? `${o.memberName} — son « ${o.itemName} » (Prêtothèque)` : o.how === "have" ? `${o.memberName} l'a` : `${o.memberName} peut le trouver (ami, parent)`;
  return o.note ? `${base} · « ${o.note} »` : base;
}

/** What I offered, in my own words. */
function myOfferLabel(o: OfferView): string {
  const base = o.how === "have" && o.itemId ? `mon « ${o.itemName} » (Prêtothèque)` : o.how === "have" ? "je l'ai" : "je peux le trouver (ami, parent)";
  return o.note ? `${base} · « ${o.note} »` : base;
}

export default async function HelpRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const view = await getHelpRequest(id, session.member.id);
  if (!view) notFound();
  const { request: r, things, hands } = view;
  const me = session.member.id;
  const mineAsker = r.requesterId === me;
  const open = r.status === "open";
  const admin = await isAdminModeActive();
  const myHands = hands.find((h) => h.memberId === me) ?? null;

  return (
    <Container size="md">
      <Link href="/pretotheque/coup-de-main" className="-my-2 inline-block py-2 text-sm text-muted hover:text-ink">
        ← Les coups de main
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <PageTitle section="pretotheque">{r.title}</PageTitle>
        {!open && <Badge>Terminé</Badge>}
      </div>
      <p className="mt-1 text-sm text-muted">
        {mineAsker ? "Ta demande" : `${view.requesterName} a besoin d'un coup de main`} · {whenLabel(r.startsOn, r.endsOn)}
        {r.place ? ` · ${r.place}` : ""}
      </p>
      {r.description && <p className="mt-3 text-sm text-ink [text-align:justify]">{r.description}</p>}

      {things.length > 0 && (
        <section className="mt-8" aria-label="Le matériel">
          <SectionTitle>
            Le matériel{" "}
            <span className="text-sm font-normal text-muted">
              {things.filter((t) => t.pickedOfferId).length} sur {things.length} trouvé{things.filter((t) => t.pickedOfferId).length > 1 ? "s" : ""}
            </span>
          </SectionTitle>
          <Card className="mt-3 divide-y divide-line-soft">
            {things.map((t) => {
              const picked = t.offers.find((o) => o.id === t.pickedOfferId) ?? null;
              const mine = t.offers.find((o) => o.memberId === me) ?? null;
              return (
                <div key={t.id} className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{t.name}</p>
                    {picked && (
                      <span className="rounded-full bg-green-600/15 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:text-green-400">
                        ✓ {pickedLabel(picked.memberName, picked.how, !!t.bookingId)}
                      </span>
                    )}
                  </div>
                  {mineAsker ? (
                    t.offers.length === 0 ? (
                      <p className="text-xs text-muted">Personne n&apos;a encore répondu.</p>
                    ) : (
                      <ul className="flex flex-col gap-2">
                        {t.offers.map((o) => (
                          <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink">
                            <span>{offerLine(o)}</span>
                            {open && !o.picked && <PickButton requestId={r.id} offerId={o.id} label={picked ? "Plutôt lui" : "Choisir"} />}
                          </li>
                        ))}
                      </ul>
                    )
                  ) : (
                    <>
                      {picked && picked.memberId === me && <p className="text-xs font-semibold text-ink">Il compte sur toi pour celui-ci.</p>}
                      {open && <OfferThingForm requestId={r.id} helpItemId={t.id} thingName={t.name} myObjects={t.myObjects.map((o) => ({ id: o.id, name: o.name }))} mine={mine ? { id: mine.id, label: myOfferLabel(mine) } : null} />}
                    </>
                  )}
                </div>
              );
            })}
          </Card>
        </section>
      )}

      {r.peopleNeeded ? (
        <section className="mt-8" aria-label="Des bras">
          <SectionTitle>
            Des bras{" "}
            <span className="text-sm font-normal text-muted">
              {hands.length} sur {r.peopleNeeded}
            </span>
          </SectionTitle>
          <Card className="mt-3 flex flex-col gap-3 p-4">
            <p className="text-sm text-ink">
              {r.peopleNeeded} personne{r.peopleNeeded > 1 ? "s" : ""}
              {r.peopleWhen ? ` · ${r.peopleWhen}` : ""}
              {r.peopleTasks ? ` · ${r.peopleTasks}` : ""}
            </p>
            {hands.length > 0 && (
              <ul className="flex flex-col gap-1 text-sm text-ink">
                {hands.map((h) => (
                  <li key={h.id}>
                    ✓ {h.memberName}
                    {h.note ? <span className="text-muted"> · « {h.note} »</span> : null}
                  </li>
                ))}
              </ul>
            )}
            {!mineAsker && open && <HandsForm requestId={r.id} mine={myHands ? { id: myHands.id } : null} />}
          </Card>
        </section>
      ) : null}

      {mineAsker && open && (
        <section className="mt-8">
          <CloseButton requestId={r.id} />
        </section>
      )}
      {(mineAsker || admin) && (
        <div className="mt-8 border-t border-line-soft pt-5">
          <DeleteHelpButton requestId={r.id} title={r.title} ahead={(r.endsOn ?? r.startsOn) >= today()} />
        </div>
      )}
    </Container>
  );
}
