import { addDays, today, type CalendarDate } from "@/core/date";
import { listClubEventsInRange } from "@/modules/agenda/data/clubEvents";
import { recordsOf } from "@/modules/arcade/data";
import { gameById } from "@/modules/arcade/domain/games";
import { listChangelogDays } from "@/modules/changelog/data/entries";
import { listListings } from "@/modules/dons/data/listings";
import { listMyDuels } from "@/modules/duel/data/duels";
import { listItems } from "@/modules/pretotheque/data/items";
import { listQuizzes } from "@/modules/quiz/data";
import { listRecipes, type RecipeSummary } from "@/modules/recipes/data/recipes";
import { listShelves } from "@/modules/recos/data/library";
import { listLibrary } from "@/modules/recos/data/recos";
import { listMealsFor } from "@/modules/repas/data/meals";
import { gameIcon } from "../engine/icons";
import type { BookRecipe, Preview, PreviewGroup } from "../types";
import { membersOf } from "./prizes";

/** What a piece of furniture or a corner of the Agora shows of its section, without leaving the village. */
export const PREVIEWS = ["biblio", "recettes", "ardoise", "borne", "media", "pret", "dons", "arene", "affiche", "nouvelles"] as const;
export type PreviewOf = (typeof PREVIEWS)[number];

const DAY = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const dayOf = (d: string) => DAY.format(new Date(`${d}T12:00:00Z`));
const LONG_DAY = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const longDay = (d: string) => LONG_DAY.format(new Date(`${d}T12:00:00Z`));
/** The board of the square only keeps the last news; the page has them all. */
const NEWS = 8;
const said = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(" · ") || null;
const people = (n: number) => `${n} personne${n > 1 ? "s" : ""}`;

const recipeLine = (r: RecipeSummary) => ({ title: r.title, sub: said(`par ${r.authorName}`, stars(r) && `★ ${stars(r)}`), icon: "🍲", href: `/recettes/${r.id}` });

const PAGE = 700;
const page = (text: string) => (text.length > PAGE ? text.slice(0, PAGE).trimEnd() + "…" : text);
const stars = (r: RecipeSummary) => (r.averageRating === null ? null : r.averageRating.toFixed(1).replace(".", ","));
const inBook = (r: RecipeSummary): BookRecipe => ({
  id: r.id,
  title: r.title,
  author: r.authorName,
  rating: stars(r),
  servings: r.servings,
  minutes: (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0) || null,
  ingredients: page(r.ingredients),
  instructions: page(r.instructions),
  cut: r.ingredients.length > PAGE || r.instructions.length > PAGE,
});

async function potlucks(me: string, admin: boolean): Promise<PreviewGroup> {
  const meals = (await listMealsFor(me, admin)).filter((m) => m.upcoming).slice(0, 5);
  return { title: "Les prochains potlucks", look: "lines", empty: "Aucun potluck prévu pour l'instant.", items: meals.map((m) => ({ title: m.title, sub: said(dayOf(m.date), m.place, people(m.coming)), icon: "🍽️", href: `/repas/${m.id}` })) };
}

/** `home`: whose furniture was touched; `who`: the one of them asked for. */
export async function preview(what: PreviewOf, me: { id: string; admin: boolean }, home: string | null, who: string | null): Promise<Preview> {
  const living = home ? await membersOf(home) : [];
  if (what === "biblio") {
    const owner = who && living.includes(who) ? who : living.includes(me.id) ? me.id : (living[0] ?? me.id);
    const all = await listShelves(owner, me.id);
    const mine = owner === me.id;
    const shelf = (id: string, name: string, keep: (e: (typeof all)[number]) => boolean, most: number, faceOut = false) => ({ id, name, faceOut, items: all.filter(keep).slice(0, most) });
    return {
      groups: [],
      library: {
        owner,
        total: all.length,
        shelves: [
          shelf("en-cours", "En cours", (e) => e.status === "en-cours", 6, true),
          shelf("lu", "Derniers finis", (e) => e.status === "lu", 36),
          shelf("a-lire", mine ? "Ma liste" : "Sa liste", (e) => e.status === "a-lire", 24),
          shelf("chez-moi", "À la maison", (e) => e.owned && !e.status, 36),
        ].filter((s) => s.items.length),
      },
    };
  }
  if (what === "borne") {
    const records = (await recordsOf(me.id)).flatMap((r) => {
      const g = gameById(r.gameId);
      return g ? [{ title: g.name, sub: `Ton record : ${r.best.toLocaleString("fr-FR")} ${g.unit}`, icon: gameIcon(g.id), href: `/jeux/arcade/${g.id}` }] : [];
    });
    return { groups: [{ title: "Tes jeux", look: "lines", empty: "Tu n'as pas encore joué sur la borne. Ton premier record s'affichera ici.", items: records }] };
  }
  if (what === "recettes") {
    const all = await listRecipes("date");
    // Those of the house first.
    const here = (r: RecipeSummary) => living.includes(r.createdById);
    return { groups: [], recipes: [...all.filter(here), ...all.filter((r) => !here(r))].slice(0, 30).map(inBook) };
  }
  if (what === "ardoise") return { groups: [await potlucks(me.id, me.admin)] };
  if (what === "media") {
    const [recos, recipes] = await Promise.all([listLibrary(), listRecipes("date")]);
    return {
      groups: [
        { title: "Les dernières recos", look: "covers", empty: "Aucune reco pour l'instant.", items: recos.slice(0, 6).map((r) => ({ title: r.title, sub: r.voices.length ? `par ${r.voices[0]!.name}` : r.creator, image: r.imagePath, href: `/recos/${r.id}` })) },
        ...(recipes.length ? [{ title: "Les dernières recettes", look: "lines" as const, items: recipes.slice(0, 3).map(recipeLine) }] : []),
      ],
    };
  }
  if (what === "pret") {
    const items = await listItems({ status: "available" });
    return {
      groups: [{ title: "Les derniers arrivés", look: "covers", empty: "Rien à emprunter pour l'instant.", items: items.filter((i) => !i.archivedAt).slice(0, 6).map((i) => ({ title: i.name, sub: `chez ${i.ownerName}`, image: i.photoPath, icon: "📦", href: `/pretotheque/${i.slug}` })) }],
    };
  }
  if (what === "dons") {
    const gifts = await listListings();
    return {
      groups: [{ title: "Dans la cabane", look: "covers", empty: "La cabane est vide pour l'instant.", items: gifts.slice(0, 6).map((g) => ({ title: g.title, sub: `par ${g.authorName}`, image: g.photoPath, icon: "🎁", href: `/dons/${g.id}` })) }],
    };
  }
  if (what === "arene") {
    const [duels, quizzes] = await Promise.all([listMyDuels(me.id), listQuizzes(me.id)]);
    const turn = duels.filter((d) => d.myTurn).slice(0, 4);
    return {
      groups: [
        { title: "À toi de jouer", look: "lines", empty: "Aucun duel ne t'attend.", items: turn.map((d) => ({ title: `${d.gameName} contre ${d.opponent.name}`, sub: d.status === "invited" ? "Un défi à accepter" : "C'est ton tour", icon: "⚔️", href: `/jeux/duel/${d.id}` })) },
        ...(quizzes.length ? [{ title: "Les derniers quiz", look: "lines" as const, items: quizzes.slice(0, 4).map((q) => ({ title: q.title, sub: said(`par ${q.authorName}`, `${q.questions} question${q.questions > 1 ? "s" : ""}`), icon: "🎤", href: `/jeux/quiz/${q.id}` })) }] : []),
      ],
    };
  }
  if (what === "nouvelles") return { groups: [], news: (await listChangelogDays(NEWS)).map((d) => ({ day: longDay(d.date), entries: d.entries })) };
  const now: CalendarDate = today();
  const [events, meals] = await Promise.all([listClubEventsInRange(now, addDays(now, 60)), potlucks(me.id, me.admin)]);
  return {
    groups: [
      { title: "Bientôt à l'agenda", look: "lines", empty: "Rien de prévu dans les deux mois.", items: events.slice(0, 5).map((e) => ({ title: e.title, sub: said(dayOf(e.eventDate), e.startTime?.slice(0, 5).replace(":", " h ")), icon: "📅", href: `/agenda?month=${e.eventDate.slice(0, 7)}` })) },
      meals,
    ],
  };
}
