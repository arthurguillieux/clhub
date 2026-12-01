import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { announcementRecipients } from "@/modules/announcements/send";
import { AnnounceForm } from "./AnnounceForm";

export const metadata: Metadata = { title: "Envoyer une annonce" };

export default async function AnnouncePage() {
  await requireAdmin();
  const recipients = (await announcementRecipients()).length;
  return (
    <Container size="lg">
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Envoyer une annonce</PageTitle>
        <p className="mt-1 text-sm text-muted">
          Un mail à tous les membres, sauf ceux qui ont coupé « Les annonces du club » dans leurs préférences. Envoie-toi d&apos;abord un essai.
        </p>
      </div>
      <AnnounceForm recipients={recipients} />
    </Container>
  );
}
