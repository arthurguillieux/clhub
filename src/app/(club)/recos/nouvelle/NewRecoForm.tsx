"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Label, Textarea } from "@/core/ui/components/Field";
import { PhotoInput } from "@/core/ui/components/PhotoInput";
import type { Candidate } from "@/modules/recos/domain/lookup";
import { SCOPES, SHELVES, creatorLabel, isBookShelf, looksLikeUrl, matchesQuery, shelfOf, spotifySearch, type RecoScope, type ShelfId } from "@/modules/recos/domain/shelves";
import { pretothequeCategoryOf, verbsOf, type ReadingStatus } from "@/modules/recos/domain/library";
import { createRecoAction, creatorOfAction, lookupRecoAction, type RecoFormState } from "../actions";
import { addToLibraryAction, scanBarcodeAction } from "../../bibliotheque/actions";
import { BarcodeScanner } from "../../bibliotheque/BarcodeScanner";
import { StarsInput } from "../../bibliotheque/Stars";
import { ShelfIcon } from "../ShelfIcon";

export interface Known {
  id: string;
  shelf: ShelfId;
  title: string;
  creator: string | null;
  year: number | null;
  imagePath: string | null;
  voices: string;
}

/**
 * Adding a reco: the shelf, then the title — while it's typed, the library's own recos (to add one's
 * voice rather than a twin) and what the catalogues know, cover included. Picking one fills the
 * fiche; everything stays editable, and a fiche typed by hand works just as well.
 */
export function NewRecoForm({ initialShelf, known, mode = "reco", today }: { initialShelf: ShelfId | null; known: Known[]; mode?: "reco" | "biblio"; today?: string }) {
  const biblio = mode === "biblio";
  const [state, action, pending] = useActionState<RecoFormState, FormData>(biblio ? addToLibraryAction : createRecoAction, { status: "idle" });
  const [shelf, setShelf] = useState<ShelfId | null>(initialShelf);
  const [scope, setScope] = useState<RecoScope | null>(initialShelf ? (SCOPES[initialShelf]?.[0]?.id ?? null) : null);
  const [title, setTitle] = useState("");
  const [creator, setCreator] = useState("");
  const [year, setYear] = useState("");
  const [link, setLink] = useState("");
  const [picked, setPicked] = useState<Candidate | null>(null);
  const [keepImage, setKeepImage] = useState(true);
  const [found, setFound] = useState<Candidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [asked, setAsked] = useState("");
  const typed = useRef(false);
  // The Bibliothèque's part: the scan, where one stands, « Je l'ai », « Je le recommande ».
  const [isbn, setIsbn] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [status, setStatus] = useState<ReadingStatus | null>("lu");
  const [rating, setRating] = useState<number | null>(null);
  const [owned, setOwned] = useState(false);
  const [lend, setLend] = useState(true);
  const [recommend, setRecommend] = useState(false);

  async function scanned(code: string) {
    setScanning(false);
    setScanNote("Je cherche ce code…");
    const r = await scanBarcodeAction(code).catch(() => null);
    if (!r || !r.kind) {
      setScanNote(`Je n'arrive pas à lire ce code (${code}). Réessaie, ou tape le titre.`);
      return;
    }
    typed.current = false;
    setPicked(null);
    setIsbn(r.isbn);
    if (r.kind === "book") {
      const next = isBookShelf(shelf) ? shelf : "roman";
      setShelf(next);
      setScope(null);
    } else {
      const next = r.candidates[0]?.ref.startsWith("tmdb:tv") ? "serie" : "film";
      setShelf(next);
      setScope(null);
    }
    setFound(r.candidates);
    if (r.candidates.length === 0) {
      setTitle(r.productName ?? "");
      setAsked(r.productName ?? "");
      setScanNote(r.kind === "book" ? `ISBN ${r.isbn} : aucun catalogue ne le connaît. Remplis la fiche toi-même.` : r.productName ? `Ce code est « ${r.productName} », mais je ne trouve pas le film : choisis le rayon et tape le titre.` : "Ce code n'est dans aucune base que je connais : tape le titre.");
    } else {
      setTitle("");
      setAsked("");
      setScanNote(r.kind === "book" ? `ISBN ${r.isbn} : touche le bon livre.` : "Trouvé : touche le bon.");
    }
  }

  function chooseShelf(id: ShelfId) {
    setShelf(id);
    setScanNote(null);
    setScope(SCOPES[id]?.[0]?.id ?? null);
    setFound([]);
    setPicked(null);
  }

  // Ask the catalogues a moment after the member stops typing (the words, never who typed them).
  useEffect(() => {
    if (!shelf || !typed.current) return;
    const words = title.trim();
    if (words.length < 2) return;
    let live = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      const result = await lookupRecoAction(shelf, scope, words).catch(() => []);
      if (!live) return;
      setSearching(false);
      setFound(result);
      setAsked(words);
    }, 450);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [title, shelf, scope]);

  async function pick(c: Candidate) {
    typed.current = false;
    setPicked(c);
    setKeepImage(true);
    if (c.isbn) setIsbn(c.isbn);
    setTitle(c.title);
    setCreator(c.creator ?? "");
    setYear(c.year ? String(c.year) : "");
    // A catalogue's own page (TMDB, Open Library…) is no link to share; a video, a podcast, a
    // record, a store page is.
    // Music and podcasts found in a catalogue open in Spotify.
    setLink(/^(tmdb|ol|gb|anilist|bgg|rawg):/.test(c.ref) ? "" : /^(deezer|itunes)/.test(c.ref) ? spotifySearch(c.title, c.creator) : (c.link ?? ""));
    if (c.scope && shelf && SCOPES[shelf]?.some((s) => s.id === c.scope)) setScope(c.scope);
    setFound([]);
    if (!c.creator && /^(tmdb|rawg):/.test(c.ref)) {
      const who = await creatorOfAction(c.ref).catch(() => null);
      if (who) setCreator((now) => now || who);
    }
  }

  // Fewer than two letters: no suggestions (the last ones would be about other words).
  const suggestions = title.trim().length >= 2 || (scanNote && !picked) ? found : [];
  const twins = shelf && title.trim().length >= 2 && !picked ? known.filter((k) => k.shelf === shelf && matchesQuery(title, k.title, k.creator)).slice(0, 4) : [];
  const pastedLink = looksLikeUrl(title);
  const thumbBox = shelf && shelfOf(shelf).cover === "square" ? "h-14 w-14" : "h-16 w-11";
  const kinds = shelf ? SCOPES[shelf] : undefined;
  const hint = kinds?.find((k) => k.id === scope)?.hint;

  const verbs = shelf ? verbsOf(shelf) : null;
  const lendable = shelf ? pretothequeCategoryOf(shelf) !== null : false;

  return (
    <form action={action} className="mt-6 flex flex-col gap-6">
      {biblio && (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
          <button type="button" onClick={() => setScanning(true)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-cat-bricolage px-5 text-sm font-bold text-black">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
              <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8" />
            </svg>
            Scanner le code-barres
          </button>
          <p className="text-center text-xs text-muted">Un livre, une BD, un DVD : le code au dos. Sinon, choisis le rayon et tape le titre.</p>
          {scanNote && (
            <p role="status" className="text-center text-sm font-medium text-ink">
              {scanNote}
            </p>
          )}
        </div>
      )}
      {scanning && <BarcodeScanner onCode={scanned} onClose={() => setScanning(false)} />}
      <input type="hidden" name="isbn" value={isbn ?? ""} />

      <fieldset>
        <legend className="text-sm font-medium text-ink">Dans quel rayon ?</legend>
        <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {SHELVES.map((s) => (
            <label
              key={s.id}
              className={`flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-2 text-center text-xs leading-tight font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary ${
                shelf === s.id ? "border-cat-bricolage bg-cat-bricolage/15 text-ink" : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              <input type="radio" name="shelf" value={s.id} checked={shelf === s.id} onChange={() => chooseShelf(s.id)} className="sr-only" required />
              <ShelfIcon shelf={s.id} size={24} className={shelf === s.id ? "text-cat-bricolage" : ""} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>

      {kinds && (
        <fieldset>
          <legend className="text-sm font-medium text-ink">{biblio ? "C’est…" : "Tu recommandes…"}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {kinds.map((k) => (
              <label key={k.id} className={`flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${scope === k.id ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
                <input type="radio" name="scope" value={k.id} checked={scope === k.id} onChange={() => setScope(k.id)} className="sr-only" />
                {k.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {shelf && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">{shelf === "musique" && scope === "artist" ? "Le nom" : "Le titre"}</Label>
            <Input
              id="title"
              name="title"
              required
              maxLength={300}
              autoComplete="off"
              value={title}
              onChange={(e) => {
                typed.current = true;
                setTitle(e.target.value);
                if (picked) setPicked(null);
                setScanNote(null);
              }}
              placeholder={hint ?? "Le titre, ou colle un lien"}
            />
            <p className="text-xs text-muted">
              {pastedLink ? "Un lien : je regarde ce que la page dit d'elle-même." : "Tape quelques mots : je cherche l'image et les infos sur internet. Un lien collé marche aussi."}
            </p>

            {twins.length > 0 && (
              <div className="mt-2 rounded-xl border border-cat-bricolage/50 bg-cat-bricolage/10 p-3">
                <p className="text-xs font-semibold text-ink">{biblio ? "Déjà dans le club :" : "Déjà dans les recos :"}</p>
                <ul className="mt-2 flex flex-col gap-2">
                  {twins.map((k) => (
                    <li key={k.id}>
                      <Link href={`/recos/${k.id}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-surface">
                        {k.imagePath ? (
                          // eslint-disable-next-line @next/next/no-img-element -- a cover stored under /uploads
                          <img src={k.imagePath} alt="" className="h-12 w-8 shrink-0 rounded object-cover" />
                        ) : (
                          <ShelfIcon shelf={k.shelf} size={20} className="mx-1.5 shrink-0 text-cat-bricolage" />
                        )}
                        <span className="min-w-0 text-sm">
                          <span className="font-semibold text-ink">{k.title}</span>
                          <span className="block text-xs text-muted">{k.voices ? `Recommandé par ${k.voices} · ` : ""}{biblio ? "ouvre sa fiche pour l'ajouter" : "ajoute-y ta reco"}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(searching || suggestions.length > 0 || (asked && asked === title.trim() && !picked)) && (
              <div className="mt-2 rounded-xl border border-line bg-surface p-2" aria-live="polite">
                {searching && suggestions.length === 0 ? (
                  <p className="p-2 text-xs text-muted">Je cherche…</p>
                ) : suggestions.length === 0 ? (
                  <p className="p-2 text-xs text-muted">Rien trouvé sur internet : remplis la fiche toi-même, c’est très bien aussi.</p>
                ) : (
                  <>
                    <p className="px-2 pt-1 text-xs font-semibold text-muted">Trouvé sur internet, touche le bon :</p>
                    <ul className="mt-1 flex flex-col">
                      {suggestions.map((c) => (
                        <li key={c.ref}>
                          <button type="button" onClick={() => pick(c)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                            {c.image ? (
                              // eslint-disable-next-line @next/next/no-img-element -- a catalogue's thumbnail, shown while choosing
                              <img src={c.thumb ?? c.image} alt="" loading="lazy" referrerPolicy="no-referrer" className={`${thumbBox} shrink-0 rounded bg-surface-raised object-cover`} />
                            ) : (
                              <span className={`flex ${thumbBox} shrink-0 items-center justify-center rounded bg-surface-raised`}>
                                <ShelfIcon shelf={shelf} size={18} className="text-muted" />
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-ink">{c.title}</span>
                              <span className="block text-xs text-muted">{[c.creator, c.year].filter(Boolean).join(" · ") || " "}</span>
                              <span className="block text-[11px] text-muted opacity-75">{c.source}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>

          <input type="hidden" name="externalRef" value={picked?.ref ?? ""} />
          <input type="hidden" name="imageUrl" value={picked && keepImage ? (picked.image ?? "") : ""} />
          <input type="hidden" name="imageFallback" value={picked && keepImage ? (picked.imageFallback ?? "") : ""} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_8rem]">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="creator">{creatorLabel(shelf, scope)}</Label>
              <Input id="creator" name="creator" maxLength={300} value={creator} onChange={(e) => setCreator(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="year">Année</Label>
              <Input id="year" name="year" inputMode="numeric" pattern="\d{4}" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="link">Un lien (facultatif)</Label>
            <Input id="link" name="link" type="url" maxLength={2000} placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} />
            <p className="text-xs text-muted">La vidéo, le podcast, la bande-annonce, la fiche du jeu…</p>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-ink">L’image</span>
            {picked?.image && keepImage ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- the chosen catalogue picture, before it's saved */}
                <img src={picked.image} alt="L'image choisie" referrerPolicy="no-referrer" className="h-28 w-auto max-w-40 rounded-lg object-cover ring-1 ring-line" />
                <div className="flex flex-col items-start gap-1 text-sm">
                  <span className="text-muted">Trouvée sur {picked.source}.</span>
                  <button type="button" onClick={() => setKeepImage(false)} className="-my-1.5 py-1.5 text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink">
                    Mettre ma propre image
                  </button>
                </div>
              </div>
            ) : (
              <PhotoInput name="photo" label="Ajouter une image" />
            )}
          </div>

          {biblio && verbs ? (
            <>
              <fieldset>
                <legend className="text-sm font-medium text-ink">Où tu en es</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["lu", "en-cours", "a-lire"] as const).filter((st) => st !== "en-cours" || verbs.hasDoing).map((st) => (
                    <label key={st} className={`flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${status === st ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
                      <input type="radio" name="status" value={st} checked={status === st} onChange={() => setStatus(st)} className="sr-only" />
                      {st === "lu" ? verbs.done : st === "en-cours" ? verbs.doing : verbs.todo}
                    </label>
                  ))}
                  {lendable && (
                    <label className={`flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${status === null ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`}>
                      <input type="radio" name="status" value="" checked={status === null} onChange={() => setStatus(null)} className="sr-only" />
                      Je l’ai, c’est tout
                    </label>
                  )}
                </div>
              </fieldset>

              {status === "lu" && (
                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="finishedOn">{verbs.when}</Label>
                    <Input id="finishedOn" name="finishedOn" type="date" defaultValue={today} max={today} className="w-44" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-ink">Ta note (facultatif)</span>
                    <StarsInput value={rating} onChange={setRating} />
                  </div>
                </div>
              )}
              <input type="hidden" name="rating" value={rating ?? ""} />

              {lendable && (
                <div className="flex flex-col gap-2 rounded-xl border border-line p-4">
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
                    <input type="checkbox" name="owned" value="1" checked={owned || status === null} onChange={(e) => setOwned(e.target.checked)} className="h-5 w-5 accent-[var(--cat-bricolage)]" />
                    Je l’ai chez moi
                  </label>
                  {(owned || status === null) && (
                    <label className="ml-8 flex cursor-pointer items-start gap-3 text-sm text-ink">
                      <input type="checkbox" name="lend" value="1" checked={lend} onChange={(e) => setLend(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]" />
                      <span>
                        Je veux bien le prêter
                        <span className="block text-xs text-muted">Il rejoint la Prêtothèque, réservable comme le reste.</span>
                      </span>
                    </label>
                  )}
                </div>
              )}

              {status !== "a-lire" && (
                <div className="flex flex-col gap-2">
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
                    <input type="checkbox" name="recommend" value="1" checked={recommend} onChange={(e) => setRecommend(e.target.checked)} className="h-5 w-5 accent-[var(--cat-bricolage)]" />
                    Je le recommande
                  </label>
                  {recommend && (
                    <div className="ml-8 flex flex-col gap-1.5">
                      <Label htmlFor="note">Pourquoi ? (facultatif)</Label>
                      <Textarea id="note" name="note" maxLength={2000} placeholder="Deux mots suffisent : pour qui, quand, ce qui t'a plu…" />
                      <p className="text-xs text-muted">Il part dans les recos du club, avec ton mot.</p>
                    </div>
                  )}
                </div>
              )}

              {!recommend && (
                <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                  <input type="checkbox" name="discreet" value="1" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--cat-bricolage)]" />
                  <span>
                    Discret
                    <span className="block text-xs text-muted">Il reste dans ta bibliothèque, mais les autres ne le voient pas et il ne passe pas dans les actus.</span>
                  </span>
                </label>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="note">Pourquoi tu le recommandes ?</Label>
              <Textarea id="note" name="note" maxLength={2000} placeholder="Deux mots suffisent : pour qui, quand, ce qui t'a plu…" />
            </div>
          )}

          {state.status === "error" && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {state.message}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="accent" disabled={pending}>
              {pending ? "Ajout…" : biblio ? "Ajouter à ma bibliothèque" : "Ajouter aux recos"}
            </Button>
            <Link href={biblio ? "/bibliotheque" : "/recos"} className="text-sm font-medium text-muted hover:text-ink">
              {biblio ? "Revenir à ma bibliothèque" : "Revenir aux recos"}
            </Link>
          </div>
        </>
      )}
    </form>
  );
}
