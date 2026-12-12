import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { listMembersForAnnouncement } from "@/modules/announcements/send";
import { NotifForm } from "./NotifForm";

export const metadata: Metadata = { title: "Envoyer une notification" };

export default async function NotifPage() {
  await requireAdmin();
  const members = await listMembersForAnnouncement();
  return (
    <Container size="lg">
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Envoyer une notification</PageTitle>
        <p className="mt-1 text-sm text-muted">
          Quelques mots sur l&apos;accueil et le téléphone, à un membre, à quelques-uns ou à tout le club. Sans toucher au texte de l&apos;annonce.
        </p>
      </div>
      <NotifForm members={members} />
    </Container>
  );
}
