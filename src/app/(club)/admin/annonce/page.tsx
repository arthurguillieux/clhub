import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { announcementRecipients, listMembersForAnnouncement } from "@/modules/announcements/send";
import { villageMode } from "@/modules/village/data/access";
import { AnnounceForm } from "./AnnounceForm";

export const metadata: Metadata = { title: "Envoyer une annonce" };

export default async function AnnouncePage() {
  await requireAdmin();
  const [mailable, members, mode] = await Promise.all([announcementRecipients("mail").then((r) => r.length), listMembersForAnnouncement(), villageMode()]);
  return (
    <Container size="lg">
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Envoyer une annonce</PageTitle>
        <p className="mt-1 text-sm text-muted">
          Un mail à tout le club ou à quelques-uns, avec une notification si tu veux. Pour une notification seule, c&apos;est la page « Envoyer une notification ». Envoie-toi d&apos;abord un essai.
        </p>
      </div>
      <AnnounceForm members={members} mailable={mailable} villageOpen={mode === "open"} />
    </Container>
  );
}
