"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select } from "@/core/ui/components/Field";
import { centsForInput, euros } from "@/core/money";
import type { EditionView } from "@/modules/nouvel-an/data";
import type { Split } from "@/modules/nouvel-an/domain/plan";
import { waiting } from "@/modules/nouvel-an/domain/waiting";
import { ExpenseForm, ExpenseRow, nightsNote } from "../GuestScreen";
import { Window } from "../Window";
import { Avatar } from "../fete";
import { Remove, type Run } from "../kit";
import { Opener, Pill, Row, SPLIT_LABEL, field, first, rows, s, type P } from "./bits";

type Account = EditionView["budget"]["accounts"][number];
type Line = EditionView["budget"]["lines"][number];

/** The money: what came in, who still owes, and behind a line each, what it is made of. */
export function Budget({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const b = view.budget;
  const guests = new Map(view.guests.map((g) => [g.id, g]));
  const due = b.accounts.reduce((a, x) => a + x.dueCents, 0);
  const left = b.accounts.reduce((a, x) => a + Math.max(0, x.balanceCents), 0);
  const received = b.accounts.reduce((a, x) => a + x.receivedCents, 0);
  const account = b.accounts.find((a) => a.guestId === opened);
  return (
    <section className="flex flex-col gap-2.5">
      {waiting(view).paid.map((p) => (
        <button key={p.guestId} type="button" aria-haspopup="dialog" onClick={() => setOpened(p.guestId)} className="fete-line">
          <span aria-hidden="true">💶</span>
          <span className="min-w-0 truncate">{first(p.name)} dit avoir payé</span>
          <strong className="flex-none">Vérifier</strong>
          <span aria-hidden="true">›</span>
        </button>
      ))}
      <Card className="flex flex-col gap-2 p-4">
        <p className="flex items-baseline justify-between gap-3">
          <strong className="text-2xl text-ink tabular-nums">{euros(received)} reçus</strong>
          <span className="text-sm text-muted tabular-nums">{left > 0 ? `reste ${euros(left)}` : due > 0 ? "tout est réglé ✓" : ""}</span>
        </p>
        <span aria-hidden="true" className="block h-3 overflow-hidden rounded-full bg-line">
          <span className="block h-full rounded-full bg-(--c) shadow-[0_0_10px_var(--c)]" style={{ width: `${due ? ((due - left) / due) * 100 : 0}%` }} />
        </span>
        <p className="flex justify-between gap-3 text-sm text-muted tabular-nums">
          <span>Budget&nbsp;: {euros(b.totalCents)}</span>
          {b.accounts.length > 0 && <span>part moyenne&nbsp;: {euros(Math.round(due / b.accounts.length))}</span>}
        </p>
      </Card>
      {b.accounts.length > 0 ? (
        <Card className={rows}>
          {b.accounts.map((a) => {
            const g = guests.get(a.guestId);
            if (!g) return null;
            const it = standing(a, g.paidDeclared);
            const sub = [nightsNote(view, g.days), a.advancedCents ? `a avancé ${euros(a.advancedCents)}` : "", a.plannedCents ? `va avancer ${euros(a.plannedCents)}` : "", g.reminded && a.balanceCents > 0 ? "relancé·e" : ""].filter(Boolean).join(" · ");
            return <Row key={a.guestId} lead={<Avatar name={g.name} />} title={g.name} sub={sub || `part ${euros(a.dueCents)}`} end={<Pill colour={it.colour}>{it.words}</Pill>} onClick={() => setOpened(a.guestId)} />;
          })}
        </Card>
      ) : (
        <p className="py-1 text-center text-sm text-muted">Les parts apparaîtront quand des invités auront dit oui.</p>
      )}
      <Opener look="solid" icon="💶" title={view.requestSentAt ? "Relancer pour la participation" : "Demander la participation"}>
        <AskMoney view={view} run={run} pending={pending} />
      </Opener>
      <Opener icon="🧾" title="Les postes" end={`${b.lines.length ? `${b.lines.length} · ` : ""}${euros(b.totalCents)}`}>
        <Lines view={view} run={run} pending={pending} />
      </Opener>
      <Opener icon="🛏️" title="Les options" end={view.options.length ? `${view.options.length} prix` : "aucune"}>
        <Options view={view} run={run} pending={pending} />
      </Opener>
      <Opener icon="💳" title="Les dépenses avancées" end={view.expenses.length ? `${view.expenses.length} · ${euros(view.expenses.reduce((a, x) => a + x.cents, 0))}` : "aucune"}>
        {view.expenses.map((x) => (
          <div key={x.id} className="rounded-2xl bg-surface-raised p-3 text-sm">
            <ExpenseRow view={view} run={run} pending={pending} expense={x} who={guests.get(x.guestId)?.name ?? "?"} />
          </div>
        ))}
        <Opener look="solid" icon="💳" title="＋ Une dépense">
          <ExpenseForm view={view} run={run} pending={pending} who={view.guests.map((g) => ({ id: g.id, name: g.name }))} />
        </Opener>
      </Opener>
      {account && guests.get(account.guestId) && (
        <Window key={account.guestId} title={guests.get(account.guestId)!.name} icon="💶" onClose={() => setOpened(null)}>
          <Pay view={view} run={run} pending={pending} account={account} onDone={() => setOpened(null)} />
        </Window>
      )}
    </section>
  );
}

/** What is left between them and the group, before the shopping they haven't done yet. */
function standing(a: Account, declared: boolean): { words: string; colour: string } {
  const owed = Math.max(0, -(a.balanceCents + a.plannedCents));
  if (a.balanceCents > 0) return { words: declared ? "à vérifier" : `reste ${euros(a.balanceCents)}`, colour: "var(--cat-jeux)" };
  if (owed > 0) return { words: `à rendre ${euros(owed)}`, colour: "var(--cat-menage)" };
  return { words: a.plannedCents > 0 ? "rien à verser" : "réglé ✓", colour: "var(--primary)" };
}

function Pay({ view, run, pending, account: a, onDone }: P & { account: Account; onDone: () => void }) {
  const g = view.guests.find((x) => x.id === a.guestId)!; // the window exists only for a guest
  const [received, setReceived] = useState(centsForInput(a.receivedCents));
  const label = new Map(view.budget.lines.map((l) => [l.key, l.label]));
  const nights = nightsNote(view, g.days);
  const places = new Set(view.budget.lines.filter((l) => l.split === "options").map((l) => l.key));
  const line = (words: string, cents: number, minus = false) => (
    <li key={words} className="flex justify-between gap-3">
      <span className="text-muted">{words}</span>
      <span className="text-ink tabular-nums">
        {minus ? "− " : ""}
        {euros(cents)}
      </span>
    </li>
  );
  const it = standing(a, false);
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-1.5 text-sm">
        {Object.entries(a.parts).map(([key, c]) => line(`${label.get(key) ?? key}${nights && places.has(key) ? ` (${nights})` : ""}`, c))}
        {a.advancedCents > 0 && line("A avancé", a.advancedCents, true)}
        {a.plannedCents > 0 && line("Va avancer", a.plannedCents, true)}
        {a.receivedCents > 0 && line("Déjà reçu", a.receivedCents, true)}
      </ul>
      <p className="text-center text-xl font-extrabold text-ink first-letter:uppercase">{it.words}</p>
      {g.paidDeclared && a.balanceCents > 0 && <p className="text-center text-sm text-ink">{`${first(g.name)} dit avoir payé\u00a0: regarde si c'est bien arrivé.`}</p>}
      {a.balanceCents > 0 && (
        <Button
          type="button"
          disabled={pending}
          onClick={async () => {
            if (await run({ type: "received", guestId: g.id, cents: centsForInput(a.receivedCents + a.balanceCents) }, "Paiement noté")) onDone();
          }}
        >
          Tout reçu
        </Button>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ type: "received", guestId: g.id, cents: received }, "Paiement noté");
        }}
      >
        <label className={`${field} min-w-0 flex-1`}>
          Reçu en tout
          <Input aria-label={`Reçu de ${g.name}`} value={received} onChange={(e) => setReceived(e.target.value)} inputMode="decimal" />
        </label>
        <Button type="submit" variant="ghost" disabled={pending || received === centsForInput(a.receivedCents)}>
          Noter ce montant
        </Button>
      </form>
      {a.balanceCents > 0 && g.id !== view.me?.guestId && (
        <Button type="button" variant="ghost" disabled={pending || !view.paymentInfo} onClick={() => void run({ type: "payMails", kind: "reminder", guestId: g.id })}>
          🔔 Lui envoyer un rappel
        </Button>
      )}
    </div>
  );
}

/** The mails about the money, after saying who gets them. */
function AskMoney({ view, run, pending }: P) {
  const owing = view.budget.accounts.filter((a) => a.balanceCents > 0);
  const name = new Map(view.guests.map((g) => [g.id, g]));
  const late = owing.filter((a) => !name.get(a.guestId)?.paidDeclared);
  if (!view.paymentInfo) return <p className="text-sm text-ink">Écris d&apos;abord comment payer&nbsp;: la roue ⚙️ en haut, puis « Comment payer » (par exemple « Wero au 06… »).</p>;
  if (!owing.length) return <p className="text-sm text-ink">Personne n&apos;a rien à payer pour l&apos;instant.</p>;
  return (
    <>
      <p className="text-sm text-muted">Chacun reçoit sa part, comment payer ({view.paymentInfo}) et son lien pour dire « j&apos;ai payé ».</p>
      <p className="font-semibold text-ink">{owing.map((a) => `${first(name.get(a.guestId)?.name ?? "?")} (${euros(a.balanceCents)})`).join(", ")}</p>
      <Button type="button" variant={view.requestSentAt ? "ghost" : undefined} disabled={pending} onClick={() => void run({ type: "payMails", kind: "request" })}>
        {view.requestSentAt ? "Renvoyer la demande" : "Envoyer la demande"} ({owing.length})
      </Button>
      {view.requestSentAt && (
        <Button type="button" disabled={pending || !late.length} onClick={() => void run({ type: "payMails", kind: "reminder" })}>
          Relancer ceux qui n&apos;ont pas payé ({late.length})
        </Button>
      )}
    </>
  );
}

/** A line with money already spent: is that all of it, or does its estimate still stand? */
function MoreToBuy({ run, pending, line }: { run: Run; pending: boolean; line: Line }) {
  if (line.key === "other" || line.realCents === null) return null;
  return (
    <label className="flex min-h-11 items-center gap-2.5 text-sm text-ink">
      <input type="checkbox" checked={!!line.moreToBuy} disabled={pending} onChange={(e) => void run({ type: "moreToBuy", lineKey: line.key, on: e.target.checked }, e.target.checked ? "La prévision reste partagée" : "Seules les dépenses comptent")} className="h-5 w-5!" />
      encore des achats à venir
    </label>
  );
}

function Lines({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const line = view.budget.lines.find((l) => l.key === opened);
  const cost = line && view.costs.find((c) => `cost:${c.id}` === line.key);
  return (
    <>
      <Card className={rows}>
        {view.budget.lines.map((l) => (
          <Row
            key={l.key}
            title={l.label}
            sub={l.key === "other" ? "dépenses sans poste" : [l.key.startsWith("list:") ? "la liste" : "", SPLIT_LABEL[l.split], l.realCents !== null ? (l.moreToBuy || l.plannedCents > 0 ? `dont ${euros(l.realCents)} payés` : `payé, prévu ${euros(l.estimateCents)}`) : "", l.plannedCents > 0 ? `${euros(l.plannedCents)} à avancer` : ""].filter(Boolean).join(" · ")}
            end={<strong className="text-sm text-ink tabular-nums">{euros(l.amountCents)}</strong>}
            onClick={l.key.startsWith("cost:") || (l.key !== "other" && l.realCents !== null) ? () => setOpened(l.key) : undefined}
          />
        ))}
        <p className="flex justify-between px-3 py-3 font-extrabold text-ink">
          <span>Total</span>
          <span className="tabular-nums">{euros(view.budget.totalCents)}</span>
        </p>
      </Card>
      <p className="text-xs text-muted">Une dépense notée sur un poste remplace sa prévision{view.dishes.length > 0 ? ". Les ingrédients des plats comptent dans « Courses des repas »" : ""}.</p>
      <Opener look="solid" icon="🧾" title="＋ Un poste">
        {(close) => <CostForm run={run} pending={pending} onDone={close} />}
      </Opener>
      {line && (
        <Window key={line.key} title={line.label} icon="🧾" onClose={() => setOpened(null)}>
          <div className="flex flex-col gap-3">
            {line.realCents !== null && <p className="text-sm text-ink">Déjà payé&nbsp;: {euros(line.realCents)}</p>}
            <MoreToBuy run={run} pending={pending} line={line} />
            {cost && (
              <>
                <CostForm run={run} pending={pending} cost={cost} onDone={() => setOpened(null)} />
                <div>
                  <Remove label="Retirer le poste" confirmLabel={`Retirer « ${cost.label} »`} onConfirm={() => run({ type: "removeCost", id: cost.id })} />
                </div>
              </>
            )}
          </div>
        </Window>
      )}
    </>
  );
}

function CostForm({ run, pending, cost, onDone }: { run: Run; pending: boolean; cost?: EditionView["costs"][number]; onDone: () => void }) {
  const [f, setF] = useState({ label: cost?.label ?? "", cents: cost ? centsForInput(cost.cents) : "", split: cost?.split ?? ("equal" as Split) });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "cost", id: cost?.id ?? null, ...f }, cost ? "Poste enregistré" : "Poste ajouté")) onDone();
      }}
    >
      <label className={field}>
        C&apos;est quoi&nbsp;?
        <Input aria-label="Poste" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="La boulangerie…" maxLength={60} />
      </label>
      <label className={field}>
        Combien prévoir (€)
        <Input aria-label={cost ? `Prévision : ${cost.label}` : "Montant prévu"} value={f.cents} onChange={(e) => setF({ ...f, cents: e.target.value })} inputMode="decimal" placeholder="0,00" />
      </label>
      <label className={field}>
        Partagé
        <Select aria-label={cost ? `Partage : ${cost.label}` : "Partage"} value={f.split} onChange={(e) => setF({ ...f, split: e.target.value as Split })}>
          {(Object.keys(SPLIT_LABEL) as Split[]).map((x) => (
            <option key={x} value={x}>
              {SPLIT_LABEL[x]}
            </option>
          ))}
        </Select>
      </label>
      <Button type="submit" disabled={pending || !f.label.trim()}>
        {cost ? "Enregistrer le poste" : "Ajouter le poste"}
      </Button>
    </form>
  );
}

function Options({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const o = view.budget.options;
  const option = view.options.find((x) => x.id === opened);
  const picked = (id: string) => view.guests.filter((g) => g.answer === "yes" && g.optionId === id).length;
  return (
    <>
      <p className="text-sm text-muted">Des prix différents selon la place (chambre seule, partagée…). Ils paient le lieu.</p>
      {view.options.length > 0 && (
        <Card className={rows}>
          {view.options.map((x) => (
            <Row key={x.id} title={x.label} sub={picked(x.id) ? `choisie par ${picked(x.id)} personne${s(picked(x.id))}` : "pas encore choisie"} end={<strong className="text-sm text-ink tabular-nums">{euros(x.priceCents)}</strong>} onClick={() => setOpened(x.id)} />
          ))}
        </Card>
      )}
      {o && (
        <p className="text-sm text-ink">
          Les options rapportent {euros(o.collectedCents)} pour {euros(o.costCents)}
          {o.collectedCents < o.costCents ? ` : il manque ${euros(o.costCents - o.collectedCents)}.` : o.collectedCents > o.costCents ? ` : ${euros(o.collectedCents - o.costCents)} de trop.` : " : le compte est bon."}
        </p>
      )}
      <label className="flex min-h-11 items-center gap-2.5 text-sm font-semibold text-ink">
        <input type="checkbox" checked={view.placeByNights} disabled={pending} onChange={(e) => void run({ type: "placeByNights", on: e.target.checked }, e.target.checked ? "Le lieu se paie selon les nuits passées" : "Le lieu se paie au prix plein")} className="h-5 w-5!" />
        Payer le lieu selon les nuits passées
      </label>
      {view.placeByNights && <p className="text-sm text-muted">Le prix vaut pour tout le séjour&nbsp;: qui dort une nuit sur deux en paie la moitié.</p>}
      <Opener look="solid" icon="🛏️" title="＋ Une option">
        {(close) => <OptionForm run={run} pending={pending} onDone={close} />}
      </Opener>
      {option && (
        <Window key={option.id} title={option.label} icon="🛏️" onClose={() => setOpened(null)}>
          <div className="flex flex-col gap-3">
            <OptionForm run={run} pending={pending} option={option} onDone={() => setOpened(null)} />
            <div>
              <Remove label="Retirer l'option" confirmLabel={`Retirer « ${option.label} »`} onConfirm={() => run({ type: "removeOption", id: option.id })} />
            </div>
          </div>
        </Window>
      )}
    </>
  );
}

function OptionForm({ run, pending, option, onDone }: { run: Run; pending: boolean; option?: EditionView["options"][number]; onDone: () => void }) {
  const [f, setF] = useState({ label: option?.label ?? "", priceCents: option ? centsForInput(option.priceCents) : "" });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "option", id: option?.id ?? null, ...f }, option ? "Option enregistrée" : "Option ajoutée")) onDone();
      }}
    >
      <label className={field}>
        Son nom
        <Input aria-label="Nom de l'option" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Chambre double" maxLength={60} />
      </label>
      <label className={field}>
        Son prix par personne (€)
        <Input aria-label="Prix de l'option" value={f.priceCents} onChange={(e) => setF({ ...f, priceCents: e.target.value })} placeholder="76,00" inputMode="decimal" />
      </label>
      <Button type="submit" disabled={pending || !f.label.trim()}>
        {option ? "Enregistrer l'option" : "Ajouter l'option"}
      </Button>
    </form>
  );
}
