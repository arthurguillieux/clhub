import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { listRecipes, type RecipeSort } from "@/modules/recipes/data/recipes";
import { DIETARY_TAGS, dietaryTagLabel, parseDietaryTags, type DietaryTag } from "@/core/dietaryTags";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { Badge } from "@/core/ui/components/Badge";
import { LinkButton } from "@/core/ui/components/Button";
import { StarRating } from "@/core/ui/components/StarRating";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Recettes" };

const SORTS: { value: RecipeSort; label: string }[] = [
  { value: "date", label: "Plus récentes" },
  { value: "rating", label: "Mieux notées" },
  { value: "reviews", label: "Plus commentées" },
];

function buildHref(sort: RecipeSort, diet?: DietaryTag, newYear = false): string {
  const params = new URLSearchParams();
  if (sort !== "date") params.set("sort", sort);
  if (diet) params.set("diet", diet);
  if (newYear) params.set("nouvel-an", "1");
  const qs = params.toString();
  return qs ? `/recettes?${qs}` : "/recettes";
}

export default async function RecettesPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; diet?: string; "nouvel-an"?: string }>;
}) {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const { sort: sortParam, diet: dietParam, "nouvel-an": newYearParam } = await searchParams;
  const sort: RecipeSort = sortParam === "rating" || sortParam === "reviews" ? sortParam : "date";
  const diet = DIETARY_TAGS.find((t) => t === dietParam);

  const newYear = newYearParam === "1";

  const recipes = await listRecipes(sort, diet, newYear);

  return (
    <Container size="lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle section="recettes">Nos recettes</PageTitle>
        <LinkButton href="/recettes/new" variant="accent">
          + Proposer une recette
        </LinkButton>
      </div>

      {/* Pills, scrolling sideways on a phone rather than wrapping onto several lines. */}
      <div className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 text-sm font-medium">
        {SORTS.map((s) => (
          <Link
            key={s.value}
            href={buildHref(s.value, diet, newYear)}
            className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 ${sort === s.value ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
          >
            {s.label}
          </Link>
        ))}
      </div>

      <div className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 text-xs">
        <Link href={buildHref(sort, undefined, newYear)} className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 ${!diet ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
          Tous régimes
        </Link>
        {DIETARY_TAGS.map((tag) => (
          <Link
            key={tag}
            href={buildHref(sort, tag, newYear)}
            className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 ${diet === tag ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
          >
            {dietaryTagLabel(tag)}
          </Link>
        ))}
        <Link href={buildHref(sort, diet, !newYear)} className={`flex min-h-10 shrink-0 items-center rounded-full px-3.5 ${newYear ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
          🥂 Nouvel an
        </Link>
      </div>

      {recipes.length === 0 ? (
        <p className="mt-5 text-sm text-muted">
          {newYear ? "Les plats d'un nouvel an arrivent ici après la fête, quand ses organisateurs les gardent." : diet ? `Rien en "${dietaryTagLabel(diet)}" pour l'instant.` : "Le carnet est encore vide."}
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((r) => {
            const tags = parseDietaryTags(r.dietaryTags);
            return (
              <Link key={r.id} href={`/recettes/${r.id}${diet === "sans-gluten" && r.gfIngredients ? "?version=sans-gluten" : ""}`}>
                <Card className="h-full p-5 transition-shadow hover:shadow-md">
                  <h3 className="font-display text-base font-extrabold text-ink">{r.title}</h3>
                  <p className="mt-1 text-xs text-muted">Par {r.authorName}</p>
                  {r.reviewCount > 0 ? (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                      <StarRating value={r.averageRating ?? 0} />
                      <span>({r.reviewCount})</span>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">Pas encore d&apos;avis</p>
                  )}
                  <p className="mt-3 line-clamp-3 text-sm text-muted">{r.ingredients}</p>
                  {(tags.length > 0 || r.gfIngredients || r.newYear) && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {r.newYear && <Badge>🥂 {r.newYear}</Badge>}
                      {tags.map((tag) => (
                        <Badge key={tag}>{dietaryTagLabel(tag)}</Badge>
                      ))}
                      {r.gfIngredients && !tags.includes("sans-gluten") && <Badge>Version sans gluten</Badge>}
                    </div>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </Container>
  );
}
