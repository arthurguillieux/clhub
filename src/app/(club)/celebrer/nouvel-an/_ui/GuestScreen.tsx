"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import { centsForInput, euros } from "@/core/money";
import type { EditionView } from "@/modules/nouvel-an/data";
import { nightsOf } from "@/modules/nouvel-an/domain/plan";
import { nyeGuestAction } from "../actions";
import { Attendance, Courses, MealsBoard } from "./Meals";
import { Sleep } from "./Sleep";
import { ShoppingLines, shoppingOf } from "./Menus";
import { ANSWERS, Chip, Choice, DayToggles, ErrorLine, TextButton, useNye, type Run } from "./kit";
import { Avatar, tone } from "./fete";

/**
 * A guest's page (through their personal link, or a member's own page in the club), in the order
 * things happen: am I coming, what I owe, the programme, who does what, the lists, who's coming.
 */
export function GuestScreen({ token, initialView }: { token: string; initialView: EditionView }) {
  const { view, pending, error, run } = useNye(initialView, (input) => nyeGuestAction(token, input));
  const me = view.guests.find((g) => g.id === view.me?.guestId);
  const [chosen, setTab] = useState<GuestTab>("quand");
  if (!me) return null;
  const coming = me.answer !== "no";
  // Where one stands, tab by tab: the sheet is done when they all are.
  const done = {
    quand: me.answer === "no" || (me.answer !== "pending" && me.confirmed),
    quoi: me.bringNothing || view.dishes.some((d) => !d.idea && d.guestId === me.id) || view.tasks.some((t) => t.guestIds.includes(me.id)) || view.lists.some((l) => l.items.some((i) => i.guestId === me.id)),
    dodo: view.sleepSelf.includes(me.id) || view.beds.some((b) => b.myRequest === "asked" || b.myRequest === "accepted"),
  };
  const tabs: { id: GuestTab; label: string; icon: string; colour: string }[] = [
    { id: "quand", label: "Je viens quand\u00a0?", icon: "📅", colour: "var(--cat-menage)" },
    ...(coming && (view.meals.length > 0 || view.modules.includes("lists") || view.modules.includes("missions")) ? [{ id: "quoi" as const, label: "Je ramène quoi\u00a0?", icon: "🥗", colour: "var(--cat-bricolage)" }] : []),
    // Who answers for a bed finds it there, even without coming.
    ...(view.modules.includes("sleep") && (coming || view.beds.some((b) => b.mine)) ? [{ id: "dodo" as const, label: "Je dors où\u00a0?", icon: "🛏️", colour: "var(--cat-festif)" }] : []),
  ];
  const tab = tabs.some((t) => t.id === chosen) ? chosen : "quand";
  const filled = tabs.filter((t) => done[t.id]).length;
  return (
    <div className="fete mt-5 flex flex-col gap-7" style={tone(tabs.find((t) => t.id === tab)!.colour)} aria-busy={pending}>
      {tabs.length > 1 && (
        <p className="-mb-5 text-sm text-muted">
          Ta fiche :{" "}
          <strong className="text-ink">
            {filled} sur {tabs.length}
          </strong>
          {filled === tabs.length ? " · tout est rempli, à la fête ! 🎉" : ""}
        </p>
      )}
      {tabs.length > 1 && (
        <nav aria-label="Ma page" className="sticky top-0 z-10 -mx-1 grid auto-cols-fr grid-flow-col gap-2 bg-ground/95 px-1 py-2 backdrop-blur">
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className="fete-tile" style={tone(t.colour)}>
              <span aria-hidden="true">{t.icon}</span>
              {t.label}
              <span className="text-[0.7rem] font-semibold text-muted">{done[t.id] ? "✓ c'est fait" : "à remplir"}</span>
            </button>
          ))}
        </nav>
      )}
      <ErrorLine error={error} />
      {tab === "quand" && (
        <>
          <MyAnswer view={view} run={run} pending={pending} />
          <Attendance view={view} run={run} pending={pending} />
          {coming && me.answer !== "pending" && (
            <div>
              {me.confirmed ? (
                <p className="text-sm font-semibold text-primary">Jours et repas confirmés ✓</p>
              ) : (
                <Button type="button" className="w-full text-base" disabled={pending} onClick={() => void run({ type: "confirm" }, "C'est confirmé")}>
                  Je confirme mes jours et mes repas ✨
                </Button>
              )}
            </div>
          )}
          {me.answer === "yes" && view.modules.includes("budget") && <MyPart view={view} run={run} pending={pending} />}
          <WhoComes view={view} />
        </>
      )}
      {tab === "quoi" && (
        <>
          {view.modules.includes("bring") && !view.dishes.some((d) => d.guestId === me.id) && (
            <label className="fete-tile flex-row! gap-3! text-base">
              <input type="checkbox" checked={me.bringNothing} disabled={pending} onChange={(e) => void run({ type: "bringNothing", on: e.target.checked })} />
              <span aria-hidden="true">🙈</span>
              Je ne ramène rien
            </label>
          )}
          {view.meals.length > 0 && (
            <section className="flex flex-col gap-3">
              <SectionTitle>Les repas</SectionTitle>
              {view.modules.includes("bring") && <p className="text-sm text-muted">Dis ce que tu apportes, ou propose une idée à qui voudra.</p>}
              <MealsBoard view={view} run={run} pending={pending} presence />
            </section>
          )}
          {view.modules.includes("missions") && <Missions view={view} run={run} pending={pending} />}
          {view.modules.includes("lists") && <Lists view={view} run={run} pending={pending} />}
          {view.meals.length > 0 && <Courses view={view} run={run} pending={pending} />}
        </>
      )}
      {tab === "dodo" && <Sleep view={view} run={run} pending={pending} />}
    </div>
  );
}

type GuestTab = "quand" | "quoi" | "dodo";

function MyAnswer({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.guests.find((g) => g.id === view.me?.guestId)!; // the page exists only for a guest
  const [diet, setDiet] = useState(me.diet);
  return (
    <section>
      <SectionTitle>Et toi ?</SectionTitle>
      <div className="mt-3 flex flex-col gap-4">
        <div role="group" aria-label="Ta réponse" className="grid grid-cols-3 gap-2">
          {ANSWERS.filter((a) => a.id !== "pending").map((a) => (
            <button key={a.id} type="button" disabled={pending} aria-pressed={me.answer === a.id} className="fete-tile" style={tone("var(--primary)")} onClick={() => void run({ type: "answer", answer: a.id }, a.id === "yes" ? "Super, à bientôt !" : "C'est noté")}>
              <span aria-hidden="true">{a.id === "yes" ? "🥳" : a.id === "maybe" ? "🤔" : "😢"}</span>
              {a.label}
            </button>
          ))}
        </div>
        {me.answer !== "no" && (
          <>
            {/* The meals say the days; without them, the days are ticked here. */}
            {!(view.modules.includes("presence") && view.meals.length > 0) && (view.days.length > 1 || !!me.openDays?.length) && (
              <div className="flex flex-col gap-1.5">
                <p className="text-sm text-muted">{view.days.length > 1 ? "Les jours où tu es là :" : "Tu es invité·e le :"}</p>
                <DayToggles days={view.days} value={me.days} disabled={pending} onChange={(days) => void run({ type: "answer", days })} />
              </div>
            )}
            {view.options.length > 0 && (
              <label className="flex flex-col gap-1.5 text-sm text-muted">
                Ton option
                <Select value={me.optionId ?? ""} disabled={pending} onChange={(e) => void run({ type: "answer", optionId: e.target.value || null })}>
                  <option value="">Choisis…</option>
                  {view.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label} · {euros(o.priceCents)}
                    </option>
                  ))}
                </Select>
                {nightsNote(view, me.days) && <span>Prix pour tout le séjour. Tu y passes {nightsNote(view, me.days)} : tu paies en proportion.</span>}
              </label>
            )}
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void run({ type: "answer", diet }, "C'est noté pour les menus");
              }}
            >
              <label className="flex min-w-56 flex-1 flex-col gap-1.5 text-sm text-muted">
                Régime, allergies, ce que tu ne manges pas
                <Input value={diet} onChange={(e) => setDiet(e.target.value)} maxLength={200} placeholder="Sans gluten, végétarien…" />
              </label>
              <Button type="submit" variant="ghost" disabled={pending || diet === me.diet}>
                Enregistrer
              </Button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}

/** « 1 nuit sur 2 », when the place is paid by the nights and someone isn't there for all of them. */
export function nightsNote(view: EditionView, days: string[] | null): string | null {
  if (!view.placeByNights) return null;
  const [mine, all] = [nightsOf({ days }, view.days), nightsOf({ days: null }, view.days)];
  return mine < all ? `${mine} nuit${mine > 1 ? "s" : ""} sur ${all}` : null;
}

function MyPart({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.guests.find((g) => g.id === view.me?.guestId)!; // shown for the guest only
  const acc = view.budget.accounts.find((a) => a.guestId === me.id);
  const lineLabel = new Map(view.budget.lines.map((l) => [l.key, l.label]));
  const mine = view.expenses.filter((x) => x.guestId === me.id);
  const placeKeys = new Set(view.budget.lines.filter((l) => l.split === "options").map((l) => l.key));
  const nights = nightsNote(view, me.days);
  // What the group owes them today, before the shopping they haven't done yet.
  const owedNow = acc ? Math.max(0, -(acc.balanceCents + acc.plannedCents)) : 0;
  return (
    <section>
      <SectionTitle>Ta participation</SectionTitle>
      <Card className="mt-3 flex flex-col gap-4 p-5">
        {!acc || acc.dueCents === 0 ? (
          <p className="text-sm text-muted">Le budget n&apos;est pas encore prêt : ta part s&apos;affichera ici.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-1 text-sm">
              {Object.entries(acc.parts).map(([key, c]) => (
                <li key={key} className="flex justify-between gap-3">
                  <span className="text-muted">
                    {lineLabel.get(key) ?? key}
                    {nights && placeKeys.has(key) ? ` (${nights})` : ""}
                  </span>
                  <span className="tabular-nums text-ink">{euros(c)}</span>
                </li>
              ))}
              <li className="mt-1 flex justify-between gap-3 border-t border-line-soft pt-2 font-semibold">
                <span>Ta part</span>
                <span className="tabular-nums">{euros(acc.dueCents)}</span>
              </li>
              {acc.advancedCents > 0 && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Ce que tu as avancé</span>
                  <span className="tabular-nums">− {euros(acc.advancedCents)}</span>
                </li>
              )}
              {acc.plannedCents > 0 && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Ce que tu vas avancer</span>
                  <span className="tabular-nums">− {euros(acc.plannedCents)}</span>
                </li>
              )}
              {acc.receivedCents > 0 && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Déjà reçu par les orgas</span>
                  <span className="tabular-nums">− {euros(acc.receivedCents)}</span>
                </li>
              )}
            </ul>
            <p className="font-display text-2xl font-extrabold text-ink">
              {acc.balanceCents > 0 ? `Reste à verser : ${euros(acc.balanceCents)}` : owedNow > 0 ? `On te doit ${euros(owedNow)}` : acc.plannedCents > 0 ? "Rien à verser" : "Tout est réglé ✓"}
            </p>
            {acc.plannedCents > 0 && acc.balanceCents < 0 && <p className="text-justify text-sm text-muted">Une fois tes achats faits, on te devra {euros(-acc.balanceCents)}.</p>}
            {acc.balanceCents > 0 && view.paymentInfo && <p className="text-sm whitespace-pre-wrap text-ink">💸 {view.paymentInfo}</p>}
            {acc.balanceCents > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                {me.paidDeclared ? (
                  <>
                    <span className="text-sm text-ink">✓ Tu as dit avoir payé : les orgas vont vérifier.</span>
                    <TextButton disabled={pending} onClick={() => void run({ type: "declarePaid", paid: false })}>
                      Finalement non
                    </TextButton>
                  </>
                ) : (
                  <Button type="button" disabled={pending} onClick={() => void run({ type: "declarePaid", paid: true }, "Merci ! Les orgas sont prévenus sur leur page")}>
                    J&apos;ai payé
                  </Button>
                )}
              </div>
            )}
          </>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer py-2 font-semibold text-ink">J&apos;ai avancé de l&apos;argent, ou je vais le faire…</summary>
          <div className="mt-2 flex flex-col gap-3">
            {mine.map((x) => (
              <ExpenseRow key={x.id} view={view} run={run} pending={pending} expense={x} />
            ))}
            <ExpenseForm view={view} run={run} pending={pending} />
          </div>
        </details>
      </Card>
    </section>
  );
}

/** One expense: announced, it waits for its real amount. */
export function ExpenseRow({ view, run, pending, expense: x, who }: { view: EditionView; run: Run; pending: boolean; expense: EditionView["expenses"][number]; who?: string }) {
  const [amount, setAmount] = useState<string | null>(null);
  const [fix, setFix] = useState<{ label: string; cents: string } | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span>
          {who && <span className="font-semibold text-ink">{who} · </span>}
          {x.label} <span className="text-muted">· {view.budget.lines.find((l) => l.key === x.lineKey)?.label ?? "autre"}</span> {x.planned && <Chip tone="warn">à payer</Chip>}
        </span>
        <span className="flex items-center gap-3">
          <span className="tabular-nums">{euros(x.cents)}</span>
          {x.planned && amount === null && (
            <TextButton disabled={pending} onClick={() => setAmount(centsForInput(x.cents))}>
              C&apos;est payé
            </TextButton>
          )}
          <TextButton onClick={() => setFix(fix ? null : { label: x.label, cents: centsForInput(x.cents) })}>{fix ? "Ne rien changer" : "Modifier"}</TextButton>
          <TextButton disabled={pending} onClick={() => void run({ type: "removeExpense", id: x.id })}>
            Retirer
          </TextButton>
        </span>
      </div>
      {fix && (
        <form
          aria-label={`Modifier la dépense : ${x.label}`}
          className="flex flex-wrap items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run({ type: "editExpense", id: x.id, label: fix.label, cents: fix.cents }, "Dépense enregistrée")) setFix(null);
          }}
        >
          <Input aria-label="Ce que c'était" value={fix.label} onChange={(e) => setFix({ ...fix, label: e.target.value })} className="min-w-40 flex-1" />
          <Input aria-label={`Montant : ${x.label}`} value={fix.cents} onChange={(e) => setFix({ ...fix, cents: e.target.value })} inputMode="decimal" className="w-28!" />
          <Button type="submit" variant="ghost" disabled={pending || !fix.label.trim() || !fix.cents.trim()}>
            Enregistrer la dépense
          </Button>
        </form>
      )}
      {amount !== null && x.planned && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run({ type: "expenseSpent", id: x.id, cents: amount }, "C'est noté : les parts suivent le montant payé");
          }}
        >
          <Input aria-label={`Montant exact : ${x.label}`} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="w-28!" />
          <Button type="submit" disabled={pending || !amount.trim()}>
            Noter le montant payé
          </Button>
          <TextButton onClick={() => setAmount(null)}>Pas encore</TextButton>
        </form>
      )}
    </div>
  );
}

/** Money advanced, or about to be: what, how much, for which line of the budget. An organizer also says who. */
export function ExpenseForm({ view, run, pending, who }: { view: EditionView; run: Run; pending: boolean; who?: { id: string; name: string }[] }) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [line, setLine] = useState("");
  const [guestId, setGuestId] = useState("");
  const [planned, setPlanned] = useState(false);
  const lines = view.budget.lines.filter((l) => l.key !== "other");
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "addExpense", label, cents: amount, lineKey: line || null, planned, ...(who ? { guestId } : {}) }, planned ? "C'est noté, et déjà retiré de ce qu'il reste à verser" : "Dépense notée : elle compte dans les parts")) {
          setLabel("");
          setAmount("");
        }
      }}
    >
      <div className="w-full">
        <Choice
          label="Déjà payé ou pas encore"
          value={planned ? "planned" : "paid"}
          options={[
            { id: "paid", label: "C'est déjà payé" },
            { id: "planned", label: who ? "Va l'avancer" : "Je vais l'avancer" },
          ]}
          onChange={(v) => setPlanned(v === "planned")}
        />
        {planned && <p className="mt-2 text-justify text-sm text-muted">Le montant prévu se retire tout de suite de ce qu&apos;il reste à verser. Après l&apos;achat, « C&apos;est payé » demande le montant exact.</p>}
      </div>
      {who && (
        <Select aria-label="Qui a payé" value={guestId} onChange={(e) => setGuestId(e.target.value)} className="w-40!" required>
          <option value="">{planned ? "Qui va payer ?" : "Qui a payé ?"}</option>
          {who.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      )}
      <Input aria-label="Ce que c'était" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={planned ? "Les courses du réveillon" : "Les courses du Drive"} className="min-w-40 flex-1" maxLength={200} />
      <Input aria-label={planned ? "Montant de l'avance" : "Montant payé"} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="97,89" inputMode="decimal" className="w-28!" />
      <Select aria-label="Pour quoi" value={line} onChange={(e) => setLine(e.target.value)} className="w-44!">
        <option value="">Pour quoi ?</option>
        {lines.map((l) => (
          <option key={l.key} value={l.key}>
            {l.label}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="ghost" disabled={pending || !label.trim() || !amount.trim() || (!!who && !guestId)}>
        {planned ? "Noter l'avance prévue" : "Noter la dépense"}
      </Button>
    </form>
  );
}

const STATUS = { todo: "À faire", doing: "En cours", done: "Fait" } as const;

function Missions({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.me?.guestId;
  const name = new Map(view.guests.map((g) => [g.id, g.name.split(" ")[0]]));
  const poles = [...new Set(view.tasks.map((t) => t.pole))];
  if (!poles.length) return null;
  return (
    <section>
      <SectionTitle>🎯 Qui fait quoi</SectionTitle>
      <p className="mt-1 text-sm text-muted">Une mission te tente ? « Je m&apos;en charge ».</p>
      <div className="mt-3 flex flex-col gap-3">
        {poles.map((p) => (
          <Card key={p} className="border-l-4 border-l-(--c) p-4">
            <p className="text-sm font-extrabold text-ink">{p}</p>
            <ul className="mt-2 divide-y divide-line-soft">
              {view.tasks
                .filter((t) => t.pole === p)
                .map((t) => {
                  const mine = !!me && t.guestIds.includes(me);
                  return (
                    <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="min-w-0">
                        <span className={`block text-sm font-semibold ${t.status === "done" ? "text-muted line-through" : "text-ink"}`}>{t.title}</span>
                        <span className="block text-xs text-muted">
                          {t.guestIds.length ? t.guestIds.map((id) => name.get(id)).join(", ") : "personne pour l'instant"}
                          {t.due ? ` · ${t.due}` : ""} · {STATUS[t.status]}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {mine && (
                          <Select aria-label={`Avancement : ${t.title}`} value={t.status} disabled={pending} onChange={(e) => void run({ type: "taskStatus", taskId: t.id, status: e.target.value })} className="w-32!">
                            {Object.entries(STATUS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </Select>
                        )}
                        <Button type="button" variant="ghost" disabled={pending} onClick={() => void run({ type: "takeTask", taskId: t.id, on: !mine }, mine ? "Tu n'es plus sur cette mission" : "Merci ! C'est noté")}>
                          {mine ? "Je me retire" : "Je m'en charge"}
                        </Button>
                      </span>
                    </li>
                  );
                })}
            </ul>
          </Card>
        ))}
      </div>
    </section>
  );
}

const articles = (n: number) => `${n} article${n > 1 ? "s" : ""}`;

function Lists({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.me?.guestId;
  const name = new Map(view.guests.map((g) => [g.id, g.name.split(" ")[0]]));
  if (!view.lists.length) return null;
  return (
    <section>
      <SectionTitle>🛍️ Les listes</SectionTitle>
      <p className="mt-1 text-sm text-muted">Calculées pour {view.headcount.people} personne{view.headcount.people > 1 ? "s" : ""}. Tu peux te proposer pour en ramener une partie.</p>
      <div className="mt-3 flex flex-col gap-3">
        {view.lists.map((l) => (
          <details key={l.id} className="fete-block">
            <summary className="fete-head min-h-14 cursor-pointer justify-between font-extrabold text-ink">
              {l.name}
              <span className="text-sm font-normal text-muted">{articles(l.kind === "menus" ? shoppingOf(view, l).length : l.items.filter((it) => it.need.packs > 0).length)}</span>
            </summary>
            {l.kind === "menus" && (
              <div className="border-t border-line-soft">
                <ShoppingLines view={view} run={run} pending={pending} lines={shoppingOf(view, l)} />
              </div>
            )}
            <ul className="divide-y divide-line-soft border-t border-line-soft">
              {l.items
                .filter((it) => !it.dishId && it.need.packs > 0)
                .map((it) => {
                  const mine = !!me && it.guestId === me;
                  return (
                    <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
                      <span className="min-w-0 text-sm">
                        <span className={`font-semibold ${it.bought ? "text-muted line-through" : "text-ink"}`}>{it.name}</span>{" "}
                        <span className="text-muted">
                          · {packs(it)}
                          {it.guestId && !mine ? ` · ${name.get(it.guestId) ?? "?"} s'en occupe` : ""}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {mine && (
                          <label className="flex items-center gap-1.5 text-sm">
                            <input type="checkbox" checked={it.bought} disabled={pending} onChange={(e) => void run({ type: "itemBought", itemId: it.id, bought: e.target.checked })} className="h-5 w-5!" />
                            acheté
                          </label>
                        )}
                        {(!it.guestId || mine) && (
                          <TextButton disabled={pending} onClick={() => void run({ type: "takeItem", itemId: it.id, on: !mine }, mine ? undefined : "Merci ! C'est noté")}>
                            {mine ? "Je laisse" : "Je m'en occupe"}
                          </TextButton>
                        )}
                      </span>
                    </li>
                  );
                })}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}

/** « 10 × canette 25 cl (lot de 20) », said simply. */
export function packs(it: EditionView["lists"][number]["items"][number]): string {
  const n = it.need.packs;
  if (it.perPack > 1) return `${n} lot${n > 1 ? "s" : ""} de ${it.perPack}${it.unit ? ` (${it.unit})` : ""}`;
  return `${n}${it.unit ? ` × ${it.unit}` : ""}`;
}

function WhoComes({ view }: { view: EditionView }) {
  const coming = view.guests.filter((g) => g.answer === "yes");
  const maybe = view.guests.filter((g) => g.answer === "maybe");
  return (
    <section>
      <SectionTitle>Qui vient</SectionTitle>
      {coming.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {coming.map((g) => (
            <Avatar key={g.id} name={g.name} />
          ))}
        </div>
      )}
      <p className="mt-2 text-sm text-ink">
        {coming.length ? coming.map((g) => g.name.split(" ")[0]).join(", ") : "Personne n'a encore dit oui."}
        {maybe.length ? <span className="text-muted"> · peut-être : {maybe.map((g) => g.name.split(" ")[0]).join(", ")}</span> : null}
      </p>
    </section>
  );
}
