import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/core/auth/admin";
import { LinkButton } from "@/core/ui/components/Button";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { east } from "@/modules/village/data/east";
import { loadVillage } from "@/modules/village/data/village";
import { BecomeKeeper, Keeper } from "./Keeper";

export const metadata: Metadata = { title: "La forêt de l'est (admin)" };

/** No other page leads here. The first admin to come keeps the tower; for the others, this address doesn't exist. */
export default async function TowerAdminPage() {
  const session = await requireAdmin();
  const now = await east();
  if (now && now.keeper !== session.member.id) notFound();
  const people = now ? (await loadVillage(session.member.id)).people : [];
  return (
    <Container>
      <Link href="/admin/village" className="text-sm font-medium text-muted hover:text-ink">
        ← Le village
      </Link>
      <div className="mt-4">
        <PageTitle>La forêt de l&apos;est</PageTitle>
        <p className="mt-1 text-sm text-muted">Du village, tout le monde voit la tour au loin, et une aura violette barre la route. Les admins peuvent passer quand même, ainsi que les membres que tu coches ici. Cette page est à toi : les autres admins ne la voient pas.</p>
      </div>
      {now ? (
        <>
          <Keeper
            initial={{ guests: now.guests, open: now.open, plaque: now.plaque }}
            members={people
              .filter((p) => p.id !== now.keeper)
              .map((p) => ({ id: p.id, name: p.name }))
              .sort((a, b) => a.name.localeCompare(b.name, "fr"))}
          />
          <LinkButton href="/village" variant="ghost" className="mt-6">
            Aller au village
          </LinkButton>
        </>
      ) : (
        <BecomeKeeper />
      )}
    </Container>
  );
}
