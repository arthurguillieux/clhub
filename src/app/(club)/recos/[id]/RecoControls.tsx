"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { BOOK_SHELF_IDS, shelfOf, type BookShelfId } from "@/modules/recos/domain/shelves";
import { Button } from "@/core/ui/components/Button";
import { Textarea } from "@/core/ui/components/Field";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { GENRES, genreName } from "@/modules/recos/domain/genres";
import { askToBorrowAction, commentAction, deleteCommentAction, deleteRecoAction, genresAction, moveShelfAction, removeVoiceAction, topAction, voiceAction, wishAction, type SmallState } from "../actions";

/** « Rayon : [BD ▾] »: a book in the wrong rayon, put right for everyone (and kept there by the next imports). */
export function MoveShelfButton({ recoId, from }: { recoId: string; from: BookShelfId }) {
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <label htmlFor="move-shelf" className="text-sm text-muted">
        {pending ? "Rangement…" : "Rayon :"}
      </label>
      <select
        id="move-shelf"
        value={from}
        disabled={pending}
        onChange={(e) => {
          const to = e.target.value as BookShelfId;
          start(async () => {
            const r = await moveShelfAction(recoId, to);
            setProblem(r.ok ? null : r.message);
          });
        }}
        className="min-h-11 rounded-md border border-line bg-surface px-2 text-sm font-semibold text-ink disabled:opacity-60"
      >
        {BOOK_SHELF_IDS.map((id) => (
          <option key={id} value={id}>
            {shelfOf(id).name}
          </option>
        ))}
      </select>
      {problem && (
        <span role="alert" className="text-sm text-red-600 dark:text-red-400">
          {problem}
        </span>
      )}
    </span>
  );
}

/**
 * A work's genres, as tags. Those who have it (or made the fiche) touch « Genres » to choose them,
 * several at once: each tap is saved at once.
 */
export function GenresEditor({ recoId, genres, editable }: { recoId: string; genres: string[]; editable: boolean }) {
  const [chosen, setChosen] = useState(genres);
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Saved one after the other: two quick taps sent side by side could land in the wrong order.
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const [waiting, setWaiting] = useState(0);
  const [saved, setSaved] = useState(false);
  if (!editable && chosen.length === 0) return null;
  const toggle = (id: string) => {
    const next = chosen.includes(id) ? chosen.filter((g) => g !== id) : [...chosen, id];
    setChosen(next);
    setWaiting((n) => n + 1);
    setSaved(false);
    saving.current = saving.current.then(async () => {
      const r = await genresAction(recoId, next).catch(() => ({ ok: false as const, message: "Pas enregistré : réessaie." }));
      setProblem(r.ok ? null : r.message);
      setWaiting((n) => n - 1);
      setSaved(r.ok);
    });
  };
  const tag = "inline-flex min-h-9 items-center rounded-full px-3 text-xs font-semibold";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Genres">
      {!open && chosen.map((id) => (
        <span key={id} className={`${tag} bg-cat-bricolage/15 text-ink`}>
          {genreName(id)}
        </span>
      ))}
      {open &&
        GENRES.map((g) => (
          <button key={g.id} type="button" aria-pressed={chosen.includes(g.id)} onClick={() => toggle(g.id)} className={`${tag} ${chosen.includes(g.id) ? "bg-cat-bricolage text-black" : "border border-line text-muted hover:text-ink"}`}>
            {g.name}
          </button>
        ))}
      {editable && (
        <button type="button" onClick={() => setOpen(!open)} className="inline-flex min-h-9 items-center px-1 text-xs font-semibold text-cat-bricolage hover:underline">
          {open ? "C'est bon" : chosen.length ? "Changer les genres" : "+ Ajouter des genres"}
        </button>
      )}
      <span role="status" className="text-xs text-muted">
        {waiting > 0 ? "Enregistrement…" : saved ? "Enregistré ✓" : ""}
      </span>
      {problem && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {problem}
        </span>
      )}
    </div>
  );
}

/** « Demander à Léa »: she hears that one would like to borrow it (she has it, without lending it in the Prêtothèque). */
export function AskButton({ recoId, ownerId, name }: { recoId: string; ownerId: string; name: string }) {
  const [state, setState] = useState<"idle" | "pending" | "done" | string>("idle");
  if (state === "done") return <span className="text-xs font-semibold text-muted">demandé à {name} ✓</span>;
  return (
    <>
      <button
        type="button"
        disabled={state === "pending"}
        onClick={async () => {
          setState("pending");
          const r = await askToBorrowAction(recoId, ownerId).catch(() => ({ ok: false as const, message: "Pas envoyé : réessaie." }));
          setState(r.ok ? "done" : r.message);
        }}
        className="inline-flex min-h-9 items-center text-xs font-semibold text-cat-bricolage hover:underline disabled:opacity-60"
      >
        Demander à {name}
      </button>
      {state !== "idle" && state !== "pending" && (
        <span role="alert" className="ml-1 text-xs text-red-600 dark:text-red-400">
          {state}
        </span>
      )}
    </>
  );
}

/** « Je le note » : on one's list, or off it. */
export function WishButton({ recoId, wished, word }: { recoId: string; wished: boolean; word: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={wished}
      disabled={pending}
      onClick={() => start(() => wishAction(recoId, !wished))}
      className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
        wished ? "bg-cat-bricolage text-black" : "border border-line text-ink hover:bg-surface"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true">
        <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
      </svg>
      {wished ? `Dans ma liste ${word}` : "Je le note"}
    </button>
  );
}

/** « Moi aussi je recommande », with a word — or one's own word, changed, or taken back. */
export function VoicePanel({ recoId, mine, note, onlyVoice, first = false }: { recoId: string; mine: boolean; note: string | null; onlyVoice: boolean; first?: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<SmallState, FormData>(voiceAction.bind(null, recoId), { status: "idle" });
  const seen = useRef(state);
  useEffect(() => {
    if (state !== seen.current && state.status === "done") setOpen(false);
    seen.current = state;
  }, [state]);

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" variant={mine ? "ghost" : "accent"} onClick={() => setOpen(true)} className="min-h-11">
          {mine ? (note ? "Changer mon mot" : "Ajouter un mot") : first ? "Je le recommande" : "Moi aussi, je recommande"}
        </Button>
        {mine && (
          <ConfirmDeleteButton
            triggerLabel="Retirer ma reco"
            question={onlyVoice ? "Tu es seul·e à la recommander : elle quittera les recos (elle reste dans les bibliothèques)." : "Retirer ta reco ? Elle reste dans les recos pour les autres."}
            confirmLabel="Retirer ma reco"
            pendingLabel="Retrait…"
            onConfirm={() => removeVoiceAction(recoId)}
          />
        )}
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="voice-note" className="text-sm font-medium text-ink">
        {mine ? "Ton mot" : first ? "Pourquoi tu le recommandes ? (facultatif)" : "Pourquoi tu le recommandes aussi ? (facultatif)"}
      </label>
      <Textarea id="voice-note" name="note" maxLength={2000} defaultValue={note ?? ""} autoFocus />
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="accent" disabled={pending}>
          {pending ? "Enregistrement…" : mine ? "Enregistrer mon mot" : first ? "Je le recommande" : "Je le recommande aussi"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Laisser comme c’était
        </Button>
      </div>
    </form>
  );
}

export function CommentForm({ recoId }: { recoId: string }) {
  const [state, action, pending] = useActionState<SmallState, FormData>(commentAction.bind(null, recoId), { status: "idle" });
  const form = useRef<HTMLFormElement>(null);
  const seen = useRef(state);
  useEffect(() => {
    if (state !== seen.current && state.status === "done") form.current?.reset();
    seen.current = state;
  }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-2">
      <label htmlFor="comment" className="sr-only">
        Ton commentaire
      </label>
      <Textarea id="comment" name="body" required maxLength={2000} placeholder="Tu l'as vu, lu, écouté, joué ? Dis-le…" />
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Envoi…" : "Commenter"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteCommentButton({ commentId }: { commentId: string }) {
  return <ConfirmDeleteButton quiet question="Supprimer ce commentaire ?" confirmLabel="Supprimer le commentaire" onConfirm={() => deleteCommentAction(commentId)} />;
}

export function DeleteRecoButton({ recoId, title }: { recoId: string; title: string }) {
  return <ConfirmDeleteButton question={`Supprimer « ${title} », toutes ses recos et ses commentaires ?`} confirmLabel="Supprimer la reco" onConfirm={() => deleteRecoAction(recoId)} />;
}

/**
 * « Dans mon top 3 » — one's three favourites of the shelf, unordered. A full shelf asks which one
 * makes room, naming them.
 */
export function TopButton({ recoId, inTop, shelfName, others }: { recoId: string; inTop: boolean; shelfName: string; others: { id: string; title: string }[] }) {
  const [pending, start] = useTransition();
  const [full, setFull] = useState(false);

  if (full) {
    return (
      <div role="group" aria-label={`Ton top 3 ${shelfName} est plein`} className="w-full rounded-xl border border-cat-bricolage/50 bg-cat-bricolage/10 p-3 text-sm">
        <p className="font-semibold text-ink">Ton top 3 {shelfName} est plein. Laquelle lui laisse sa place ?</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {others.map((o) => (
            <button
              key={o.id}
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await topAction(recoId, true, o.id);
                  setFull(false);
                })
              }
              className="min-h-10 rounded-md border border-line bg-surface px-3 text-left text-sm font-semibold text-ink hover:bg-surface-raised disabled:opacity-50"
            >
              Remplacer « {o.title} »
            </button>
          ))}
          <button type="button" disabled={pending} autoFocus onClick={() => setFull(false)} className="min-h-10 px-3 text-sm font-semibold text-muted hover:text-ink">
            Garder mon top comme il est
          </button>
        </div>
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={inTop}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await topAction(recoId, !inTop);
          if (result === "full") setFull(true);
        })
      }
      className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
        inTop ? "bg-cat-bricolage text-black" : "border border-line text-ink hover:bg-surface"
      }`}
    >
      <span aria-hidden="true">{inTop ? "★" : "☆"}</span>
      {inTop ? `Dans mon top 3 ${shelfName}` : `Mettre dans mon top 3 ${shelfName}`}
    </button>
  );
}
