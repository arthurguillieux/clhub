"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Bed, OfferForm, bedIcon, bedOrigin } from "../Sleep";
import { Window } from "../Window";
import { Opener, Pill, Row, first, rows, s, type P } from "./bits";

/** The night: what is asked first, then a line per place or piece of gear. */
export function Beds({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const bed = view.beds.find((b) => b.id === opened);
  const asked = view.beds.flatMap((b) => (b.mine ? b.requests.filter((r) => r.status === "asked").map((r) => ({ bed: b, ...r })) : []));
  const unsaid = view.following.find((f) => f.step === "sleep")?.people ?? [];
  const groups = [
    { title: "Sur place", beds: view.beds.filter((b) => !b.elsewhere && b.kind === "place") },
    { title: "Ailleurs", beds: view.beds.filter((b) => b.elsewhere && b.kind === "place") },
    { title: "Matériel", beds: view.beds.filter((b) => b.kind === "gear") },
  ].filter((g) => g.beds.length);
  return (
    <section className="flex flex-col gap-2.5">
      {asked.map((r) => (
        <button key={`${r.bed.id}-${r.guestId}`} type="button" aria-haspopup="dialog" onClick={() => setOpened(r.bed.id)} className="fete-line">
          <span aria-hidden="true">🙋</span>
          <span className="min-w-0 truncate">
            {`${first(r.name)} demande\u00a0: ${r.bed.label}`}
          </span>
          <strong className="flex-none">Répondre</strong>
          <span aria-hidden="true">›</span>
        </button>
      ))}
      {groups.map((g) => (
        <div key={g.title} className="flex flex-col gap-1.5">
          {groups.length > 1 && <h2 className="px-1 text-sm font-extrabold text-ink">{g.title}</h2>}
          <Card className={rows}>
            {g.beds.map((b) => {
              const there = b.requests.filter((r) => r.status === "accepted").map((r) => first(r.name));
              return (
                <Row
                  key={b.id}
                  lead={
                    <span aria-hidden="true" className="fete-icon">
                      {bedIcon(b)}
                    </span>
                  }
                  title={b.label}
                  sub={there.length ? there.join(", ") : bedOrigin(b, view.me?.guestId)}
                  end={b.left ? <Pill colour="var(--cat-festif)">{`${b.left} libre${s(b.left)}`}</Pill> : <Pill colour="var(--primary)">complet</Pill>}
                  onClick={() => setOpened(b.id)}
                />
              );
            })}
          </Card>
        </div>
      ))}
      {!groups.length && <p className="py-2 text-center text-sm text-muted">Dis ce qu&apos;il y a pour dormir (une chambre, le canapé, des duvets)&nbsp;: les invités demandent, tu acceptes.</p>}
      {unsaid.length > 0 && (
        <p className="px-1 text-sm text-muted">
          Pas encore dit où dormir&nbsp;: {unsaid.map((p) => first(p.name)).join(", ")}.
        </p>
      )}
      <Opener look="solid" icon="🛏️" title="＋ Proposer un couchage">
        {(close) => <OfferForm view={view} run={run} pending={pending} org onDone={close} />}
      </Opener>
      {bed && (
        <Window key={bed.id} title={bed.label} icon={bedIcon(bed)} onClose={() => setOpened(null)}>
          <Bed view={view} run={run} pending={pending} bed={bed} org />
        </Window>
      )}
    </section>
  );
}
