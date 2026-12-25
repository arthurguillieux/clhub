"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrgParticipant } from "@/modules/santa/views";
import { santaOrgAction } from "../../actions";
import { AccountTie } from "../../AccountTie";

/** Who took part; a guest who turns out to be a member can still be tied to their account here. */
export function ArchiveParticipants({ code, participants, members }: { code: string; participants: OrgParticipant[]; members: { id: string; name: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const taken = new Set(participants.flatMap((p) => (p.memberId ? [p.memberId] : [])));
  const send = async (action: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const result = await santaOrgAction(code, action);
      if (!result.ok) setError(result.error);
      else router.refresh();
      return result.ok;
    } catch {
      setError("Pas de connexion — réessaie.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="santa-panel p-4">
      <p className="santa-label">Participants ({participants.length})</p>
      <ul className="mt-2 flex flex-col divide-y divide-[var(--s-line)]">
        {participants.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2">
            <div className="min-w-0">
              <p className="font-semibold">{p.name}</p>
              <p className="truncate text-xs text-[var(--s-muted)]">{p.isMember ? (p.accountName && p.accountName !== p.name ? `Membre du club : ${p.accountName}` : "Membre du club") : p.childId ? "Enfant du club" : "Invité·e"}</p>
            </div>
            <AccountTie p={p} members={members} taken={taken} busy={busy} send={send} />
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-2 text-sm text-[var(--s-red)]">
          {error}
        </p>
      )}
    </section>
  );
}
