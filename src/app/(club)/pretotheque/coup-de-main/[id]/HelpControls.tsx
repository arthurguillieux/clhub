"use client";

import { useState, useTransition } from "react";
import { toast } from "@/core/ui/components/Toaster";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { closeHelpAction, deleteHelpAction, offerHandsAction, offerThingAction, pickOfferAction, withdrawOfferAction, type HelpActionResult } from "../actions";

const btn = "min-h-11 rounded-full px-4 text-sm font-semibold disabled:opacity-60";
const primary = `${btn} bg-primary text-primary-ink hover:opacity-90`;
const ghost = `${btn} border border-line text-ink hover:bg-surface`;
const input = "min-h-11 w-full rounded-md border border-line bg-ground px-3 text-sm text-ink";

function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<HelpActionResult>, done?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) {
        toast(r.message);
        done?.();
      } else setError(r.message);
    });
  return { pending, error, run };
}

const Err = ({ text }: { text: string | null }) =>
  text ? (
    <p role="alert" className="text-xs text-red-600 dark:text-red-400">
      {text}
    </p>
  ) : null;

/** « J'ai ça »: one of my Prêtothèque objects, one I have outside it, or one I can get from a friend or a parent. */
export function OfferThingForm({ requestId, helpItemId, thingName, myObjects, mine }: { requestId: string; helpItemId: string; thingName: string; myObjects: { id: string; name: string }[]; mine: { id: string; label: string } | null }) {
  const { pending, error, run } = useRun();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<string>(myObjects[0] ? `obj:${myObjects[0].id}` : "have");
  const [note, setNote] = useState("");

  if (mine) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold text-ink">✓ Tu as proposé : {mine.label}</span>
        <button type="button" disabled={pending} onClick={() => run(() => withdrawOfferAction(requestId, mine.id))} className="text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink disabled:opacity-60">
          Retirer ma proposition
        </button>
        <Err text={error} />
      </div>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={ghost}>
        J&apos;ai ça, ou je peux le trouver
      </button>
    );
  }
  return (
    <form
      className="flex flex-col gap-3 rounded-md border border-line-soft bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const obj = choice.startsWith("obj:") ? choice.slice(4) : null;
        run(() => offerThingAction(requestId, helpItemId, choice === "find" ? "find" : "have", obj, note), () => setOpen(false));
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-ink">{thingName}</legend>
        {myObjects.map((o) => (
          <label key={o.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
            <input type="radio" name={`how-${helpItemId}`} checked={choice === `obj:${o.id}`} onChange={() => setChoice(`obj:${o.id}`)} className="h-5 w-5 accent-[var(--cat-bricolage)]" />
            <span>
              Mon « {o.name} » <span className="text-muted">(dans la Prêtothèque : le prêt est réservé pour toi)</span>
            </span>
          </label>
        ))}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
          <input type="radio" name={`how-${helpItemId}`} checked={choice === "have"} onChange={() => setChoice("have")} className="h-5 w-5 accent-[var(--cat-bricolage)]" />
          Je l&apos;ai, sans l&apos;avoir dans la Prêtothèque
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
          <input type="radio" name={`how-${helpItemId}`} checked={choice === "find"} onChange={() => setChoice("find")} className="h-5 w-5 accent-[var(--cat-bricolage)]" />
          Je peux le trouver : un ami, un parent
        </label>
      </fieldset>
      <input aria-label="Un mot (facultatif)" placeholder="Un mot (facultatif) : « modèle 750 kg », « chez mon frère »…" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className={input} />
      <Err text={error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={primary}>
          {pending ? "Envoi…" : "Proposer ça"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={`${btn} text-muted hover:text-ink`}>
          Finalement non
        </button>
      </div>
    </form>
  );
}

/** « Je viens » for the people part. */
export function HandsForm({ requestId, mine }: { requestId: string; mine: { id: string } | null }) {
  const { pending, error, run } = useRun();
  const [note, setNote] = useState("");
  if (mine) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold text-ink">✓ Tu viens</span>
        <button type="button" disabled={pending} onClick={() => run(() => withdrawOfferAction(requestId, mine.id))} className="text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink disabled:opacity-60">
          Finalement je ne viens plus
        </button>
        <Err text={error} />
      </div>
    );
  }
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => offerHandsAction(requestId, note));
      }}
    >
      <input aria-label="Un mot (facultatif)" placeholder="Un mot (facultatif) : « plutôt l'après-midi »" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className={`${input} sm:w-72`} />
      <button type="submit" disabled={pending} className={primary}>
        {pending ? "Envoi…" : "Je viens"}
      </button>
      <Err text={error} />
    </form>
  );
}

/** The requester's pick among the offers on a thing. */
export function PickButton({ requestId, offerId, label }: { requestId: string; offerId: string; label: string }) {
  const { pending, error, run } = useRun();
  return (
    <span className="flex flex-col items-start gap-1">
      <button type="button" disabled={pending} onClick={() => run(() => pickOfferAction(requestId, offerId))} className="min-h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-ink hover:opacity-90 disabled:opacity-60">
        {pending ? "…" : label}
      </button>
      <Err text={error} />
    </span>
  );
}

/** « C'est bon, merci ! » */
export function CloseButton({ requestId }: { requestId: string }) {
  const { pending, error, run } = useRun();
  return (
    <div className="flex flex-col items-start gap-1">
      <button type="button" disabled={pending} onClick={() => run(() => closeHelpAction(requestId))} className={primary}>
        {pending ? "…" : "C'est bon, merci !"}
      </button>
      <p className="text-xs text-muted">Ça termine la demande et prévient ceux qui avaient proposé sans être choisis.</p>
      <Err text={error} />
    </div>
  );
}

/** The call itself, whether it's open or over. */
export function DeleteHelpButton({ requestId, title, ahead }: { requestId: string; title: string; ahead: boolean }) {
  return (
    <ConfirmDeleteButton
      triggerLabel="Supprimer la demande"
      question={`Supprimer « ${title} » et ses réponses ?${ahead ? " Les prêts réservés pour elle sont annulés, et ceux qui avaient répondu sont prévenus." : ""}`}
      confirmLabel="Supprimer la demande"
      keepLabel="Garder la demande"
      onConfirm={() => deleteHelpAction(requestId)}
    />
  );
}
