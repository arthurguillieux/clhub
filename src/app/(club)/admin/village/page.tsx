import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { villageMode } from "@/modules/village/data/access";
import { ModePicker } from "./ModePicker";

export const metadata: Metadata = { title: "Le village (admin)" };

export default async function VillageAdminPage() {
  await requireAdmin();
  return (
    <Container>
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Le village</PageTitle>
        <p className="mt-1 text-sm text-muted">Qui le voit. Tu peux changer d&apos;avis à tout moment.</p>
      </div>
      <ModePicker initial={await villageMode()} />
    </Container>
  );
}
