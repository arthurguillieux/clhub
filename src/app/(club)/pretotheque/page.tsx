import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { householdNames, homesByMember } from "@/modules/household/data";
import { listItems } from "@/modules/pretotheque/data/items";
import { CATEGORIES } from "@/modules/pretotheque/itemFormSchema";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { LinkButton } from "@/core/ui/components/Button";
import { Catalog } from "./Catalog";

export const metadata: Metadata = { title: "Prêtothèque" };

export default async function PretothequePage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; chez?: string }> }) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const sp = await searchParams;
  const category = CATEGORIES.find((c) => c === sp.category) ?? null;
  // Retired items stay out of the catalogue; their owner still finds them on their own page.
  const items = (await listItems()).filter((it) => it.status !== "retired" && !it.archivedAt);

  // One home, one garage: « chez Léa et Sam ».
  const homes = await homesByMember();
  const homeOf = (id: string, name: string) => homes.get(id) ?? [{ id, name }];
  const me = session.member.id;
  const chez = sp.chez && /^[0-9a-f-]{36}$/i.test(sp.chez) ? sp.chez : null;

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <PageTitle section="pretotheque">Prêtothèque</PageTitle>
          <p className="mt-1 text-sm text-muted">Le matériel, les livres, les films et les jeux que les copains se prêtent.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/pretotheque/new" variant="accent">
            + Ajouter un objet
          </LinkButton>
          <LinkButton href="/pretotheque/coup-de-main" variant="ghost">
            Besoin d&apos;un coup de main ?
          </LinkButton>
          <LinkButton href="/pretotheque/tour-du-garage" variant="ghost">
            Le tour du garage
          </LinkButton>
        </div>
      </div>
      <Catalog
        items={items.map((it) => {
          const home = homeOf(it.ownerId, it.ownerName);
          return {
            slug: it.slug,
            name: it.name,
            category: it.category,
            photoPath: it.photoPath,
            homeId: home[0]!.id,
            homeName: householdNames(home.map((m) => m.name)),
            ours: home.some((m) => m.id === me) ? (home.length > 1 ? "vous" : "toi") : null,
            status: it.status,
            words: [it.brand, it.model, it.description].filter(Boolean).join(" ").slice(0, 400),
          };
        })}
        categories={CATEGORIES}
        initial={{ category, q: (sp.q ?? "").slice(0, 100), home: chez && (homes.get(chez)?.[0]?.id ?? chez) }}
      />
    </Container>
  );
}
