import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { buildView, findByToken } from "@/modules/nouvel-an/data";
import { GuestMenus } from "../../../../(club)/celebrer/nouvel-an/_ui/Menus";

export const metadata: Metadata = { title: "Les menus du nouvel an", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** The menus, for the guest who took on that mission (through their personal link). */
export default async function GuestMenusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await findByToken(token);
  if (!found) notFound();
  const view = await buildView(found.edition, { organizer: false, memberId: found.guest.memberId, guest: found.guest });
  if (!view.canMenus) redirect(`/nouvel-an/${token}`);
  return (
    <Container size="md">
      <Link href={`/nouvel-an/${token}`} className="-my-2 inline-block py-2 text-sm text-muted hover:text-ink">
        ← Ma page
      </Link>
      <div className="mt-2">
        <PageTitle section="nouvelan">{view.title}</PageTitle>
      </div>
      <div className="pb-20">
        <GuestMenus token={token} initialView={view} />
      </div>
    </Container>
  );
}
