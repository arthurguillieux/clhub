"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { miniOf } from "@/core/storage/coverMini";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type CSSProperties } from "react";
import type { ShelfItem } from "@/modules/recos/data/library";
import { statusLabel, type ReadingStatus } from "@/modules/recos/domain/library";
import { shelfOf, type ShelfId } from "@/modules/recos/domain/shelves";
import { StarsView } from "./Stars";
import { lendAction, ownAction } from "./actions";

/**
 * The Bibliothèque as a real bookcase (Arthur's go on the mockup, 03/12/2026): one shelf per
 * status, the books on it standing spine out — the spine in its cover's colour — the ones being
 * read face out, board games lying flat. Touching a spine pulls the book out and opens its card.
 */

export type Wood = "chene" | "noyer" | "noir";
export const WOODS: { id: Wood; label: string }[] = [
  { id: "chene", label: "Chêne clair" },
  { id: "noyer", label: "Noyer" },
  { id: "noir", label: "Laqué noir" },
];

const WOOD: Record<Wood, { board: string; wall: string; wallLit: string; side: string }> = {
  chene: { board: "linear-gradient(180deg, #e3b47a 0, #c9935a 3px, #b07a44 60%, #8f5f30 100%)", wall: "#3a2716", wallLit: "#5a3e24", side: "#a8743f" },
  noyer: { board: "linear-gradient(180deg, #9a6a43 0, #7a4e2d 3px, #5f3a20 60%, #432814 100%)", wall: "#1d130c", wallLit: "#3a2617", side: "#5b391f" },
  noir: { board: "linear-gradient(180deg, #4a4a52 0, #2c2c33 3px, #222228 60%, #18181c 100%)", wall: "#0e0e12", wallLit: "#24242c", side: "#2a2a30" },
};

/** Book-cloth colours for a work without a cover, picked from its title. */
const CLOTH = ["#2f4b6e", "#8c2f2f", "#c9a640", "#3f6b4a", "#e8e0cc", "#26262b", "#c96a3b", "#6d5a8c", "#9fb7b0", "#e3d3a8", "#b24a6b", "#4a7a8c"];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

type Look = "book" | "comic" | "case" | "sleeve" | "flat";
// Children's books are mostly albums: tall and thin, like comics.
const LOOK: Record<ShelfId, Look> = { roman: "book", bd: "comic", jeunesse: "comic", shs: "book", manga: "book", comics: "comic", pratique: "comic", "beaux-livres": "comic", "poesie-theatre": "book", film: "case", serie: "case", "jeu-video": "case", musique: "sleeve", audio: "sleeve", "jeu-societe": "flat" };

interface Spine {
  item: ShelfItem;
  look: Look;
  w: number;
  h: number;
  color: string;
  ink: string;
  title: string;
  tome: string | null;
  author: string | null;
  /** The title's size on the spine, the largest that lets it fit. */
  font: number;
}

/** « Okko, tome 1 : Le cycle de l'eau I » → « Okko » and « 1 »: the spine shows the series and its number. */
function splitTitle(title: string): { title: string; tome: string | null } {
  const m = /^(.*?),?\s*(?:tome|t\.|vol\.?|volume)\s*(\d+)\b/i.exec(title);
  if (m) return { title: m[1]!.trim(), tome: m[2]! };
  // « Blacksad, intégrale » : the spine says « Blacksad » (its thickness says the rest).
  return { title: title.split(" : ")[0]!.replace(/,?\s*(?:l['’])?(?:int[ée]grale|coffret|omnibus).*$/i, "").trim() || title, tome: null };
}

function spineOf(item: ShelfItem): Spine {
  const look = LOOK[item.shelf] ?? "book";
  const j = hash(item.recoId) % 7;
  const color = item.coverColor ?? CLOTH[hash(item.title) % CLOTH.length]!;
  const ink = luminance(color) > 0.45 ? "#1d1a16" : "#f6efe2";
  const { title, tome } = splitTitle(item.title);
  const integral = /int[ée]grale|deluxe|coffret|omnibus/i.test(item.title);
  const size =
    look === "book" ? { w: 21 + (j % 6), h: 110 + j * 2 } : look === "comic" ? (integral ? { w: 30 + (j % 4), h: 134 + j } : { w: 15 + (j % 4), h: 126 + j }) : look === "case" ? { w: 14, h: item.shelf === "jeu-video" ? 112 : 120 } : look === "sleeve" ? { w: 9, h: 128 } : { w: 116 + (j % 3) * 8, h: 20 + (j % 3) * 3 };
  const surname = item.creator ? item.creator.split(/[,&]/)[0]!.trim().split(/\s+/).slice(-1)[0]! : null;
  // The title first: the author's name only if the title still fits, at a size one can read.
  const serif = look === "book";
  const perChar = serif ? 0.6 : 0.76; // an average letter's height, in ems, read sideways
  const top = 22 + (tome ? 12 : 0) + (look === "case" ? 12 : 0) + 10;
  const sizes = look === "sleeve" ? [6.5] : size.w >= 22 ? [11, 10, 9] : [9.5, 8.5, 8];
  const fits = (font: number, room: number) => title.length * font * perChar <= room;
  const authorRoom = surname ? Math.min(34, surname.length * 7.5 * 0.55 + 6) : 0;
  for (const withAuthor of surname && size.w >= 20 ? [true, false] : [false]) {
    const room = size.h - top - (withAuthor ? authorRoom : 0);
    const font = sizes.find((f) => fits(f, room));
    if (font) return { item, look, ...size, color, ink, title, tome, author: withAuthor ? surname : null, font };
  }
  return { item, look, ...size, color, ink, title, tome, author: null, font: sizes[sizes.length - 1]! };
}

type Row = { spines: Spine[]; flats: Spine[][] };

/** Books put away left to right; board games in piles of five at the end of the last shelf. */
function rowsOf(spines: Spine[], inner: number): Row[] {
  const standing = spines.filter((s) => s.look !== "flat");
  const flat = spines.filter((s) => s.look === "flat");
  const piles: Spine[][] = [];
  for (let i = 0; i < flat.length; i += 5) piles.push(flat.slice(i, i + 5));
  const rows: Row[] = [];
  let row: Row = { spines: [], flats: [] };
  let used = 0;
  const next = () => {
    rows.push(row);
    row = { spines: [], flats: [] };
    used = 0;
  };
  for (const s of standing) {
    if (used + s.w + 1 > inner && (row.spines.length || row.flats.length)) next();
    row.spines.push(s);
    used += s.w + 1;
  }
  for (const pile of piles) {
    const width = Math.max(...pile.map((p) => p.w)) + 10;
    if (used + width > inner && (row.spines.length || row.flats.length)) next();
    row.flats.push(pile);
    used += width;
  }
  if (row.spines.length || row.flats.length) rows.push(row);
  return rows;
}

export interface BookcaseShelf {
  id: string;
  name: string;
  items: ShelfItem[];
  /** The ones being read, the top 3: face out, cover showing. */
  faceOut?: boolean;
  /** The top 3: a little gold star on each cover. */
  starred?: boolean;
  /** What the board says after the shelf's name (else how many works it holds). */
  board?: string;
  /** The top 3, one rayon at a time: arrows to the previous and the next rayon. */
  nav?: { prev: string; next: string; onPrev: () => void; onNext: () => void };
}

export function Bookcase({ shelves, wood, ownerName }: { shelves: BookcaseShelf[]; wood: Wood; ownerName: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(316);
  const [picked, setPicked] = useState<string | null>(null);
  const w = WOOD[wood];

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setInner(Math.max(160, el.clientWidth - 16));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!picked) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setPicked(null);
    // A tap anywhere else puts the book back (a spine's own tap picks it, or another one).
    const away = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || t.closest('[role="dialog"]') || (box.current?.contains(t) && t.closest("button"))) return;
      setPicked(null);
    };
    window.addEventListener("keydown", close);
    document.addEventListener("click", away);
    return () => {
      window.removeEventListener("keydown", close);
      document.removeEventListener("click", away);
    };
  }, [picked]);

  const lit = (h: number): CSSProperties => ({
    height: h,
    background: `radial-gradient(120% 90% at 50% 0%, ${w.wallLit} 0, ${w.wall} 70%)`,
    boxShadow: "inset 0 14px 16px -10px rgba(0,0,0,0.75), inset 10px 0 14px -10px rgba(0,0,0,0.6), inset -10px 0 14px -10px rgba(0,0,0,0.6)",
  });
  const board: CSSProperties = { background: w.board, boxShadow: "0 7px 12px rgba(0,0,0,0.55)" };
  const pick = (id: string) => setPicked((p) => (p === id ? null : id));
  const all = shelves.flatMap((s) => s.items);
  const chosen = all.find((i) => i.recoId === picked) ?? null;

  return (
    <>
      <div ref={box} className="rounded-t-md" style={{ borderStyle: "solid", borderColor: w.side, borderWidth: "12px 12px 0", background: w.wall, boxShadow: "0 24px 40px rgba(0,0,0,0.55)" }}>
        {shelves.map((shelf) => {
          if (shelf.faceOut) {
            return (
              <section key={shelf.id} aria-label={`${shelf.name}, ${shelf.items.length}`}>
                <div className={`relative flex flex-wrap items-end gap-y-4 pt-6 pb-0 ${shelf.nav ? "" : "gap-x-5"} ${shelf.nav ? "justify-center gap-x-3 px-10 sm:gap-x-5" : "px-3"}`} style={{ ...lit(0), height: "auto", minHeight: 150 }}>
                  {shelf.nav && (
                    <>
                      <ShelfArrow side="left" label={`Top 3 précédent : ${shelf.nav.prev}`} onClick={shelf.nav.onPrev} />
                      <ShelfArrow side="right" label={`Top 3 suivant : ${shelf.nav.next}`} onClick={shelf.nav.onNext} />
                    </>
                  )}
                  {shelf.items.map((it, i) => {
                    const sp = spineOf(it);
                    return (
                      <button
                        key={it.recoId}
                        type="button"
                        onClick={() => pick(it.recoId)}
                        aria-label={`${it.title}${it.creator ? `, ${it.creator}` : ""}`}
                        aria-pressed={picked === it.recoId}
                        className={`relative block shrink-0 overflow-hidden ${shelf.nav ? "h-[6.6rem] w-[4.5rem] sm:h-32 sm:w-[5.5rem]" : "h-32 w-[5.5rem]"} rounded-[2px_5px_5px_2px] transition-transform duration-200 motion-reduce:transition-none`}
                        style={{ transform: `rotate(${i % 2 ? 1.5 : -2}deg) translateY(${picked === it.recoId ? -10 : 0}px)`, boxShadow: "6px 10px 16px rgba(0,0,0,0.55)", background: sp.color, color: sp.ink }}
                      >
                        {it.imagePath ? (
                          // eslint-disable-next-line @next/next/no-img-element -- a cover stored under /uploads
                          <img src={miniOf(it.imagePath) ?? undefined} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full flex-col justify-between p-2 text-left">
                            <span className="font-display text-xs leading-tight font-extrabold">{it.title}</span>
                            <span className="text-[9px] font-semibold tracking-wider uppercase opacity-80">{it.creator}</span>
                          </span>
                        )}
                        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/35 to-transparent" />
                        {shelf.starred && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full text-[11px] text-[#3b2a12]"
                            style={{ background: "linear-gradient(180deg, #f3dc9a, #c9a24e)", boxShadow: "0 1px 2px rgba(0,0,0,0.6)" }}
                          >
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <Board style={board} label={`${shelf.name} · ${shelf.board ?? shelf.items.length}`} />
              </section>
            );
          }
          const rows = rowsOf(shelf.items.map(spineOf), inner);
          return (
            <section key={shelf.id} aria-label={`${shelf.name}, ${shelf.items.length}`}>
              {rows.map((row, i) => {
                const tallest = Math.max(90, ...row.spines.map((s) => s.h), ...row.flats.map((p) => p.reduce((t, s) => t + s.h, 0)));
                return (
                  <div key={i}>
                    <div className="flex items-end gap-px px-2" style={lit(tallest + 30)}>
                      {row.spines.map((s) => (
                        <SpineButton key={s.item.recoId} s={s} picked={picked === s.item.recoId} onPick={() => pick(s.item.recoId)} />
                      ))}
                      {row.flats.map((pile, k) => (
                        <div key={k} className="ml-2 flex flex-col items-center">
                          {pile.map((s) => (
                            <SpineButton key={s.item.recoId} s={s} picked={picked === s.item.recoId} onPick={() => pick(s.item.recoId)} />
                          ))}
                        </div>
                      ))}
                    </div>
                    <Board style={board} label={i === 0 ? `${shelf.name} · ${shelf.items.length}` : null} />
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>

      {chosen && <BookCard item={chosen} ownerName={ownerName} onClose={() => setPicked(null)} />}
    </>
  );
}

/** A brass knob on the shelf's side: the top 3 of the previous or the next rayon. */
function ShelfArrow({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`absolute top-1/2 z-[2] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-xl font-bold text-[#3b2a12] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none ${side === "left" ? "left-1" : "right-1"}`}
      style={{ background: "linear-gradient(180deg, #f3dc9a, #c9a24e)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6), 0 3px 8px rgba(0,0,0,0.6)" }}
    >
      <span aria-hidden="true">{side === "left" ? "‹" : "›"}</span>
    </button>
  );
}

function Board({ style, label }: { style: CSSProperties; label: string | null }) {
  return (
    <div className="relative z-[1] flex h-4 items-center justify-center" style={style}>
      {label && (
        <span
          className="rounded-[2px] px-2 text-[9px] font-semibold tracking-[0.14em] uppercase"
          style={{ color: "#3b2a12", background: "linear-gradient(180deg, #f3dc9a, #c9a24e)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6), 0 1px 1px rgba(0,0,0,0.5)" }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

const SHADE = "linear-gradient(90deg, rgba(0,0,0,0.28) 0, rgba(255,255,255,0.10) 22%, rgba(255,255,255,0.02) 45%, rgba(0,0,0,0.10) 80%, rgba(0,0,0,0.32) 100%)";

function SpineButton({ s, picked, onPick }: { s: Spine; picked: boolean; onPick: () => void }) {
  const it = s.item;
  const label = `${it.title}${it.creator ? `, ${it.creator}` : ""}${it.status ? ` — ${statusLabel(it.shelf, it.status as ReadingStatus)}` : ""}`;
  if (s.look === "flat") {
    return (
      <button
        type="button"
        onClick={onPick}
        aria-label={label}
        aria-pressed={picked}
        className="block overflow-hidden rounded-[1px] px-2 text-[8px] font-extrabold tracking-wider text-ellipsis whitespace-nowrap uppercase transition-transform duration-200 motion-reduce:transition-none"
        style={{ width: s.w, height: s.h, marginLeft: (hash(it.recoId) % 9) - 4, color: s.ink, background: `linear-gradient(180deg, rgba(255,255,255,0.12), rgba(0,0,0,0.22)), ${s.color}`, boxShadow: "0 1px 0 rgba(0,0,0,0.4)", transform: `translateX(${picked ? 14 : 0}px)` }}
      >
        {s.title}
      </button>
    );
  }
  const bands = s.look === "case" ? `linear-gradient(180deg, rgba(0,0,0,0.55) 0 13px, transparent 13px), ` : "";
  const serif = s.look === "book";
  const room = s.h - 22 - (s.tome ? 12 : 0) - (s.author ? 34 : 0) - (s.look === "case" ? 12 : 0);
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={label}
      aria-pressed={picked}
      className="relative flex shrink-0 flex-col items-center justify-between overflow-hidden pt-1.5 pb-1.5 transition-[transform,box-shadow] duration-200 motion-reduce:transition-none"
      style={{
        width: s.w,
        height: s.h,
        borderRadius: s.look === "case" ? 3 : "2px 2px 1px 1px",
        color: s.ink,
        background: `${SHADE}, ${bands}${s.color}`,
        boxShadow: `inset 0 -2px 0 rgba(0,0,0,0.25), ${picked ? "0 18px 18px -6px rgba(0,0,0,0.7)" : "1px 0 1px rgba(0,0,0,0.35)"}`,
        transform: `translateY(${picked ? -18 : 0}px)`,
      }}
    >
      <span className="min-h-2.5 font-display text-[10px] leading-none font-semibold" style={s.look === "case" ? { color: "#f6efe2", fontSize: 7, letterSpacing: "0.1em" } : undefined}>
        {s.look === "case" ? (it.shelf === "jeu-video" ? "JEU" : "DVD") : s.tome}
      </span>
      {s.look !== "sleeve" || s.w >= 9 ? (
        <span
          className="flex-1 overflow-hidden py-1 text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]"
          style={{
            transform: "rotate(180deg)",
            maxHeight: room,
            fontFamily: serif ? "Georgia, 'Times New Roman', serif" : "var(--font-display)",
            fontWeight: serif ? 700 : 800,
            fontSize: s.font,
            letterSpacing: serif ? "0.02em" : "0.04em",
            textTransform: serif ? "none" : "uppercase",
          }}
        >
          {s.title}
        </span>
      ) : null}
      {s.author && (
        <span className="max-h-[34px] overflow-hidden text-[7.5px] whitespace-nowrap opacity-80 [writing-mode:vertical-rl]" style={{ transform: "rotate(180deg)" }}>
          {s.author}
        </span>
      )}
      {/* Lendable: the library's little sticker at the foot of the spine. */}
      {it.itemSlug ? <span aria-hidden="true" className="h-2 w-[70%] rounded-[1px] bg-cat-bricolage" title="Prêtable" /> : <span aria-hidden="true" className="h-2" />}
    </button>
  );
}

const dayLabel = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${iso}T12:00:00Z`));

/** The pulled-out book's card, at the bottom of the screen (above the phone's bar). */
function BookCard({ item, ownerName, onClose }: { item: ShelfItem; ownerName: string | null; onClose: () => void }) {
  const sp = spineOf(item);
  const status = item.status ? statusLabel(item.shelf, item.status as ReadingStatus) : null;
  return (
    <div role="dialog" aria-label={item.title} className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-50 md:bottom-4 md:left-auto md:right-6 md:w-96">
      <div className="mx-auto flex max-w-lg flex-col gap-3.5 rounded-t-[22px] border-t border-line bg-surface px-4 pt-3 pb-4 shadow-[0_-18px_40px_rgba(0,0,0,0.55)] md:rounded-[22px] md:border">
        <span aria-hidden="true" className="h-1 w-10 self-center rounded-full bg-line md:hidden" />
        <div className="flex gap-3.5">
          <span className="relative h-28 w-[4.9rem] shrink-0 overflow-hidden rounded-[2px_5px_5px_2px] shadow-[4px_8px_14px_rgba(0,0,0,0.5)]" style={{ background: sp.color, color: sp.ink }}>
            {item.imagePath ? (
              // eslint-disable-next-line @next/next/no-img-element -- a cover stored under /uploads
              <img src={miniOf(item.imagePath) ?? undefined} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full flex-col justify-between p-2 text-left font-display text-[11px] leading-tight font-extrabold">{item.title}</span>
            )}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-[11px] font-bold tracking-[0.12em] text-cat-bricolage uppercase">{shelfOf(item.shelf).name}</span>
            <span className="line-clamp-3 font-display text-lg leading-tight font-extrabold text-ink">{item.title}</span>
            {item.creator && <span className="line-clamp-1 text-sm text-muted">{item.creator}</span>}
            {item.rating ? <StarsView rating={item.rating} size={14} /> : null}
            <span className="text-xs text-muted">
              {[status, item.status === "lu" && item.finishedOn ? `le ${dayLabel(item.finishedOn)}` : null, item.itemSlug ? "prêtable" : item.owned ? `chez ${ownerName ?? "moi"}` : null].filter(Boolean).join(" · ")}
            </span>
          </div>
        </div>
        {ownerName === null && <HaveIt key={item.recoId} item={item} />}
        <div className="flex gap-2">
          <Link href={`/recos/${item.recoId}`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] bg-cat-bricolage px-4 text-sm font-bold text-black">
            Ouvrir la fiche
          </Link>
          <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-[10px] border border-line px-4 text-sm font-semibold text-ink hover:bg-surface-raised">
            Remettre en place
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * « Je l'ai » right on the card, one's own shelves only: going through one's collection book after
 * book, without leaving the shelves. Same choices as the fiche (lending checked to start with).
 */
function HaveIt({ item }: { item: ShelfItem }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [owned, setOwned] = useState(item.owned);
  const [lent, setLent] = useState(!!item.itemSlug);
  const [lend, setLend] = useState(true);
  const act = (work: () => Promise<void>) =>
    start(async () => {
      await work();
      router.refresh();
    });

  if (owned) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-cat-bricolage/50 bg-cat-bricolage/10 px-3 py-2 text-sm">
        <span className="font-semibold text-ink">✓ Chez toi{lent ? ", prêtable" : ""}</span>
        {!lent && (
          <button type="button" disabled={pending} onClick={() => act(async () => setLent(!!(await lendAction(item.recoId))))} className="min-h-9 font-semibold text-cat-bricolage hover:underline disabled:opacity-60">
            Le prêter
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            act(async () => {
              await ownAction(item.recoId, false, false);
              setOwned(false);
              setLent(false);
            })
          }
          className="ml-auto min-h-9 text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink disabled:opacity-60"
        >
          Je ne l’ai plus
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          act(async () => {
            const r = await ownAction(item.recoId, true, lend);
            setOwned(true);
            setLent(!!r.itemSlug);
          })
        }
        className="inline-flex min-h-11 items-center rounded-[10px] border border-cat-bricolage px-4 text-sm font-bold text-ink hover:bg-cat-bricolage/15 disabled:opacity-60"
      >
        {pending ? "Un instant…" : lend ? "Je l’ai, et je le prête" : "Je l’ai chez moi"}
      </button>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs text-muted">
        <input type="checkbox" checked={lend} onChange={(e) => setLend(e.target.checked)} className="h-5 w-5 accent-[var(--cat-bricolage)]" />
        je veux bien le prêter
      </label>
    </div>
  );
}
