import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { today } from "@/core/date";
import { decorById, decorOn } from "@/core/decor/decors";
import { decorMode } from "@/core/decor/server";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { DecorPicker } from "./DecorPicker";

export const metadata: Metadata = { title: "Décor du club" };

export default async function DecorPage() {
  await requireAdmin();
  return (
    <Container>
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Décor du club</PageTitle>
        <p className="mt-1 text-sm text-muted">Pour tout le monde, tout de suite. Chacun peut le retirer sur son appareil, dans Paramètres › Apparence.</p>
      </div>
      <DecorPicker initial={await decorMode()} seasonal={decorById(decorOn("auto", today()))?.name ?? null} />
    </Container>
  );
}
