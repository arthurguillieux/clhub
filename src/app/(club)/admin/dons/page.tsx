import { requireAdmin } from "@/core/auth/admin";
import { listDonCategories } from "@/modules/dons/data/categories";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { DeleteCategoryButton } from "./DeleteCategoryButton";
import { NewCategoryForm } from "./NewCategoryForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin · Dons" };

export default async function AdminDonsPage() {
  await requireAdmin();

  const categories = await listDonCategories();

  return (
    <Container size="sm">
      <PageTitle>Catégories des Cabanes à dons</PageTitle>
      <p className="mt-2 text-sm text-muted">
        Ajoute une catégorie ici si celles qui existent déjà ne suffisent pas — pas besoin de
        redéploiement.
      </p>

      <Card className="mt-6 p-5">
        <NewCategoryForm />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-sm font-extrabold tracking-wide text-ink uppercase">
          Catégories existantes
        </h2>
        <ul className="mt-3 divide-y divide-line-soft">
          {categories.map((c) => (
            <li
              key={c.id}
              className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 py-2 text-sm text-ink"
            >
              {c.name}
              <DeleteCategoryButton id={c.id} name={c.name} />
            </li>
          ))}
        </ul>
      </Card>
    </Container>
  );
}
