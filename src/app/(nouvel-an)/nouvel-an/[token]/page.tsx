import type { Metadata } from "next";
import { Container } from "@/core/ui/components/Container";
import { buildView, findByToken } from "@/modules/nouvel-an/data";
import { GuestScreen } from "../../../(club)/celebrer/nouvel-an/_ui/GuestScreen";
import { Banner } from "../../../(club)/celebrer/nouvel-an/_ui/fete";

// The link is the key to this page: keep it out of search engines and of the Referer sent to other sites.
export const metadata: Metadata = { title: "Nouvel an", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** A guest's personal page, reached through their mail: no account needed, members or not. */
export default async function GuestPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await findByToken(token);
  if (!found)
    return (
      <Container size="sm">
        <div className="mt-16 text-center">
          <h1 className="font-display text-2xl font-extrabold text-ink">Ce lien ne mène nulle part</h1>
          <p className="mt-2 text-sm text-muted">Ce nouvel an a peut-être été supprimé, ou ton invitation retirée. Demande à ceux qui l&apos;organisent.</p>
        </div>
      </Container>
    );
  const view = await buildView(found.edition, { organizer: false, memberId: found.guest.memberId, guest: found.guest });
  return (
    <Container size="md">
      {/* On a phone, « Tu viens quand ? » holds in one screen, down to the club's name (Arthur, 13/12/2026). */}
      <div className="-mt-8 sm:mt-0">
        <Banner title={view.title} days={view.days} />
      </div>
      <div className="-mb-9 sm:mb-0 sm:pb-20">
        <GuestScreen token={token} initialView={view} />
        <p className="mt-2 text-center font-display text-base leading-tight font-extrabold tracking-tight text-ink sm:mt-6 sm:text-lg">
          LE CL<span className="text-primary">HUB</span>
        </p>
      </div>
    </Container>
  );
}
