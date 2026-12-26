"use client";

import { useState, useTransition } from "react";
import { toast } from "@/core/ui/components/Toaster";
import { answerProposalAction, borrowerAskDatesAction, ownerSetDatesAction } from "./actions";

const field = "min-h-11 rounded-md border border-line bg-ground px-3 text-sm text-ink";

/**
 * Changing the dates of a loan. The owner's change is final (the borrower is told); a borrower's is
 * a request once the owner has accepted (the loan keeps its dates meanwhile).
 */
export function DatesEditor({ bookingId, start, end, mode, trigger }: { bookingId: string; start: string; end: string; mode: "owner" | "borrower"; trigger: string }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(end);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-9 rounded-md border border-line px-3 text-xs font-semibold text-ink hover:bg-surface">
        {trigger}
      </button>
    );
  }
  return (
    <form
      className="flex basis-full flex-col gap-2 rounded-md border border-line-soft bg-surface p-3"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        startTransition(async () => {
          const r = await (mode === "owner" ? ownerSetDatesAction : borrowerAskDatesAction)(bookingId, from, to);
          if (r.ok) {
            toast(r.message);
            setOpen(false);
          } else setMessage({ ok: false, text: r.message });
        });
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink">
          Du
          <input type="date" required value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink">
          Au
          <input type="date" required value={to} min={from} onChange={(e) => setTo(e.target.value)} className={field} />
        </label>
      </div>
      <p className="text-xs text-muted">{mode === "owner" ? "Tu peux changer les dates autant de fois que tu veux : l'emprunteur est prévenu." : "Si le propriétaire a déjà accepté, il doit valider ce changement : ton prêt garde ses dates en attendant."}</p>
      {message && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {message.text}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink hover:opacity-90 disabled:opacity-60">
          {pending ? "Envoi…" : mode === "owner" ? "Enregistrer les dates" : "Envoyer la demande"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-md px-3 text-sm font-semibold text-muted hover:text-ink">
          Laisser comme avant
        </button>
      </div>
    </form>
  );
}

/** « Accepter » / « Refuser » the dates a borrower asked for. */
export function ProposalButtons({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const answer = (accept: boolean) =>
    startTransition(async () => {
      const r = await answerProposalAction(bookingId, accept);
      if (r.ok) toast(r.message);
      else setError(r.message);
    });
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => answer(true)} className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-ink hover:opacity-90 disabled:opacity-60">
          Accepter les nouvelles dates
        </button>
        <button type="button" disabled={pending} onClick={() => answer(false)} className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-60">
          Garder les dates actuelles
        </button>
      </div>
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
