"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { PhotoInput } from "@/core/ui/components/PhotoInput";
import { toast } from "@/core/ui/components/Toaster";
import { eraseMuseumWordAction, museumWordsAction, relabelWorkAction, takeDownWorkAction, writeMuseumWordAction } from "../actions";
import type { WordUnder } from "../data/museum";
import { BY_MAX, HALLS, hallOf, openShows, placeFor, SOUVENIRS, TITLE_MAX, WORD_MAX, type Work } from "../domain/museum";

const parisDay = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const longDay = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const pictureOf = (id: string) => `/api/village/musee/${id}`;

/** What hangs in the museum, asked for when one comes near it. */
export function useMuseum(near: boolean) {
  const [works, setWorks] = useState<Work[] | null>(null);
  const reload = useCallback(
    () =>
      fetch("/api/village/musee", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<Work[]>) : Promise.reject(new Error(String(r.status)))))
        .then(setWorks),
    [],
  );
  useEffect(() => {
    if (near) reload().catch(() => {}); // the rooms stay as they were
  }, [near, reload]);
  return { works, reload };
}

const FIELD = "mt-1 min-h-11 w-full rounded-xl border border-line bg-surface-raised px-3 text-base text-ink placeholder:text-muted";

/** What is written on the plate: the same fields to hang a work and to correct it. */
function Fields({ work, place, today, day, setDay }: { work?: Work; place: string; today: string; day: string; setDay: (d: string) => void }) {
  const like = hallOf(place) ?? hallOf(SOUVENIRS)!;
  return (
    <>
      <label className="block text-sm font-semibold">
        Titre
        <input name="title" required maxLength={TITLE_MAX} defaultValue={work?.title} placeholder={like.title} className={FIELD} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Date
          <input name="day" type="date" required min="1900-01-01" max={today} value={day} onChange={(e) => setDay(e.target.value)} className={FIELD} />
        </label>
        <label className="block text-sm font-semibold">
          De qui ? <span className="font-normal text-muted">(facultatif)</span>
          <input name="by" maxLength={BY_MAX} defaultValue={work?.by ?? ""} placeholder={like.by} className={FIELD} />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Où l&apos;accrocher ?
        <select name="place" defaultValue={place} className={FIELD}>
          {HALLS.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
          {openShows(today).map((s) => (
            <option key={s.id} value={s.id}>
              Exposition « {s.name} »
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

/** The little sign of a hall. */
export function HallBody({ id, onHang }: { id: string; onHang: () => void }) {
  const hall = hallOf(id);
  if (!hall) return null;
  return (
    <div className="grid justify-items-start gap-4 px-6 pt-5 pb-6">
      <h2 className="pr-12 font-display text-xl font-extrabold">{hall.name}</h2>
      <p className="text-[15px] leading-relaxed">{hall.text}</p>
      <Button onClick={onHang}>{hall.hang}</Button>
    </div>
  );
}

/** Something more on the wall. */
export function HangBody({ place = SOUVENIRS, onHung }: { place?: string; onHung: (id: string) => Promise<void> }) {
  const hall = hallOf(place) ?? hallOf(SOUVENIRS)!;
  const [today] = useState(parisDay);
  const [day, setDay] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <h2 className="shrink-0 px-5 pt-4 pr-14 pb-3 font-display text-xl font-extrabold">{hall.hang}</h2>
      <form
        className="min-h-0 space-y-4 overflow-y-auto px-5 pb-6"
        onChange={(e) => {
          // The day a photograph was taken, when the phone tells.
          const file = e.target instanceof HTMLInputElement && e.target.type === "file" ? e.target.files?.[0] : null;
          if (file && day === today && file.lastModified < Date.now() - 86_400_000) setDay(new Date(file.lastModified).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }));
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setError(null);
          start(async () => {
            const answer = await fetch("/api/village/musee", { method: "POST", body: form })
              .then((r) => r.json() as Promise<{ id?: string; error?: string }>)
              .catch(() => ({ error: "L'envoi n'est pas passé. Réessaie." }) as { id?: string; error?: string });
            if (!answer.id) return setError(answer.error ?? "L'envoi n'est pas passé. Réessaie.");
            await onHung(answer.id);
          });
        }}
      >
        <p className="text-sm text-muted">{hall.id === "dessins" ? "Une photo du dessin, bien à plat, suffit." : "Elle aura son cadre, et sa plaque en dessous."}</p>
        <PhotoInput name="photo" required />
        <Fields place={place} today={today} day={day} setDay={setDay} />
        <p className="text-xs text-muted">Seuls les membres connectés la voient. S&apos;il y a du monde dessus, demande-leur avant (et aux parents, pour les enfants).</p>
        {error && (
          <p role="alert" className="text-sm font-semibold">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "On accroche…" : "Accrocher au mur"}
        </Button>
      </form>
    </>
  );
}

/** In front of a frame: the picture, its plate, and the words left under it. */
export function WorkBody({ work, onChanged, onGone }: { work: Work; onChanged: () => Promise<void>; onGone: () => Promise<void> }) {
  const [words, setWords] = useState<WordUnder[] | null>(null);
  const [text, setText] = useState("");
  const [rewriting, setRewriting] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState(work.day);
  const [pending, start] = useTransition();
  const big = useRef<HTMLDialogElement>(null);
  const load = useCallback(() => museumWordsAction(work.id).then(setWords, () => toast("Les mots n'ont pas pu être lus.")), [work.id]);
  useEffect(() => {
    void load();
  }, [load]);
  const reset = () => {
    setText("");
    setRewriting(null);
  };

  return (
    <div className="min-h-0 overflow-y-auto px-5 pt-14 pb-6 md:px-8">
      <button type="button" onClick={() => big.current?.showModal()} aria-label={`Voir « ${work.title} » en grand`} className="vg-work mx-auto block w-fit cursor-zoom-in">
        {/* eslint-disable-next-line @next/next/no-img-element -- a member-only picture, already sized */}
        <img src={pictureOf(work.id)} alt={work.title} style={{ aspectRatio: work.ratio }} className="max-h-[42dvh] w-auto max-w-full object-contain" />
      </button>
      <dialog ref={big} aria-label={work.title} onClick={() => big.current?.close()} className="vg-big-work">
        {/* eslint-disable-next-line @next/next/no-img-element -- the same one */}
        <img src={pictureOf(work.id)} alt={work.title} />
        <button type="button" aria-label="Fermer la photo" className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white">
          ✕
        </button>
      </dialog>

      <div className="vg-cartel mx-auto mt-6">
        <h2 className="font-display text-lg font-extrabold break-words">{work.title}</h2>
        {work.by && <p>{work.by}</p>}
        <p>{longDay(work.day)}</p>
        <p className="opacity-75">Accroché par {work.mine ? "toi" : work.hungBy}</p>
      </div>

      {work.removable && !editing && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {work.mine && (
            <Button variant="ghost" onClick={() => setEditing(true)}>
              Modifier
            </Button>
          )}
          <ConfirmDeleteButton
            quiet
            question="Décrocher ce cadre ? La photo et ses mots s'en vont."
            confirmLabel="Décrocher le cadre"
            triggerLabel="Décrocher"
            pendingLabel="On décroche…"
            onConfirm={async () => {
              if (!(await takeDownWorkAction(work.id))) return toast("Le cadre n'a pas pu être décroché. Réessaie.");
              await onGone();
            }}
          />
        </div>
      )}
      {editing && (
        <form
          className="mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const ok = await relabelWorkAction(work.id, { title: String(f.get("title")), by: String(f.get("by")), day: String(f.get("day")), place: String(f.get("place") ?? work.place) }).catch(() => false);
              if (!ok) return toast("Ça n'a pas pu être enregistré. Réessaie.");
              setEditing(false);
              await onChanged();
            });
          }}
        >
          <Fields work={work} place={placeFor(work.place, parisDay())} today={parisDay()} day={day} setDay={setDay} />
          <span className="flex gap-2">
            <Button type="submit" disabled={pending}>
              Enregistrer
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Annuler
            </Button>
          </span>
        </form>
      )}

      <ul className="mt-6 divide-y divide-line-soft">
        {words?.map((w) => (
          <li key={w.id} className="py-3">
            <p className="text-[15px] break-words whitespace-pre-line">{w.text}</p>
            <p className="mt-1 text-xs text-muted">{w.mine ? "Toi" : w.author}</p>
            {w.removable && (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {w.mine && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setRewriting(w.id);
                      setText(w.text);
                      document.getElementById("vg-museum-word")?.focus();
                    }}
                  >
                    Modifier
                  </Button>
                )}
                <ConfirmDeleteButton
                  quiet
                  question="Effacer ce mot ?"
                  confirmLabel="Effacer le mot"
                  triggerLabel="Effacer"
                  pendingLabel="On efface…"
                  onConfirm={async () => {
                    await eraseMuseumWordAction(w.id);
                    if (rewriting === w.id) reset();
                    await load();
                  }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          start(async () => {
            const ok = await writeMuseumWordAction(work.id, text, rewriting ?? undefined).catch(() => false);
            if (!ok) return toast("Le mot n'est pas passé. Réessaie.");
            reset();
            await load();
          });
        }}
      >
        <label htmlFor="vg-museum-word" className="block text-sm font-semibold">
          {rewriting ? "Modifier ton mot" : "Laisser un mot"}
        </label>
        <textarea id="vg-museum-word" rows={2} maxLength={WORD_MAX} value={text} onChange={(e) => setText(e.target.value)} className={`${FIELD} py-2`} />
        <span className="mt-2 flex justify-end gap-2">
          {rewriting && (
            <Button variant="ghost" onClick={reset}>
              Annuler
            </Button>
          )}
          <Button type="submit" disabled={pending || !text.trim()}>
            {rewriting ? "Enregistrer" : "Laisser le mot"}
          </Button>
        </span>
      </form>
    </div>
  );
}
