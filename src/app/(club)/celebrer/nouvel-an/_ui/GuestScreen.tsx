"use client";

import { useEffect, useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import { centsForInput, euros } from "@/core/money";
import type { EditionView } from "@/modules/nouvel-an/data";
import { nightsOf } from "@/modules/nouvel-an/domain/plan";
import { nyeGuestAction, nyeOpened } from "../actions";
import { Attendance, Courses, MealsBoard } from "./Meals";
import { Sleep } from "./Sleep";
import { ShoppingLines, shoppingOf } from "./Menus";
import { Chip, Choice, ErrorLine, LastError, TextButton, useNye, type Run } from "./kit";
import { Avatar, Quick, tone } from "./fete";
import { Window } from "./Window";

/**
 * A guest's page (through their personal link, or a member's own page in the club), in the order
 * things happen: am I coming, what I owe, the programme, who does what, the lists, who's coming.
 */
export function GuestScreen({ token, initialView }: { token: string; initialView: EditionView }) {
  const { view, pending, error, clear, run } = useNye(initialView, (input) => nyeGuestAction(token, input));
  useEffect(() => {
    nyeOpened(token).catch(() => {}); // only a courtesy to the organizers
  }, [token]);
  const me = view.guests.find((g) => g.id === view.me?.guestId);
  const [chosen, setTab] = useState<GuestTab>("quand");
  if (!me) return null;
  const coming = me.answer !== "no";
  const brings = view.dishes.some((d) => !d.idea && d.guestId === me.id) || view.tasks.some((t) => t.guestIds.includes(me.id)) || view.lists.some((l) => l.items.some((i) => i.guestId === me.id));
  // Where one stands, tab by tab: the sheet is done when they all are.
  const done = {
    quand: me.answer === "no" || me.answer === "maybe" || (me.answer === "yes" && me.confirmed),
    quoi: brings || me.bringNothing,
    dodo: view.sleepSelf.includes(me.id) || view.beds.some((b) => b.myRequest === "asked" || b.myRequest === "accepted"),
  };
  const tabs: { id: GuestTab; label: string; icon: string; colour: string }[] = [
    { id: "quand", label: "Tu viens quand\u00a0?", icon: "📅", colour: "var(--cat-menage)" },
    ...(coming ? [{ id: "quoi" as const, label: "Tu ramènes quoi\u00a0?", icon: "🥗", colour: "var(--cat-bricolage)" }] : []),
    // Who answers for a bed finds it there, even without coming.
    ...(view.modules.includes("sleep") && (coming || view.beds.some((b) => b.mine)) ? [{ id: "dodo" as const, label: "Tu dors où\u00a0?", icon: "🛏️", colour: "var(--cat-festif)" }] : []),
  ];
  const tab = tabs.some((t) => t.id === chosen) ? chosen : "quand";
  const left = tabs.filter((t) => !done[t.id]).length;
  return (
    <LastError value={{ error, clear }}>
    <div className={`fete mt-2 flex flex-col sm:mt-5 sm:gap-7 ${tab === "quand" ? "fete-fill gap-[clamp(5px,calc(4svh-21px),14px)]" : "gap-6"}`} style={tone(tabs.find((t) => t.id === tab)!.colour)} aria-busy={pending}>
      <p className={`text-center text-[0.95rem] text-balance text-ink sm:-mb-5 sm:text-base ${tab === "quand" ? "" : "-mb-4"}`}>
        Salut <strong>{me.name.split(" ")[0]}</strong>,{" "}
        {!coming ? (
          "c'est noté, tu vas nous manquer."
        ) : left ? (
          <>
            on a <strong>{left > 1 ? `${left} questions` : "une question"}</strong> pour toi !
          </>
        ) : (
          "tout est rempli, ready to party\u00a0!\u00a0🎉"
        )}
      </p>
      {tabs.length > 1 && (
        <nav aria-label="Ma page" className="sticky top-0 z-10 -mx-1 grid auto-cols-fr grid-flow-col gap-1.5 bg-ground/95 px-1 backdrop-blur max-sm:pb-0.5 sm:gap-2 sm:py-2">
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className="fete-tile fete-tab" style={tone(t.colour)}>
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
          <Away view={view} run={run} pending={pending} />
          <Attendance view={view} run={run} />
          <WhoComes view={view} />
          {me.answer === "yes" && view.modules.includes("budget") && <MyPart view={view} run={run} pending={pending} />}
          {view.message && <p className="text-center text-sm whitespace-pre-wrap text-ink">« {view.message} »</p>}
        </>
      )}
      {tab === "quoi" && (
        <>
          {(!brings || me.bringNothing) && (
            <div className="flex justify-center">
              <Quick icon="🙈" on={me.bringNothing} disabled={pending} onClick={() => void run({ type: "bringNothing", on: !me.bringNothing })}>
                Je ramène rien
              </Quick>
            </div>
          )}
          <Diet view={view} run={run} pending={pending} />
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
    </LastError>
  );
}

type GuestTab = "quand" | "quoi" | "dodo";

/** The two answers of the few: not coming, not sure. Touched again, they are taken back. */
function Away({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.guests.find((g) => g.id === view.me?.guestId)!; // the page exists only for a guest
  // Taken back, what they had lit counts again.
  const before = me.confirmed && me.meals?.length !== 0 ? "yes" : "pending";
  const say = (a: "no" | "maybe") => void run({ type: "answer", answer: me.answer === a ? before : a });
  return (
    <div role="group" aria-label="Si tu n'es pas sûr de venir" className="flex flex-wrap justify-center gap-2 sm:-mb-3">
      <Quick icon="🙈" on={me.answer === "no"} disabled={pending} onClick={() => say("no")}>
        Je viens pas
      </Quick>
      <Quick icon="🙊" on={me.answer === "maybe"} disabled={pending} onClick={() => say("maybe")}>
        Je sais pas si je viens
      </Quick>
    </div>
  );
}

/** What they don't eat, for the menus: open only for those it concerns. */
function Diet({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.guests.find((g) => g.id === view.me?.guestId)!; // the page exists only for a guest
  const [diet, setDiet] = useState(me.diet);
  return (
    <details className="fete-block px-4">
      <summary className="flex min-h-13 cursor-pointer items-center gap-2.5">
        <span aria-hidden="true">🥜</span>
        <span className="flex-none">Un régime, une allergie&nbsp;?</span>
        {me.diet && <span className="min-w-0 truncate text-sm font-normal text-muted">{me.diet}</span>}
      </summary>
      <form
        className="flex flex-wrap items-end gap-2 pb-4"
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
    </details>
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
  const [open, setOpen] = useState(false);
  const acc = view.budget.accounts.find((a) => a.guestId === me.id);
  const lineLabel = new Map(view.budget.lines.map((l) => [l.key, l.label]));
  const mine = view.expenses.filter((x) => x.guestId === me.id);
  const placeKeys = new Set(view.budget.lines.filter((l) => l.split === "options").map((l) => l.key));
  const nights = nightsNote(view, me.days);
  // What the group owes them today, before the shopping they haven't done yet.
  const owedNow = acc ? Math.max(0, -(acc.balanceCents + acc.plannedCents)) : 0;
  const state = view.options.length > 0 && !me.optionId ? "choisis ton option" : !acc || acc.dueCents === 0 ? "bientôt" : acc.balanceCents > 0 ? (me.paidDeclared ? "payé, à vérifier" : euros(acc.balanceCents)) : owedNow > 0 ? `on te doit ${euros(owedNow)}` : acc.plannedCents > 0 ? "rien à verser" : "réglé ✓";
  return (
    <section style={tone("var(--cat-jeux)")}>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="fete-line">
        <span aria-hidden="true">💶</span>
        Ta participation
        <strong>{state}</strong>
        <span aria-hidden="true">›</span>
      </button>
      {open && (
      <Window title="Ta participation" icon="💶" onClose={() => setOpen(false)}>
      <div className="flex flex-col gap-4">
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
            {nights && <span>Prix pour tout le séjour. Tu y passes {nights} : tu paies en proportion.</span>}
          </label>
        )}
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
            {acc.balanceCents > 0 && view.paymentInfo && (
              <p className="rounded-2xl bg-ground p-3 text-sm whitespace-pre-wrap text-ink">
                <strong className="block">Comment payer</strong>
                {view.paymentInfo}
              </p>
            )}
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
      </div>
      </Window>
      )}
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
      className="grid grid-cols-2 gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "addExpense", label, cents: amount, lineKey: line || null, planned, ...(who ? { guestId } : {}) }, planned ? "C'est noté, et déjà retiré de ce qu'il reste à verser" : "Dépense notée : elle compte dans les parts")) {
          setLabel("");
          setAmount("");
        }
      }}
    >
      <div className="fete-seg col-span-2">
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
        <Select aria-label="Qui a payé" value={guestId} onChange={(e) => setGuestId(e.target.value)} className="col-span-2" required>
          <option value="">{planned ? "Qui va payer ?" : "Qui a payé ?"}</option>
          {who.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      )}
      <Input aria-label="Ce que c'était" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={planned ? "Les courses du réveillon" : "Les courses du Drive"} className="col-span-2" maxLength={200} />
      <Input aria-label={planned ? "Montant de l'avance" : "Montant payé"} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="97,89 €" inputMode="decimal" />
      <Select aria-label="Pour quoi" value={line} onChange={(e) => setLine(e.target.value)}>
        <option value="">Pour quoi ?</option>
        {lines.map((l) => (
          <option key={l.key} value={l.key}>
            {l.label}
          </option>
        ))}
      </Select>
      <Button type="submit" className="col-span-2" disabled={pending || !label.trim() || !amount.trim() || (!!who && !guestId)}>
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
  // A list with nothing to get has nothing to say yet.
  const lists = view.lists.map((l) => ({ l, n: l.kind === "menus" ? shoppingOf(view, l).length : l.items.filter((it) => it.need.packs > 0).length })).filter((x) => x.n > 0);
  if (!lists.length) return null;
  return (
    <section>
      <SectionTitle>🛍️ Les listes</SectionTitle>
      <div className="mt-3 flex flex-col gap-3">
        {lists.map(({ l, n }) => (
          <details key={l.id} className="fete-block">
            <summary className="fete-head min-h-14 cursor-pointer justify-between font-extrabold text-ink">
              {l.name}
              <span className="text-sm font-normal text-muted">{articles(n)}</span>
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

/** Who comes, in one line: their badges; touched, their names. */
function WhoComes({ view }: { view: EditionView }) {
  const [open, setOpen] = useState(false);
  const coming = view.guests.filter((g) => g.answer === "yes");
  const maybe = view.guests.filter((g) => g.answer === "maybe");
  if (!coming.length && !maybe.length) return <p className="text-sm text-muted">Personne n&apos;a encore dit oui.</p>;
  return (
    <section>
      <button type="button" aria-haspopup="dialog" aria-label={`Qui vient : ${coming.length}${maybe.length ? `, peut-être : ${maybe.length}` : ""}`} onClick={() => setOpen(true)} className="flex min-h-9 w-full items-center gap-3 text-left text-sm font-extrabold text-ink sm:text-base">
        <span className="flex-none">Qui vient</span>
        <span className="fete-crew">
          {coming.slice(0, 8).map((g) => (
            <Avatar key={g.id} name={g.name} />
          ))}
        </span>
        <span className="ml-auto flex-none font-semibold text-muted">{coming.length} ›</span>
      </button>
      {open && (
        <Window title="Qui vient" icon="🎉" onClose={() => setOpen(false)}>
          {[
            { title: "", list: coming },
            { title: "Peut-être", list: maybe },
          ]
            .filter((x) => x.list.length)
            .map((x) => (
              <div key={x.title}>
                {x.title && <p className="mt-4 mb-1 text-sm font-semibold text-muted">{x.title}</p>}
                <ul className="flex flex-col gap-2">
                  {x.list.map((g) => (
                    <li key={g.id} className="flex items-center gap-3 text-ink">
                      <Avatar name={g.name} />
                      {g.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </Window>
      )}
    </section>
  );
}
