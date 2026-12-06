"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SHELVES, fold, isShelfId, matchesQuery, keepSeriesTogether, seriesOf, shelfOf, type ShelfId } from "@/modules/recos/domain/shelves";
import { GENRES, genreName, isGenreId, type GenreId } from "@/modules/recos/domain/genres";
import { statusLabel, type ReadingStatus } from "@/modules/recos/domain/library";
import type { ShelfItem } from "@/modules/recos/data/library";
import { Cover } from "../recos/Cover";
import { ShelfIcon } from "../recos/ShelfIcon";
import { StarsView } from "./Stars";
import { Bookcase, WOODS, type BookcaseShelf, type Wood } from "./Bookcase";
import { LongPressLink } from "./LongPressLink";
import { Overview } from "./Overview";
import { quickOwnAction, undoQuickOwnAction } from "./actions";

export type ShelfView = "en-cours" | "a-lire" | "lu" | "chez-moi" | "tout";

const VIEWS: { id: ShelfView; label: string; owner: string }[] = [
  { id: "en-cours", label: "En cours", owner: "En cours" },
  { id: "a-lire", label: "Ma liste", owner: "Sa liste" },
  { id: "lu", label: "Finis", owner: "Finis" },
  { id: "chez-moi", label: "Chez moi", owner: "Chez " },
  { id: "tout", label: "Tout", owner: "Tout" },
];

const PAGE = 60;

export type Display = "etageres" | "couvertures";

// A long press on a cover says « Je l'ai »; lending with it or not is kept on this device.
const PRESS_LEND_KEY = "clhub_appui_preter";
const pressListeners = new Set<() => void>();
function subscribePress(cb: () => void) {
  pressListeners.add(cb);
  return () => void pressListeners.delete(cb);
}
const readPressLend = () => window.localStorage.getItem(PRESS_LEND_KEY) !== "non";
function savePressLend(on: boolean) {
  window.localStorage.setItem(PRESS_LEND_KEY, on ? "oui" : "non");
  pressListeners.forEach((cb) => cb());
}

type Toast = { recoId: string; title: string; lent: boolean; already: boolean };

// Back from a fiche, the shelves where one left them: the scroll and how many covers were shown.
// The fiche reads it too, for its « ← Ma bibliothèque » (recos/[id]/BackToLibrary.tsx).
export const BACK_KEY = "clhub_biblio_retour";
export type Back = { at: number; where: string; y: number; n: number; to: string; label: string };

// How the bookcase is arranged — where one stands with each work, or by rayon like a bookshop — kept on this device.
type Arrange = "statut" | "rayon";
const ARRANGE_KEY = "clhub_rangement";
const arrangeListeners = new Set<() => void>();
function subscribeArrange(cb: () => void) {
  arrangeListeners.add(cb);
  return () => void arrangeListeners.delete(cb);
}
const readArrange = (): Arrange => (window.localStorage.getItem(ARRANGE_KEY) === "rayon" ? "rayon" : "statut");
function saveArrange(a: Arrange) {
  window.localStorage.setItem(ARRANGE_KEY, a);
  arrangeListeners.forEach((cb) => cb());
}

// How the covers are sorted, kept on this device: the latest added first, A → Z, or by author.
type CoverSort = "ajout" | "alpha" | "auteur";
const SORT_KEY = "clhub_tri";
const sortListeners = new Set<() => void>();
function subscribeSort(cb: () => void) {
  sortListeners.add(cb);
  return () => void sortListeners.delete(cb);
}
const readSort = (): CoverSort => {
  const v = window.localStorage.getItem(SORT_KEY);
  return v === "alpha" || v === "auteur" ? v : "ajout";
};
function saveSort(s: CoverSort) {
  window.localStorage.setItem(SORT_KEY, s);
  sortListeners.forEach((cb) => cb());
}
const byAuthor = (a: ShelfItem, b: ShelfItem) => (a.creator ? fold(a.creator) : "~").localeCompare(b.creator ? fold(b.creator) : "~", "fr") || bookshopOrder(a, b);

/** A bookshop's order: a series' tomes together and in their order, then by title. */
function bookshopOrder(a: ShelfItem, b: ShelfItem) {
  const sa = seriesOf(a.title);
  const sb = seriesOf(b.title);
  const ka = sa?.key ?? fold(a.title);
  const kb = sb?.key ?? fold(b.title);
  return ka.localeCompare(kb, "fr") || (sa?.number ?? 0) - (sb?.number ?? 0) || fold(a.title).localeCompare(fold(b.title), "fr");
}

// The wood is a matter of taste, kept on this device.
const WOOD_KEY = "clhub_bois";
const woodListeners = new Set<() => void>();
function subscribeWood(cb: () => void) {
  woodListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    woodListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function readWood(): Wood {
  const v = window.localStorage.getItem(WOOD_KEY);
  return WOODS.some((w) => w.id === v) ? (v as Wood) : "noyer";
}
function saveWood(w: Wood) {
  window.localStorage.setItem(WOOD_KEY, w);
  woodListeners.forEach((cb) => cb());
}

const inView = (e: ShelfItem, view: ShelfView) => (view === "tout" ? true : view === "chez-moi" ? e.owned : e.status === view);

/** « Finis » : the newest finish first (a day, else when it was marked). Others: the latest change first. */
function sortFor(view: ShelfView) {
  return (a: ShelfItem, b: ShelfItem) => (view === "lu" ? (b.finishedOn ?? b.updatedAt).localeCompare(a.finishedOn ?? a.updatedAt) : b.updatedAt.localeCompare(a.updatedAt));
}

const dayLabel = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${iso}T12:00:00Z`));

/**
 * One member's Bibliothèque: what they're on, their list, what they finished, what they have at
 * home. Filtered here as one types; the address follows.
 */
export function Shelves({ items, tops = [], mine, ownerId, ownerName, home = null, initial }: { items: ShelfItem[]; tops?: ShelfItem[]; mine: boolean; ownerId: string; ownerName: string; home?: string | null; initial: { view: ShelfView | null; shelf: ShelfId | null; q: string; display: Display } }) {
  // With nothing on, open on what's being read; else on the list; else everything.
  const fallback: ShelfView = items.some((e) => e.status === "en-cours") ? "en-cours" : items.some((e) => e.status === "lu") ? "lu" : "tout";
  const [view, setView] = useState<ShelfView>(initial.view ?? fallback);
  const [shelf, setShelf] = useState<ShelfId | null>(initial.shelf);
  const [genre, setGenre] = useState<GenreId | null>(null);
  // The toolbar's folded parts: one open at a time.
  const [panel, setPanel] = useState<"filtres" | "affichage" | null>(null);
  const filters = (shelf ? 1 : 0) + (genre ? 1 : 0);
  const [q, setQ] = useState(initial.q);
  const [display, setDisplay] = useState<Display>(initial.display);
  const [topRayon, setTopRayon] = useState<ShelfId | null>(null);
  // What's at home: one's own, or — living with someone in the club — the household's (« Chez nous »).
  const atHome = mine ? (home ? "Chez nous" : "Chez moi") : `Chez ${home ?? ownerName}`;
  const wood = useSyncExternalStore(subscribeWood, readWood, () => "noyer" as Wood);
  const arrange = useSyncExternalStore(subscribeArrange, readArrange, () => "statut" as Arrange);
  const coverSort = useSyncExternalStore(subscribeSort, readSort, () => "ajout" as CoverSort);
  const pressLend = useSyncExternalStore(subscribePress, readPressLend, () => true);
  // What a long press changed, shown at once (the server's answer follows).
  const [pressed, setPressed] = useState<Record<string, { owned: boolean; lent: boolean }>>({});
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(id);
  }, [toast]);
  const ownedOf = (e: ShelfItem) => pressed[e.recoId]?.owned ?? e.owned;
  const lentOf = (e: ShelfItem) => pressed[e.recoId]?.lent ?? !!e.itemSlug;
  async function quickOwn(e: ShelfItem) {
    if (ownedOf(e)) {
      setToast({ recoId: e.recoId, title: e.title, lent: lentOf(e), already: true });
      return;
    }
    setPressed((p) => ({ ...p, [e.recoId]: { owned: true, lent: pressLend } }));
    const r = await quickOwnAction(e.recoId, pressLend);
    setPressed((p) => ({ ...p, [e.recoId]: { owned: r.owned, lent: r.lent } }));
    setToast({ recoId: e.recoId, title: e.title, lent: r.lent, already: r.already });
  }
  async function undo(t: Toast) {
    setToast(null);
    setPressed((p) => ({ ...p, [t.recoId]: { owned: false, lent: false } }));
    await undoQuickOwnAction(t.recoId);
  }
  // « Voir les suivants » counts for one shelf and one search: changing them starts over.
  const pageKey = `${view}|${shelf ?? ""}|${q}|${genre ?? ""}`;
  const [paging, setPaging] = useState({ key: pageKey, n: PAGE });
  const shown = paging.key === pageKey ? paging.n : PAGE;

  // The address follows what's shown (to come back to it, to share it) — after a « # », not in a
  // query: a fiche comes up in a sheet over the shelves (@fiche intercepts /recos/[id]), and
  // Next.js drops that sheet for the full page as soon as an action inside it refreshes, if the
  // shelves were loaded with a query. The server never sees what follows the « # ».
  const path = mine ? "/bibliotheque" : `/bibliotheque/de/${ownerId}`;
  const params = new URLSearchParams();
  if (display === "couvertures") {
    params.set("affichage", "couvertures");
    params.set("vue", view);
  }
  if (shelf) params.set("rayon", shelf);
  if (genre) params.set("genre", genre);
  if (q.trim()) params.set("q", q.trim());
  const address = params.size ? `${path}#${params}` : path;

  // Leaving for a fiche: where one was. Coming back (within the half hour): there again.
  const remember = (e: React.MouseEvent) => {
    // Not `defaultPrevented`: next/link always prevents it, to route by itself. A long press keeps
    // one on the page and stops its click before it gets here.
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="/recos/"]');
    if (!link) return;
    const back: Back = { at: Date.now(), where: window.location.pathname + window.location.hash, y: window.scrollY, n: shown, to: link.pathname, label: mine ? "Ma bibliothèque" : `La bibliothèque de ${ownerName}` };
    window.sessionStorage.setItem(BACK_KEY, JSON.stringify(back));
  };
  // On arrival: what the address says after its « # », then — back from a fiche's page within the
  // half hour — the covers that were shown and the scroll. Only known in the browser, and only once
  // Next.js has written the address it came to (after this first render): hence the timeout, and
  // the address left alone until then.
  const arrived = useRef(false);
  useEffect(() => {
    let scroll = 0;
    const read = window.setTimeout(() => {
      const h = new URLSearchParams(window.location.hash.slice(1));
      let [v, r, words, d] = [view, shelf, q, display];
      const hv = h.get("vue");
      if (VIEWS.some((x) => x.id === hv)) v = hv as ShelfView;
      if (h.get("affichage") === "couvertures" || (hv && h.get("affichage") !== "etageres")) d = "couvertures";
      const hg = h.get("genre");
      if (h.size && isGenreId(hg)) setGenre(hg);
      const hr = h.get("rayon");
      if (isShelfId(hr)) r = hr;
      if (h.get("q")) words = h.get("q")!.slice(0, 100);
      // Nothing after the « # »: what was chosen in the meantime stays.
      if (h.size) {
        setView(v);
        setShelf(r);
        setQ(words);
        setDisplay(d);
      }
      arrived.current = true;
      const raw = window.sessionStorage.getItem(BACK_KEY);
      if (!raw) return;
      window.sessionStorage.removeItem(BACK_KEY);
      const back = JSON.parse(raw) as Back;
      if (Date.now() - back.at > 30 * 60_000 || back.where.split("#")[0] !== window.location.pathname) return;
      if (back.n > PAGE) setPaging({ key: `${v}|${r ?? ""}|${words}`, n: back.n });
      scroll = window.setTimeout(() => window.scrollTo({ top: back.y, behavior: "instant" }), 60);
    }, 0);
    return () => {
      window.clearTimeout(read);
      window.clearTimeout(scroll);
    };
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (arrived.current) window.history.replaceState(null, "", address);
  }, [address]);

  // The words look in the genres too (« fantasy »); a genre chosen keeps only its works.
  const typed = useMemo(() => items.filter((e) => matchesQuery(q, e.title, e.creator, e.year ? String(e.year) : null, ...e.genres.map(genreName))), [items, q]);
  const searched = useMemo(() => (genre ? typed.filter((e) => e.genres.includes(genre)) : typed), [typed, genre]);
  const genresHere = GENRES.map((g) => ({ ...g, n: typed.filter((e) => e.genres.includes(g.id)).length })).filter((g) => g.n > 0);
  const inThisView = searched.filter((e) => inView(e, view));
  const list = keepSeriesTogether(
    (shelf ? inThisView.filter((e) => e.shelf === shelf) : inThisView).sort(
      coverSort === "alpha" ? bookshopOrder : coverSort === "auteur" ? byAuthor : (a, b) => b.addedAt.localeCompare(a.addedAt) || sortFor(view)(a, b),
    ),
  );
  const shelvesHere = SHELVES.filter((s) => (display === "etageres" ? searched : inThisView).some((e) => e.shelf === s.id));

  // The bookcase: one shelf per status, the one being read face out. A work owned and not read
  // only sits on « Chez moi »; one owned and read sits with its status.
  const onRayon = (e: ShelfItem) => !shelf || e.shelf === shelf;
  const cased = searched.filter(onRayon);
  // On top of it all, face out: the top 3 of each rayon, as in the Recos.
  // One rayon at a time (a top 3 of séries has nothing to do among the BD): the rayon chosen above,
  // else the one turned to with the arrows, else the rayon one has the most works in.
  const topsFound = tops.filter((e) => onRayon(e) && (!genre || e.genres.includes(genre)) && matchesQuery(q, e.title, e.creator, e.year ? String(e.year) : null, ...e.genres.map(genreName)));
  const topRayons = SHELVES.filter((s) => topsFound.some((e) => e.shelf === s.id))
    .map((s) => ({ ...s, works: items.filter((e) => e.shelf === s.id).length }))
    .sort((a, b) => b.works - a.works);
  const topAt = Math.max(0, topRayons.findIndex((s) => s.id === topRayon));
  const topNow = topRayons[topAt] ?? null;
  const topsHere = topNow ? topsFound.filter((e) => e.shelf === topNow.id) : [];
  const turn = (by: number) => setTopRayon(topRayons[(topAt + by + topRayons.length) % topRayons.length]!.id);
  const bookcase: BookcaseShelf[] = [
    {
      id: "top",
      name: mine ? "Mon top 3" : `Le top 3 de ${ownerName}`,
      faceOut: true,
      starred: true,
      items: topsHere,
      board: topNow?.name,
      nav:
        topRayons.length > 1
          ? { prev: topRayons[(topAt - 1 + topRayons.length) % topRayons.length]!.name, next: topRayons[(topAt + 1) % topRayons.length]!.name, onPrev: () => turn(-1), onNext: () => turn(1) }
          : undefined,
    },
    { id: "en-cours", name: "En cours", faceOut: true, items: cased.filter((e) => e.status === "en-cours").sort(sortFor("en-cours")) },
    // By rayon: one shelf each (BD, Manga, Romans…), a series' tomes side by side; what's being read stays face out above.
    ...(arrange === "rayon"
      ? SHELVES.map((s) => ({ id: `rayon-${s.id}`, name: s.name, items: cased.filter((e) => e.shelf === s.id && e.status !== "en-cours").sort(bookshopOrder) }))
      : [
          { id: "a-lire", name: mine ? "Ma liste" : "Sa liste", items: keepSeriesTogether(cased.filter((e) => e.status === "a-lire").sort(sortFor("a-lire"))) },
          { id: "lu", name: "Finis", items: keepSeriesTogether(cased.filter((e) => e.status === "lu").sort(sortFor("lu"))) },
          { id: "chez-moi", name: atHome, items: keepSeriesTogether(cased.filter((e) => e.owned && !e.status).sort(sortFor("chez-moi"))) },
        ]),
  ].filter((b) => b.items.length > 0);

  return (
    <div onClick={remember}>
      <Overview
        items={items}
        mine={mine}
        atHome={atHome}
        shelf={shelf}
        onShelf={setShelf}
        onView={(v) => {
          setDisplay("couvertures");
          setView(v);
          setQ("");
        }}
      />
      {/* One toolbar: the search, then « Filtres » (rayons, genres) and « Affichage » (how it looks), folded. */}
      <div className="mt-5 flex items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Titre, auteur, genre…"
          aria-label="Chercher dans la bibliothèque"
          className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm text-ink sm:max-w-80"
        />
        {(shelvesHere.length > 1 || genresHere.length > 0 || filters > 0) && (
          <button
            type="button"
            aria-expanded={panel === "filtres"}
            onClick={() => setPanel(panel === "filtres" ? null : "filtres")}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-semibold ${filters > 0 ? "bg-cat-bricolage text-black" : "border border-line text-ink hover:bg-surface"}`}
          >
            Filtres{filters > 0 ? ` · ${filters}` : ""}
          </button>
        )}
        <button
          type="button"
          aria-expanded={panel === "affichage"}
          onClick={() => setPanel(panel === "affichage" ? null : "affichage")}
          className="inline-flex min-h-11 shrink-0 items-center rounded-md border border-line px-3 text-sm font-semibold text-ink hover:bg-surface"
        >
          Affichage
        </button>
      </div>

      {panel === "filtres" && (
        <div className="mt-3 flex flex-col gap-3 rounded-card border border-line bg-surface p-3">
          {shelvesHere.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Les rayons">
              <button type="button" aria-pressed={!shelf} onClick={() => setShelf(null)} className={`min-h-10 rounded-full px-3 text-xs font-semibold ${!shelf ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}>
                Tous les rayons
              </button>
              {shelvesHere.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={shelf === s.id}
                  onClick={() => setShelf(shelf === s.id ? null : s.id)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${shelf === s.id ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}
                >
                  <ShelfIcon shelf={s.id} size={14} />
                  {s.name}
                </button>
              ))}
            </div>
          )}
          {genresHere.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Les genres">
              {genresHere.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={genre === g.id}
                  onClick={() => setGenre(genre === g.id ? null : g.id)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${genre === g.id ? "bg-ink text-ground" : "border border-line-soft text-muted hover:text-ink"}`}
                >
                  {g.name}
                  <span className="tabular-nums opacity-70">{g.n}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            {filters > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShelf(null);
                  setGenre(null);
                }}
                className="min-h-10 px-2 text-sm font-semibold text-muted hover:text-ink"
              >
                Tout effacer
              </button>
            )}
            <button type="button" onClick={() => setPanel(null)} className="min-h-10 px-2 text-sm font-semibold text-primary">
              C&apos;est bon
            </button>
          </div>
        </div>
      )}

      {panel === "affichage" && (
        <div className="mt-3 flex flex-col gap-3 rounded-card border border-line bg-surface p-3" role="group" aria-label="L’affichage">
          <Choice
            label="Voir"
            value={display}
            options={[
              ["etageres", "Étagères"],
              ["couvertures", "Couvertures"],
            ]}
            onChange={setDisplay}
          />
          {display === "etageres" ? (
            <>
              <Choice
                label="Ranger"
                group="Ranger les étagères"
                value={arrange}
                options={[
                  ["statut", "Par où j'en suis"],
                  ["rayon", "Par rayon"],
                ]}
                onChange={saveArrange}
              />
              <Choice label="Le bois" group="Le bois des étagères" value={wood} options={WOODS.map((w) => [w.id, w.label] as [Wood, string])} onChange={saveWood} />
            </>
          ) : (
            <Choice
              label="Trier"
              group="Trier les couvertures"
              value={coverSort}
              options={[
                ["ajout", "Derniers ajoutés"],
                ["alpha", "De A à Z"],
                ["auteur", "Par auteur"],
              ]}
              onChange={saveSort}
            />
          )}
          <div className="flex justify-end">
            <button type="button" onClick={() => setPanel(null)} className="min-h-10 px-2 text-sm font-semibold text-primary">
              C&apos;est bon
            </button>
          </div>
        </div>
      )}

      {display === "couvertures" && (
        <div role="tablist" aria-label="Les étagères" className="mt-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {VIEWS.map((v) => {
            const n = searched.filter((e) => inView(e, v.id)).length;
            return (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={view === v.id}
                onClick={() => setView(v.id)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${view === v.id ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}
              >
                {v.id === "chez-moi" ? atHome : mine ? v.label : v.owner}
                <span className={`text-xs tabular-nums ${view === v.id ? "opacity-70" : ""}`}>{n}</span>
              </button>
            );
          })}
        </div>
      )}

      {display === "etageres" ? (
        bookcase.length === 0 ? (
          <p className="mt-6 text-sm text-muted">
            {items.length === 0
              ? mine
                ? "Ta bibliothèque est vide : scanne un livre, ou ajoute ce que tu lis, regardes, écoutes."
                : "Rien à voir ici pour l’instant."
              : q.trim()
                ? `Rien pour « ${q.trim()} ».`
                : "Rien dans ce rayon."}
          </p>
        ) : (
          <div className="mt-5">
            <Bookcase shelves={bookcase} wood={wood} ownerName={mine ? null : ownerName} />
          </div>
        )
      ) : list.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          {items.length === 0
            ? mine
              ? "Ta bibliothèque est vide : scanne un livre, ou ajoute ce que tu lis, regardes, écoutes."
              : "Rien à voir ici pour l’instant."
            : q.trim()
              ? `Rien pour « ${q.trim()} » sur cette étagère.`
              : "Rien sur cette étagère."}
        </p>
      ) : (
        <>
          {mine && (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line-soft bg-surface px-3 py-2 text-xs text-muted">
              <span>
                <b className="text-ink">Appui long</b> sur une couverture : « Je l’ai ».
              </span>
              <label className="flex min-h-9 cursor-pointer items-center gap-2">
                <input type="checkbox" checked={pressLend} onChange={(ev) => savePressLend(ev.target.checked)} className="h-4 w-4 accent-[var(--cat-bricolage)]" />
                et je veux bien le prêter
              </label>
            </div>
          )}
          <p className="mt-4 text-xs text-muted">
            {list.length} {list.length > 1 ? "œuvres" : "œuvre"}
            {shelf ? ` en ${shelfOf(shelf).name}` : ""}
            {` · ${coverSort === "alpha" ? "de A à Z" : coverSort === "auteur" ? "par auteur" : "les derniers ajoutés d'abord"}`}
          </p>
          <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {list.slice(0, shown).map((e) => (
              <li key={e.recoId}>
                <LongPressLink
                  href={`/recos/${e.recoId}`}
                  enabled={mine}
                  onLongPress={() => void quickOwn(e)}
                  className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <div className="relative transition-transform group-hover:-translate-y-0.5">
                    <Cover shelf={e.shelf} title={e.title} src={e.imagePath} />
                    {view === "tout" && e.status && (
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">{statusLabel(e.shelf, e.status as ReadingStatus)}</span>
                    )}
                    {ownedOf(e) && view !== "chez-moi" && (
                      <span className="absolute top-1.5 right-1.5 rounded-full bg-cat-bricolage px-1.5 py-0.5 text-[10px] font-bold text-black" title={atHome}>
                        {lentOf(e) ? "Prêtable" : home ? "Chez nous" : "Chez moi"}
                      </span>
                    )}
                    {e.recommended && (
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-cat-bricolage backdrop-blur">Recommandé</span>
                    )}
                    {mine && e.discreet && (
                      <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur" title="Discret : les autres ne le voient pas">
                        Discret
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 line-clamp-2 text-xs leading-snug font-bold text-ink sm:text-sm">{e.title}</h3>
                  {e.creator && <p className="mt-0.5 line-clamp-1 text-[11px] text-muted">{e.creator}</p>}
                  {(e.rating || (view === "lu" && e.finishedOn)) && (
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted">
                      <StarsView rating={e.rating} size={11} />
                      {view === "lu" && e.finishedOn && <span>{dayLabel(e.finishedOn)}</span>}
                    </p>
                  )}
                </LongPressLink>
              </li>
            ))}
          </ul>
          {list.length > shown && (
            <div className="mt-6 flex justify-center">
              <button type="button" onClick={() => setPaging({ key: pageKey, n: shown + PAGE })} className="min-h-11 rounded-md border border-line px-5 text-sm font-semibold text-ink hover:bg-surface">
                Voir les {Math.min(PAGE, list.length - shown)} suivants
              </button>
            </div>
          )}
        </>
      )}
      {toast && (
        <div role="status" className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm shadow-[0_12px_30px_rgba(0,0,0,0.5)] md:bottom-6">
          <span className="min-w-0 flex-1 text-ink">
            {toast.already ? "Déjà chez toi" : "✓ Chez toi"}
            {toast.lent ? ", prêtable" : ""} : <b className="font-semibold">{toast.title}</b>
          </span>
          {!toast.already && (
            <button type="button" onClick={() => void undo(toast)} className="min-h-10 shrink-0 rounded-md px-3 font-bold text-cat-bricolage hover:bg-surface">
              Annuler
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** A small segmented choice in the « Affichage » panel: its label, then its options. */
function Choice<T extends string>({ label, group, value, options, onChange }: { label: string; group?: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className="w-14 text-xs font-semibold text-muted">{label}</span>
      <div className="inline-flex flex-wrap rounded-full border border-line p-1" role="group" aria-label={group ?? label}>
        {options.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`min-h-9 rounded-full px-3 text-sm font-semibold transition-colors ${value === id ? "bg-ink text-ground" : "text-muted hover:text-ink"}`}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
