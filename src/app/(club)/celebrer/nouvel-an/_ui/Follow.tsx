"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { SectionTitle } from "@/core/ui/components/Heading";
import type { EditionView } from "@/modules/nouvel-an/data";
import { STEPS } from "@/modules/nouvel-an/domain/follow";
import { TextButton, type Run } from "./kit";
import { Avatar, dayTone, tone } from "./fete";

type P = { view: EditionView; run: Run; pending: boolean };
type Line = EditionView["following"][number];

const when = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

/** Where everyone stands, one gauge per step: open it for the names, remind one (of that step or of everything) or all. */
export function Follow({ view, run, pending }: P) {
  // A reminder to many never goes to whoever sends it.
  const me = view.me?.guestId;
  const missing = new Set(view.following.flatMap((f) => f.missing));
  const late = [...missing].filter((id) => id !== me).length;
  const several = new Set([...missing].filter((id) => view.following.filter((f) => f.missing.includes(id)).length > 1));
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>📊 Le suivi</SectionTitle>
      <p className="text-justify text-sm text-muted">Ce que chacun a rempli. Touche une jauge pour voir qui manque et lui envoyer un rappel par mail (les membres sont aussi prévenus dans le CLHUB). Après un rappel groupé, les organisateurs reçoivent la liste de ce qui est parti.</p>
      {view.following.map((f, n) => (
        <div key={f.step} style={tone(dayTone(n))} className="fete">
          <Gauge run={run} pending={pending} line={f} me={me} several={several} />
        </div>
      ))}
      {late > 0 && <Confirm label={`Rappeler tout ce qui manque (${late})`} confirm={`Oui, envoyer à ${late} personne${late > 1 ? "s" : ""}`} pending={pending} onConfirm={() => void run({ type: "nudge", step: "all", target: null })} />}
      {missing.size === 0 && <p className="text-sm font-semibold text-primary">Tout le monde a tout rempli ✓</p>}
    </section>
  );
}

function Gauge({ run, pending, line: f, me, several }: { run: Run; pending: boolean; line: Line; me?: string; several: Set<string> }) {
  const others = f.people.filter((p) => p.id !== me).length;
  const [open, setOpen] = useState(false);
  const label = STEPS.find((s) => s.id === f.step)!.label; // every step has its words
  const done = f.total - f.missing.length;
  return (
    <Card className="p-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full flex-col gap-2 text-left">
        <span className="flex w-full items-baseline justify-between gap-3">
          <span className="font-semibold text-ink">{label}</span>
          <span className="text-sm text-muted tabular-nums">
            {done} sur {f.total}
          </span>
        </span>
        <span className="block h-3 w-full overflow-hidden rounded-full bg-line">
          <span className="block h-full rounded-full bg-(--c) shadow-[0_0_10px_var(--c)]" style={{ width: `${f.total ? (done / f.total) * 100 : 0}%` }} />
        </span>
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-2">
          {f.people.length === 0 ? (
            <p className="text-sm text-muted">Il ne manque personne.</p>
          ) : (
            <>
              <ul className="divide-y divide-line-soft">
                {f.people.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
                    <span className="flex items-center gap-2 text-ink">
                      <Avatar name={p.name} />
                      {p.name}
                      {p.nudgedAt && <span className="text-muted"> · relancé·e le {when(p.nudgedAt)}</span>}
                    </span>
                    {p.id === me ? (
                      <span className="text-xs text-muted">c&apos;est toi</span>
                    ) : p.reachable ? (
                      <span className="flex flex-wrap gap-x-4">
                        <TextButton disabled={pending} onClick={() => void run({ type: "nudge", step: f.step, target: p.id })}>
                          Rappeler {p.name.split(" ")[0]}
                        </TextButton>
                        {several.has(p.id) && (
                          <TextButton disabled={pending} onClick={() => void run({ type: "nudge", step: "all", target: p.id })}>
                            Tout ce qui lui manque
                          </TextButton>
                        )}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">sans mail</span>
                    )}
                  </li>
                ))}
              </ul>
              {others > 0 && <Confirm label="Rappeler tous ceux-là" confirm={`Oui, envoyer à ${others} personne${others > 1 ? "s" : ""}`} pending={pending} onConfirm={() => void run({ type: "nudge", step: f.step, target: null })} />}
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/** Mails to many go in two taps. */
function Confirm({ label, confirm, pending, onConfirm }: { label: string; confirm: string; pending: boolean; onConfirm: () => void }) {
  const [asked, setAsked] = useState(false);
  if (!asked)
    return (
      <Button type="button" variant="ghost" className="self-start" disabled={pending} onClick={() => setAsked(true)}>
        {label}
      </Button>
    );
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        disabled={pending}
        onClick={() => {
          setAsked(false);
          onConfirm();
        }}
      >
        {confirm}
      </Button>
      <TextButton onClick={() => setAsked(false)}>Ne pas envoyer</TextButton>
    </div>
  );
}
