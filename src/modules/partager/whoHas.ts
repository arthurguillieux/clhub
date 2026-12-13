import { and, eq, isNull, ne, or } from "drizzle-orm";
import { db } from "@/core/db/client";
import { donListing, item, member, recipe, reco, recoVoice, shelfEntry, user } from "@/core/db/schema";
import { fold, matches } from "@/modules/search/search";
import { shelfOf, type ShelfId } from "@/modules/recos/domain/shelves";
import { homesByMember } from "@/modules/household/data";
import { categoryLabel } from "@/core/ui/categories";
import { genreName } from "@/modules/recos/domain/genres";

/** One way to get hold of a thing: borrow it, take it, ask the one who has it, or hear who loved it. */
export interface WhoLine {
  kind: "emprunter" | "don" | "chez" | "reco" | "recette";
  /** « Léa », « toi », « Léa et Sam »… */
  who: string;
  href: string | null;
  /** A word more: « gratuit », « 10 € », « réservé », « indisponible pour l'instant ». */
  note?: string;
}

/** A thing of the club (a book, a drill, a jacket…), and everyone through whom one can have it. */
export interface WhoThing {
  key: string;
  title: string;
  /** « Roman · Albert Camus », « Bricolage · Bosch », « Cabane à dons ». */
  detail: string | null;
  image: string | null;
  href: string;
  lines: WhoLine[];
}

const LIMIT = 20;

/** « Léa », « Léa et toi », « Léa, Sam et Vak », « Léa, Sam et 4 autres » — oneself last. */
const names = (all: string[]) => {
  const list = [...all.filter((n) => n !== "toi"), ...all.filter((n) => n === "toi")];
  if (list.length > 3) return `${list.slice(0, 2).join(", ")} et ${list.length - 2} autres`;
  return list.length <= 2 ? list.join(" et ") : `${list.slice(0, -1).join(", ")} et ${list.at(-1)}`;
};

/**
 * « Que cherchez-vous ? » — across Partager: the Prêtothèque (who lends it), the Cabanes à dons (who
 * gives it), the Bibliothèques (who has the book at home, lent or not), the Recos (who recommends it)
 * and the Recettes (whose it is).
 * One card per thing: a lent book shows once, with everyone who has it. Discreet entries stay
 * hidden from others, like on their shelves.
 */
export async function whoHas(query: string, viewerId: string): Promise<WhoThing[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const whoIs = (id: string | null, name: string | null) => (id === viewerId ? "toi" : name || "un membre");

  const [homes, items, dons, works, owners, voices, recipes] = await Promise.all([
    homesByMember(),
    db
      .select({ id: item.id, slug: item.slug, name: item.name, description: item.description, brand: item.brand, model: item.model, category: item.category, photo: item.photoPath, status: item.status, ownerId: item.ownerId, owner: user.name })
      .from(item)
      .innerJoin(member, eq(member.id, item.ownerId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(and(ne(item.status, "retired"), isNull(item.archivedAt))),
    db
      .select({ id: donListing.id, title: donListing.title, description: donListing.description, photo: donListing.photoPath, status: donListing.status, free: donListing.isFree, price: donListing.priceText, giverId: donListing.createdById, giver: user.name })
      .from(donListing)
      .innerJoin(member, eq(member.id, donListing.createdById))
      .innerJoin(user, eq(user.id, member.userId))
      .where(ne(donListing.status, "completed")),
    db.select({ id: reco.id, title: reco.title, creator: reco.creator, shelf: reco.shelf, image: reco.imagePath, genres: reco.genres }).from(reco),
    db
      .select({ recoId: shelfEntry.recoId, memberId: shelfEntry.memberId, itemId: shelfEntry.itemId, name: user.name })
      .from(shelfEntry)
      .innerJoin(member, eq(member.id, shelfEntry.memberId))
      .innerJoin(user, eq(user.id, member.userId))
      .where(and(eq(shelfEntry.owned, true), or(eq(shelfEntry.discreet, false), eq(shelfEntry.memberId, viewerId)))),
    db.select({ recoId: recoVoice.recoId, memberId: recoVoice.memberId, name: user.name }).from(recoVoice).innerJoin(member, eq(member.id, recoVoice.memberId)).innerJoin(user, eq(user.id, member.userId)),
    db
      .select({ id: recipe.id, title: recipe.title, ingredients: recipe.ingredients, authorId: recipe.createdById, author: user.name })
      .from(recipe)
      .innerJoin(member, eq(member.id, recipe.createdById))
      .innerJoin(user, eq(user.id, member.userId)),
  ]);

  // A thing of the Prêtothèque is lent by the whole home.
  const lender = (id: string, name: string) => names((homes.get(id) ?? [{ id, name }]).map((m) => whoIs(m.id, m.name)));
  const things: (WhoThing & { score: number })[] = [];
  const itemById = new Map(items.map((i) => [i.id, i]));
  // Prêtothèque objects that are a book of someone's shelves: shown with the book, not twice.
  const shownWithAWork = new Set(owners.map((o) => o.itemId).filter(Boolean));
  const exact = (title: string) => (fold(title).trim() === fold(q) ? 2 : 0);

  // The works: a book, a film, a game… with who has it and who recommends it.
  for (const w of works) {
    if (!matches(q, w.title, w.creator, ...w.genres.map(genreName))) continue;
    const has = owners.filter((o) => o.recoId === w.id);
    const fans = voices.filter((v) => v.recoId === w.id);
    if (!has.length && !fans.length) continue;
    const lines: WhoLine[] = [];
    const lending = has.filter((o) => o.itemId && itemById.get(o.itemId));
    // One copy for a whole home: one line, with their names.
    for (const id of new Set(lending.map((o) => o.itemId!))) {
      const it = itemById.get(id)!;
      lines.push({ kind: "emprunter", who: lender(it.ownerId, it.owner), href: `/pretotheque/${it.slug}`, note: it.status === "available" ? undefined : "indisponible pour l'instant" });
    }
    const home = has.filter((o) => !lending.includes(o));
    if (home.length) lines.push({ kind: "chez", who: names(home.map((o) => whoIs(o.memberId, o.name))), href: null });
    if (fans.length) lines.push({ kind: "reco", who: names(fans.map((v) => whoIs(v.memberId, v.name))), href: null });
    const shelf = shelfOf(w.shelf as ShelfId);
    things.push({
      key: `reco:${w.id}`,
      title: w.title,
      detail: [shelf.name, w.creator].filter(Boolean).join(" · "),
      image: w.image,
      href: `/recos/${w.id}`,
      lines,
      score: exact(w.title) + (lending.length ? 1.5 : home.length ? 1 : 0),
    });
  }

  // The Prêtothèque's own objects (a drill, a tent…).
  for (const it of items) {
    if (shownWithAWork.has(it.id) || !matches(q, it.name, it.description, it.brand, it.model)) continue;
    things.push({
      key: `item:${it.id}`,
      title: it.name,
      detail: [categoryLabel(it.category), it.brand].filter(Boolean).join(" · "),
      image: it.photo,
      href: `/pretotheque/${it.slug}`,
      lines: [{ kind: "emprunter", who: lender(it.ownerId, it.owner), href: `/pretotheque/${it.slug}`, note: it.status === "available" ? undefined : "indisponible pour l'instant" }],
      score: exact(it.name) + 1.5,
    });
  }

  // The Cabanes à dons.
  for (const d of dons) {
    if (!matches(q, d.title, d.description)) continue;
    things.push({
      key: `don:${d.id}`,
      title: d.title,
      detail: "Cabane à dons",
      image: d.photo,
      href: `/dons/${d.id}`,
      lines: [{ kind: "don", who: whoIs(d.giverId, d.giver), href: `/dons/${d.id}`, note: d.status === "reserved" ? "réservé" : d.free ? "gratuit" : d.price || "prix à discuter" }],
      score: exact(d.title) + (d.status === "reserved" ? 1 : 1.8),
    });
  }

  // The club's recipes, by their name or an ingredient (after what carries the word in its name).
  for (const r of recipes) {
    if (!matches(q, r.title, r.ingredients)) continue;
    const named = matches(q, r.title);
    things.push({
      key: `recipe:${r.id}`,
      title: r.title,
      detail: named ? "Recette" : "Recette · dans les ingrédients",
      image: null,
      href: `/recettes/${r.id}`,
      lines: [{ kind: "recette", who: whoIs(r.authorId, r.author), href: `/recettes/${r.id}` }],
      score: exact(r.title) + (named ? 1.6 : 0.5),
    });
  }

  return things
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "fr"))
    .slice(0, LIMIT)
    .map((t): WhoThing => ({ key: t.key, title: t.title, detail: t.detail, image: t.image, href: t.href, lines: t.lines }));
}
