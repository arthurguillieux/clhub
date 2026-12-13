import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { buildView, getEditionByCode, guestOfMember, isOrganizer } from "@/modules/nouvel-an/data";
import { GuestScreen } from "../_ui/GuestScreen";
import { Banner } from "../_ui/fete";
import { OrgPanel } from "../_ui/OrgPanel";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const e = await getEditionByCode((await params).code);
  return { title: e?.title ?? "Nouvel an" };
}

/** An edition: the organizers' panel for them, a member guest's own page for the others. */
export default async function EditionPage({ params }: { params: Promise<{ code: string }> }) {
  const me = (await getSession())!.member.id; // the (club) layout lets signed-in members only
  const e = await getEditionByCode((await params).code);
  if (!e) notFound();
  const organizer = await isOrganizer(e, me);
  const guest = await guestOfMember(e, me);
  if (!organizer && !guest) notFound();
  const view = await buildView(e, { organizer, memberId: me, guest });

  return (
    <Container size="md">
      <div className="-my-2 max-sm:-mt-9">
        <Link href="/celebrer/nouvel-an" className="inline-block py-2 text-sm text-muted hover:text-ink">
          ← Nouvel an
        </Link>
      </div>
      {organizer || !guest ? (
        <OrgPanel initialView={view} />
      ) : (
        <>
          <div className="mt-3">
            <Banner title={view.title} days={view.days} />
          </div>
          <GuestScreen token={guest.token} initialView={view} />
        </>
      )}
    </Container>
  );
}
