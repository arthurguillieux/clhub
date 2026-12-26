import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { LinkButton } from "@/core/ui/components/Button";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { villageMode } from "@/modules/village/data/access";
import { chestsForAdmin, giftsLeft } from "@/modules/village/data/chests";
import { HomeVillage } from "@/modules/village/ui/HomeVillage";
import { Chests } from "./Chests";
import { ModePicker } from "./ModePicker";
import { PlanPicker } from "./PlanPicker";

export const metadata: Metadata = { title: "Le village (admin)" };

export default async function VillageAdminPage() {
  await requireAdmin();
  const [mode, chests] = await Promise.all([villageMode(), chestsForAdmin()]);
  return (
    <Container>
      <Link href="/admin" className="text-sm font-medium text-muted hover:text-ink">
        ← Admin
      </Link>
      <div className="mt-4">
        <PageTitle>Le village</PageTitle>
        <p className="mt-1 text-sm text-muted">Qui le voit. Tu peux changer d&apos;avis à tout moment.</p>
      </div>
      <ModePicker initial={mode} />
      {mode !== "closed" && (
        <Chests
          open={mode === "open"}
          left={giftsLeft(chests)}
          sent={chests.map((c) => ({ ...c, day: c.sentAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }) }))}
        />
      )}
      {mode !== "closed" && (
        <section aria-label="L'essayer" className="mt-8">
          <h2 className="font-display text-lg font-extrabold">L&apos;essayer</h2>
          <LinkButton href="/village" className="mt-3">
            Entrer au village
          </LinkButton>
          <p className="mt-6 text-sm text-muted">Ce que chacun trouvera en haut de son accueil le jour de l&apos;ouverture, toi compris. Touche-le pour voir la surprise, autant de fois que tu veux :</p>
          <HomeVillage state="new" trying />
          <h2 className="mt-8 font-display text-lg font-extrabold">Charger un plan</h2>
          <p className="mt-1 text-sm text-muted">Une maison préparée dans un fichier prend la place de la tienne, jardin et meubles compris. Tu peux ensuite la décorer comme d&apos;habitude.</p>
          <PlanPicker />
        </section>
      )}
    </Container>
  );
}
