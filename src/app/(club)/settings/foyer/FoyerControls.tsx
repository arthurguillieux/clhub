"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/core/ui/components/Button";
import { ConfirmDeleteButton } from "@/core/ui/components/ConfirmDeleteButton";
import { acceptAction, dropAction, inviteAction, leaveAction, type FoyerState } from "./actions";

/** Choosing the member one lives with, and asking them. */
export function InviteForm({ members }: { members: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<FoyerState, FormData>(inviteAction, { status: "idle" });
  const [chosen, setChosen] = useState("");
  const name = members.find((m) => m.id === chosen)?.name ?? "";
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="foyer-member" className="text-sm font-medium text-ink">
        Tu vis avec…
      </label>
      <select id="foyer-member" name="member" value={chosen} onChange={(e) => setChosen(e.target.value)} className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm text-ink">
        <option value="">Choisis un membre</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
      <input type="hidden" name="name" value={name} />
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      <div>
        <Button type="submit" variant="accent" disabled={pending || !chosen}>
          {pending ? "Envoi…" : name ? `Proposer à ${name}` : "Proposer"}
        </Button>
      </div>
    </form>
  );
}

export function AnswerButtons({ inviteId, from }: { inviteId: string; from: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="accent" disabled={pending} onClick={() => start(() => acceptAction(inviteId))}>
        {pending ? "Un instant…" : `Oui, je vis avec ${from}`}
      </Button>
      <Button type="button" variant="ghost" disabled={pending} onClick={() => start(() => dropAction(inviteId))}>
        Non merci
      </Button>
    </div>
  );
}

export function CancelInviteButton({ inviteId, to }: { inviteId: string; to: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => dropAction(inviteId))} className="min-h-11 text-sm font-semibold text-muted hover:text-ink disabled:opacity-60">
      {pending ? "Annulation…" : `Annuler ma proposition à ${to}`}
    </button>
  );
}

export function LeaveButton({ others }: { others: string }) {
  return (
    <ConfirmDeleteButton
      triggerLabel="Quitter le foyer"
      question={`Ne plus vivre avec ${others} au CLHUB ? Vos bibliothèques et vos garages se séparent : chacun garde ce qu'il a lui-même ajouté.`}
      confirmLabel="Quitter le foyer"
      pendingLabel="Un instant…"
      onConfirm={() => leaveAction()}
    />
  );
}
