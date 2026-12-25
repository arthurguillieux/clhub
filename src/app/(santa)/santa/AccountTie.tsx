"use client";

import { useState } from "react";
import type { OrgParticipant } from "@/modules/santa/views";
import { SantaDialog } from "./SantaDialog";

/**
 * Ties a guest to their club account (Marine is Kazya), or undoes it. The name the others know stays;
 * the member finds this Secret Santa in their own list. Asked once more, because the account then
 * opens the participant's page: their draw, their letter.
 */
export function AccountTie({
  p,
  members,
  taken,
  busy,
  send,
}: {
  p: OrgParticipant;
  members: { id: string; name: string }[];
  /** Accounts already taking part: they can't be tied twice. */
  taken: Set<string>;
  busy: boolean;
  send: (action: Record<string, unknown>) => Promise<boolean>;
}) {
  const [picking, setPicking] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [confirm, setConfirm] = useState<"link" | "unlink" | null>(null);
  const link = "-my-2 py-2 text-xs text-[var(--s-muted)] underline hover:text-[var(--s-ink)]";
  const chosen = members.find((m) => m.id === memberId);
  const candidates = members.filter((m) => !taken.has(m.id));

  // A child has no account to tie: their parents hold the page.
  if (p.childId) return null;
  return (
    <>
      {p.isMember ? (
        <button type="button" className={link} disabled={busy} onClick={() => setConfirm("unlink")}>
          Détacher du compte
        </button>
      ) : (
        !picking && (
          <button type="button" className={link} disabled={busy} onClick={() => setPicking(true)}>
            Associer à un compte
          </button>
        )
      )}
      {picking && (
        <span className="flex w-full flex-wrap gap-2 pt-1">
          <select value={memberId} onChange={(e) => setMemberId(e.target.value)} aria-label={`Compte du club de ${p.name}`} className="santa-field min-h-10 min-w-0 flex-1 px-3 text-sm [color-scheme:dark]">
            <option value="">Son compte du club…</option>
            {candidates.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <button type="button" className="santa-btn min-h-10 px-3 text-sm" disabled={busy || !memberId} onClick={() => setConfirm("link")}>
            Associer
          </button>
          <button type="button" className="santa-btn-ghost min-h-10 px-3 text-sm" onClick={() => setPicking(false)}>
            Annuler
          </button>
        </span>
      )}
      {confirm === "link" && chosen && (
        <SantaDialog
          title={`Associer ${p.name} au compte ${chosen.name} ?`}
          detail={`${chosen.name} retrouvera ce Secret Santa dans son compte et ouvrira la page de ${p.name} : son tirage, sa lettre, ses messages. Les autres continuent de voir « ${p.name} », et ses mails partiront à l'adresse du compte. Le tirage ne change pas.`}
          confirmLabel={`Associer au compte ${chosen.name}`}
          cancelLabel="Annuler"
          onConfirm={async () => {
            setConfirm(null);
            if (await send({ type: "linkMember", id: p.id, memberId })) {
              setPicking(false);
              setMemberId("");
            }
          }}
          onClose={() => setConfirm(null)}
        />
      )}
      {confirm === "unlink" && (
        <SantaDialog
          title={`Détacher ${p.name} du compte ${p.accountName ?? ""} ?`}
          detail={`${p.name} redevient un·e invité·e, à l'adresse de ce compte. Ce Secret Santa sort de la liste du compte ; le tirage et le lien perso ne changent pas.`}
          confirmLabel="Détacher du compte"
          cancelLabel="Garder le lien"
          onConfirm={() => {
            setConfirm(null);
            void send({ type: "unlinkMember", id: p.id });
          }}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
