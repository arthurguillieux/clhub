"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import { GroupLabel, SectionTitle } from "@/core/ui/components/Heading";
import { centsForInput, euros } from "@/core/money";
import type { DishRow, EditionView, FoodRow } from "@/modules/nouvel-an/data";
import { AISLES, DISH_CATEGORIES, KINDS, NEEDS, SUITS, isCooked, kindOf, sheetLine, type Kind, type Scope } from "@/modules/nouvel-an/domain/dish";
import { quantity } from "@/modules/nouvel-an/domain/menus";
import { daysOf } from "@/modules/nouvel-an/domain/plan";
import { LineEdit, ShoppingLines, shoppingOf } from "./Menus";
import { Remove, TextButton, UnsavedContext, dayLabel, useUnsaved, type Run } from "./kit";
import { Avatar, Block, DateBadge, dayTone, dishIcon, momentLook, tone } from "./fete";
import { Window } from "./Window";

type P = { view: EditionView; run: Run; pending: boolean };
type Meal = EditionView["meals"][number];

const first = (name: string) => name.split(" ")[0] ?? name;
const pill = (on: boolean) => `min-h-10 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary/15 text-ink" : "border-line text-muted"}`;

type Picked = { meals: Set<string>; alone: Set<string> };

/**
 * A guest touches the meals they're at: that says they come, and which days. A day with no meal for
 * them has its own « Je suis là ». Saved at each touch, however fast they come: the last one wins.
 * `guestId`: an organizer fills it in for someone.
 */
export function Attendance({ view, run, guestId }: Omit<P, "pending"> & { guestId?: string }) {
  const [draft, setDraft] = useState<Picked | null>(null);
  const [saved, setSaved] = useState(false);
  const queue = useRef<Picked | null>(null);
  const busy = useRef(false);
  const me = view.guests.find((g) => g.id === (guestId ?? view.me?.guestId));
  if (!me || me.answer === "no") return null;
  const byMeal = view.modules.includes("presence");
  const days = me.openDays?.length ? view.days.filter((d) => me.openDays!.includes(d)) : view.days;
  const invited = byMeal ? view.meals.filter((m) => days.includes(m.day) && me.invitedTo.includes(m.id)) : [];
  // Nothing is lit until it is said: by them, or by an organizer who filled their sheet in.
  const said = me.answer === "yes" || (me.answer === "pending" && me.confirmed);
  const mine = new Set(said ? daysOf({ days: me.days }, view.days) : []);
  const stored: Picked = {
    meals: new Set(invited.filter((m) => mine.has(m.day) && (!me.meals || me.meals.includes(m.id))).map((m) => m.id)),
    alone: new Set(days.filter((d) => mine.has(d) && !invited.some((m) => m.day === d))),
  };
  const picked = draft ?? stored;
  const daysIn = (p: Picked) => days.filter((d) => p.alone.has(d) || invited.some((m) => m.day === d && p.meals.has(m.id)));
  const save = async (next: Picked) => {
    setDraft(next);
    queue.current = next;
    if (busy.current) return;
    busy.current = true;
    let ok = true;
    while (ok && queue.current) {
      const p: Picked = queue.current;
      queue.current = null;
      const there = daysIn(p);
      // Nothing left: they haven't answered any more (« Je viens pas » is said apart).
      ok = await run({ type: "answer", ...(guestId ? { guestId } : {}), answer: there.length ? "yes" : "pending", ...(byMeal ? { meals: invited.filter((m) => p.meals.has(m.id)).map((m) => m.id) } : {}), ...(there.length ? { days: there } : {}) });
    }
    queue.current = null;
    busy.current = false;
    setDraft(null);
    setSaved(ok);
  };
  const flip = (set: Set<string>, ids: string[], on: boolean) => new Set(on ? [...set, ...ids] : [...set].filter((x) => !ids.includes(x)));
  const flipAlone = (d: string) => {
    const next = { ...picked, alone: flip(picked.alone, [d], !picked.alone.has(d)) };
    // The last day stays: not coming at all has its own button.
    if (daysIn(next).length) void save(next);
  };
  // Lit by someone else, or before meals were asked: theirs to say it's right.
  // Invited to a meal or two a day: their tiles share the whole width.
  const widest = Math.max(1, ...days.map((d) => invited.filter((m) => m.day === d).length));
  const toSay = !guestId && !draft && daysIn(stored).length > 0 && (me.answer === "pending" || !me.confirmed);
  return (
    <section className="fete-days flex flex-col gap-[clamp(5px,calc(3.4svh-17px),12px)] sm:gap-3" style={{ "--days": days.length } as CSSProperties}>
      <div className="flex flex-wrap items-center justify-center gap-x-2 leading-tight">
        <h2 className="text-[0.92rem] font-extrabold text-ink sm:text-base">
          Touche les {invited.length ? "repas" : "jours"} où {guestId ? `${first(me.name)} sera` : "tu seras"} là
          {!draft && !saved && <span aria-hidden="true"> 👇</span>}
        </h2>
        <p role="status" className="text-xs font-semibold text-primary">
          {draft ? "Enregistrement…" : saved ? "✓ Enregistré" : ""}
        </p>
      </div>
      {days.map((d) => {
        const meals = invited.filter((m) => m.day === d);
        const all = meals.map((m) => m.id);
        const on = meals.length ? all.some((id) => picked.meals.has(id)) : picked.alone.has(d);
        const full = all.every((id) => picked.meals.has(id));
        return (
          <div key={d} role="group" aria-label={dayLabel(d)} className="fete-block fete-day" style={tone(dayTone(view.days.indexOf(d)))}>
            <button type="button" aria-label={`Toute la journée : ${dayLabel(d)}`} className="rounded-[14px]" onClick={() => (meals.length ? void save({ ...picked, meals: flip(picked.meals, all, !full) }) : flipAlone(d))}>
              <DateBadge day={d} off={!on} />
            </button>
            <span className="sr-only">
              {dayLabel(d)} : {guestId ? (on ? "présent·e" : "absent·e") : on ? "tu es là" : "tu n'es pas là"}
            </span>
            <div className={`grid flex-1 gap-1.5 sm:gap-2 ${meals.length === 4 ? "grid-cols-4" : widest > 2 ? "grid-cols-3" : widest === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
              {meals.map((m) => {
                const look = momentLook(m.label);
                const lit = picked.meals.has(m.id);
                return (
                  <label key={m.id} className="fete-tile fete-check" style={tone(look.colour)}>
                    <input type="checkbox" checked={lit} onChange={() => void save({ ...picked, meals: flip(picked.meals, [m.id], !lit) })} />
                    <span aria-hidden="true">{look.icon}</span>
                    {m.label === "Petit déjeuner" ? (
                      <span>
                        Petit déj<span className="max-sm:sr-only">euner</span>
                        <span aria-hidden="true" className="sm:hidden">.</span>
                      </span>
                    ) : (
                      m.label
                    )}
                  </label>
                );
              })}
              {!meals.length && (
                <label className="fete-tile fete-check" style={tone(dayTone(view.days.indexOf(d)))}>
                  <input type="checkbox" checked={on} onChange={() => flipAlone(d)} />
                  <span aria-hidden="true">🎉</span>
                  {guestId ? "Est là" : "Je suis là"}
                </label>
              )}
            </div>
          </div>
        );
      })}
      {toSay && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <p className="text-sm text-muted">C&apos;est déjà allumé pour toi : corrige, ou</p>
          <Button type="button" onClick={() => void save(stored)}>
            C&apos;est bon comme ça
          </Button>
        </div>
      )}
    </section>
  );
}

/**
 * Meal by meal, what's on the table: who brings what, the ideas left for whoever wants them, each
 * dish with its sheet. `presence`: a guest's own page, with their meals only.
 */
export function MealsBoard({ view, run, pending, presence = false }: P & { presence?: boolean }) {
  // Everything starts folded, days and meals: one opens what one came for.
  const [opened, setOpened] = useState<Set<string>>(new Set());
  /** A day opens with all its meals open. */
  const withMeals = (day: string) => [day, ...view.meals.filter((m) => m.day === day).map((m) => m.id)];
  const me = view.guests.find((g) => g.id === view.me?.guestId);
  const byMeal = presence && view.modules.includes("presence");
  const mine = me ? daysOf({ days: me.days }, view.days) : view.days;
  const meals = view.meals.filter((m) => !presence || !me || (mine.includes(m.day) && (!byMeal || me.invitedTo.includes(m.id))));
  const attended = new Set(me?.meals ?? view.meals.map((m) => m.id));
  // A meal that has just been added shows itself: its day opens.
  const [known, setKnown] = useState(() => new Set(meals.map((m) => m.id)));
  const fresh = meals.filter((m) => !known.has(m.id));
  if (fresh.length) {
    setKnown(new Set([...known, ...fresh.map((m) => m.id)]));
    setOpened(new Set([...opened, ...fresh.flatMap((m) => withMeals(m.day))]));
  }
  if (!meals.length) return <p className="text-sm text-muted">Pas encore de repas au programme.</p>;
  const toKeep = view.dishes.filter((d) => !d.recipeId && !d.idea && isCooked(d)).length;
  const total = view.modules.includes("budget") ? view.dishes.reduce((a, d) => a + d.costCents, 0) : 0;
  const days = view.days.filter((d) => meals.some((m) => m.day === d));
  const everything = [...days, ...meals.map((m) => m.id)];
  const allOpen = everything.every((k) => opened.has(k));
  const flip = (id: string) => setOpened((now) => new Set(now.has(id) ? [...now].filter((x) => x !== id) : [...now, id]));
  return (
    <div className="fete flex flex-col gap-3">
      {meals.length > 1 && (
        <Button type="button" variant="ghost" className="self-end" onClick={() => setOpened(allOpen ? new Set() : new Set(everything))}>
          {allOpen ? "Tout replier" : "Tout déplier"}
        </Button>
      )}
      {total > 0 && <p className="text-sm font-semibold text-ink">Tous les repas : {euros(total)}</p>}
      {view.organizer && view.over && toKeep > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-ink">La fête est passée : ses plats peuvent rejoindre les recettes du club.</p>
          <Button type="button" disabled={pending} onClick={() => void run({ type: "keepRecipes" })}>
            Garder {toKeep > 1 ? `les ${toKeep} plats` : "le plat"} dans les recettes
          </Button>
        </Card>
      )}
      {days.map((day) => {
        const ofDay = meals.filter((m) => m.day === day);
        const plates = view.dishes.filter((d) => !d.idea && ofDay.some((m) => m.id === d.mealId)).length;
        return (
          <Block
            key={day}
            colour={dayTone(view.days.indexOf(day))}
            lead={<DateBadge day={day} />}
            title={dayLabel(day)}
            sub={`${ofDay.length} repas · ${plates ? `${plates} chose${plates > 1 ? "s" : ""} prévue${plates > 1 ? "s" : ""}` : "rien encore"}`}
            open={opened.has(day)}
            onFlip={() => setOpened(new Set(opened.has(day) ? [...opened].filter((x) => !withMeals(day).includes(x)) : [...opened, ...withMeals(day)]))}
          >
            {ofDay.map((m) => (
              <MealCard key={m.id} view={view} run={run} pending={pending} meal={m} here={!byMeal || attended.has(m.id)} open={opened.has(m.id)} onFlip={() => flip(m.id)} />
            ))}
          </Block>
        );
      })}
    </div>
  );
}

function MealCard({ view, run, pending, meal: m, here, open, onFlip }: P & { meal: Meal; here: boolean; open: boolean; onFlip: () => void }) {
  const look = momentLook(m.label);
  const dishes = view.dishes.filter((d) => d.mealId === m.id);
  const taken = dishes.filter((d) => !d.idea);
  const money = view.modules.includes("budget") ? dishes.reduce((a, d) => a + d.costCents, 0) : 0;
  return (
    <div className="fete-rail flex flex-col gap-2" style={tone(look.colour)}>
      <h3 className="font-extrabold text-ink">
        <button type="button" aria-expanded={open} onClick={onFlip} className="flex min-h-11 w-full items-center gap-2 text-left">
          <span aria-hidden="true">{look.icon}</span>
          <span>{m.label}</span>
          <span aria-hidden="true" className="text-muted">{open ? "▾" : "▸"}</span>
          <span aria-hidden="true" className="ml-auto text-xs font-normal text-muted">
            {m.diners} à table{money > 0 ? ` · ${euros(money)}` : ""}
          </span>
        </button>
      </h3>
      {!open && <p className="text-xs text-muted">{taken.length ? `Prévu : ${taken.map((d) => d.name).join(", ")}` : "Rien de prévu pour l'instant"}</p>}
      {open && <MealBody view={view} run={run} pending={pending} meal={m} here={here} />}
    </div>
  );
}

/** What's on a meal's table, and how to add to it. `here`: they are at that meal. */
export function MealBody({ view, run, pending, meal: m, here }: P & { meal: Meal; here: boolean }) {
  const [name, setName] = useState("");
  const [adding, setAdding] = useState<"idea" | "menu" | null>(null);
  /** The window of something new: for themselves, or (an organizer) in someone's name. */
  const [bringing, setBringing] = useState<"mine" | "other" | null>(null);
  const where = `${m.label}, ${dayLabel(m.day)}`;
  const me = view.me?.guestId;
  const dishes = view.dishes.filter((d) => d.mealId === m.id);
  const taken = dishes.filter((d) => !d.idea);
  const summary = [
    ...SUITS.slice(0, 2).map((s) => [s.label.toLowerCase(), taken.filter((d) => d.suits.includes(s.id)).length] as const),
    ...NEEDS.slice(0, 2).map((n) => [n.label.toLowerCase(), taken.filter((d) => d.needs.includes(n.id)).length] as const),
  ].filter(([, n]) => n > 0);
  const bring = view.modules.includes("bring");
  const add = async (menu: boolean) => {
    if (!(await run({ type: "addDish", mealId: m.id, name, idea: !menu, menu }))) return;
    setName("");
    setAdding(null);
  };
  return (
    <div className="flex flex-col gap-2">
      {summary.length > 0 && <p className="text-xs text-muted">{summary.map(([label, n]) => `${label} : ${n}`).join(" · ")}</p>}
      {m.diets.length > 0 && <p className="text-sm text-ink">À prendre en compte : {m.diets.join(" ; ")}</p>}
      {m.menu && <p className="text-sm whitespace-pre-wrap text-muted">{m.menu}</p>}
      {dishes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {dishes.map((d) => (
            <Dish key={d.id} view={view} run={run} pending={pending} dish={d} />
          ))}
        </ul>
      )}
      {(view.canMenus || (bring && here)) && (
        <>
          <div className="flex flex-wrap gap-2">
            {bring && me && (
              <Button type="button" aria-label={`J'apporte quelque chose : ${where}`} aria-haspopup="dialog" onClick={() => setBringing("mine")}>
                ＋ J&apos;apporte quelque chose
              </Button>
            )}
            {bring && view.organizer && (
              <Button type="button" variant="ghost" aria-label={`Pour quelqu'un : ${where}`} aria-haspopup="dialog" onClick={() => setBringing("other")}>
                👤 Pour quelqu&apos;un
              </Button>
            )}
            {bring && (
              <Button type="button" variant="ghost" aria-label={`Une idée : ${where}`} aria-expanded={adding === "idea"} onClick={() => setAdding(adding === "idea" ? null : "idea")}>
                💡 Une idée
              </Button>
            )}
            {view.canMenus && (
              <Button type="button" variant="ghost" aria-label={`Mettre un plat au menu : ${where}`} aria-expanded={adding === "menu"} onClick={() => setAdding(adding === "menu" ? null : "menu")}>
                📋 Au menu
              </Button>
            )}
          </div>
          {adding && (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void add(adding === "menu");
              }}
            >
              <Input autoFocus aria-label={`${adding === "idea" ? "Ton idée" : "Un plat"} pour : ${where}`} value={name} onChange={(e) => setName(e.target.value)} placeholder={adding === "idea" ? "Une bûche, un karaoké…" : "Une raclette, une salade de fruits…"} className="min-w-48 flex-1" maxLength={120} />
              <Button type="submit" disabled={pending || !name.trim()}>
                {adding === "idea" ? "Proposer une idée" : "Mettre au menu"}
              </Button>
            </form>
          )}
          {bringing && <Bringing view={view} run={run} pending={pending} mealId={m.id} who={bringing === "mine" ? { id: me ?? "", name: "" } : null} mine={bringing === "mine"} onClose={() => setBringing(null)} />}
        </>
      )}
    </div>
  );
}

/** Things brought or imagined, a line each; touched, its sheet opens. */
export function DishList({ view, run, pending, dishes }: P & { dishes: DishRow[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {dishes.map((d) => (
        <Dish key={d.id} view={view} run={run} pending={pending} dish={d} />
      ))}
    </ul>
  );
}

function Dish({ view, run, pending, dish: d }: P & { dish: DishRow }) {
  const [open, setOpen] = useState(false);
  const me = view.me?.guestId;
  const mine = !!me && d.guestId === me;
  const mayEdit = view.canMenus || mine;
  const who = d.idea ? "idée, à prendre" : d.guestId ? (mine ? "toi" : first(d.guestName ?? "?")) : "au menu";
  return (
    <li className={`rounded-2xl p-2.5 ${d.idea ? "border-2 border-dashed border-[color-mix(in_srgb,var(--cat-jeux)_60%,transparent)]" : "bg-surface-raised"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 min-w-0 flex-1 basis-44 items-center gap-2.5 text-left">
          <span aria-hidden="true" className="fete-icon">
            {d.idea && !d.kind ? "💡" : dishIcon(d)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink">{d.name}</span>
            <span className="block text-xs text-muted">
              {[who, ...sheetLine(d)].join(" · ")}
            </span>
          </span>
          {!d.idea && d.guestId && <Avatar name={d.guestName ?? "?"} label={mine ? "TOI" : undefined} />}
        </button>
        {d.idea && me && (
          <Button type="button" disabled={pending} className="ml-auto" style={tone("var(--cat-jeux)")} onClick={async () => (await run({ type: "takeDish", id: d.id, on: true })) && setOpen(true)}>
            Je m&apos;en charge
          </Button>
        )}
      </div>
      {open && (
        <Window title={d.name} icon={dishIcon(d)} onClose={() => setOpen(false)}>
          <Sheet view={view} run={run} pending={pending} dish={d} mayEdit={mayEdit} mine={mine} onDone={() => setOpen(false)} />
        </Window>
      )}
    </li>
  );
}

/**
 * Something new to bring: its window opens on a name and « what is it », and the sheet follows from
 * that. It exists from the first save (the main button, or going on to its ingredients).
 */
export function Bringing({ view, run, pending, mealId, who, mine, onClose }: P & { mealId: string; who: { id: string; name: string } | null; mine: boolean; onClose: () => void }) {
  const [guestId, setGuestId] = useState(who?.id ?? "");
  const [before] = useState(() => new Set(view.dishes.map((d) => d.id)));
  const [made, setMade] = useState(false);
  const dish = made ? (view.dishes.find((d) => !before.has(d.id) && d.mealId === mealId && !d.idea && d.guestId === guestId) ?? null) : null;
  const title = mine ? "J'apporte…" : who ? `${who.name} apporte…` : "Pour quelqu'un";
  return (
    <Window title={title} icon={dish ? dishIcon(dish) : "🎁"} onClose={onClose}>
      {!who && !dish && (
        <label className="mb-3 flex flex-col gap-1 text-sm text-muted">
          Au nom de qui ?
          <Select value={guestId} onChange={(e) => setGuestId(e.target.value)}>
            <option value="">Choisis…</option>
            {view.guests
              .filter((g) => g.answer !== "no")
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
          </Select>
        </label>
      )}
      <Sheet
        view={view}
        run={run}
        pending={pending}
        dish={dish}
        mayEdit
        mine={mine}
        onDone={onClose}
        create={{
          label: mine ? "J'apporte ça" : "Ajouter à son nom",
          ready: !!guestId,
          save: async ({ name, ...sheet }) => {
            const ok = await run({ type: "addDish", mealId, name, idea: false, ...(mine ? {} : { guestId }), sheet }, "C'est noté");
            if (ok) setMade(true);
            return ok;
          },
        }}
      />
    </Window>
  );
}

function Pills({ title, list, value, onChange }: { title: string; list: readonly { id: string; label: string }[]; value: string[]; onChange: (id: string) => void }) {
  if (!list.length) return null;
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-2">
      <p className="text-sm text-muted">{title}</p>
      <div className="flex flex-wrap gap-2">
        {list.map((x) => (
          <button key={x.id} type="button" aria-pressed={value.includes(x.id)} onClick={() => onChange(x.id)} className={pill(value.includes(x.id))}>
            {x.label}
          </button>
        ))}
      </div>
    </div>
  );
}

type Draft = { name: string; kind: Kind | ""; category: string; parts: number | null; needs: string[]; suits: string[]; amount: string; duration: string; note: string; steps: string };
const said = "flex flex-col gap-1 text-sm text-muted";

/** The sheet of what someone brings, in a window: a name, what it is, then only what that kind asks. */
function Sheet({ view, run, pending, dish: d, mayEdit, mine, onDone, create }: P & { dish: DishRow | null; mayEdit: boolean; mine: boolean; onDone: () => void; create?: { label: string; ready: boolean; save: (s: Draft) => Promise<boolean> } }) {
  if (d && !mayEdit)
    return (
      <div className="flex flex-col gap-2 text-sm">
        {sheetLine(d).length > 0 && <p className="text-ink">{sheetLine(d).join(" · ")}</p>}
        {SUITS.some((s) => d.suits.includes(s.id)) && <p className="text-muted">{SUITS.filter((s) => d.suits.includes(s.id)).map((s) => s.label).join(", ")}</p>}
        {d.note && <p className="text-ink">{d.note}</p>}
        {d.ingredients.length > 0 && <p className="text-muted">Ingrédients : {d.ingredients.map((i) => i.name).join(", ")}</p>}
        {d.steps && <p className="whitespace-pre-wrap text-ink">{d.steps}</p>}
        {!sheetLine(d).length && !d.suits.length && !d.note && !d.ingredients.length && !d.steps && <p className="text-muted">Rien de plus pour l&apos;instant.</p>}
        {d.idea && (
          <div>
            <Remove label="Retirer l'idée" confirmLabel={`Retirer « ${d.name} »`} onConfirm={() => void run({ type: "dropDish", id: d.id })} />
          </div>
        )}
      </div>
    );
  return <SheetForm view={view} run={run} pending={pending} dish={d} mine={mine} onDone={onDone} create={create} />;
}

function SheetForm({ view, run, pending, dish: d, mine, onDone, create }: P & { dish: DishRow | null; mine: boolean; onDone: () => void; create?: { label: string; ready: boolean; save: (s: Draft) => Promise<boolean> } }) {
  const saved = { name: d?.name ?? "", kind: d?.kind ?? ("" as const), category: d?.category ?? "", parts: d?.parts ? String(d.parts) : "", needs: d?.needs ?? [], suits: d?.suits ?? [], amount: d?.amount ?? "", duration: d?.duration ?? "", note: d?.note ?? "", steps: d?.steps ?? "" };
  const [f, setF] = useState<Omit<Draft, "parts"> & { parts: string }>(saved);
  const [step, setStep] = useState(0);
  const formId = useId();
  // What is typed in the other tabs (a new ingredient, a line being corrected, the price): this sheet's one button saves it too.
  const unsaved = useRef(new Map<string, (message?: string) => Promise<boolean>>());
  const [waiting, setWaiting] = useState(0);
  const register = useCallback((key: string, fn: ((message?: string) => Promise<boolean>) | null) => {
    if (fn) unsaved.current.set(key, fn);
    else unsaved.current.delete(key);
    setWaiting(unsaved.current.size);
  }, []);
  const saveAll = useRef<() => void>(() => undefined);
  const [shared] = useState(() => ({ register, saveAll: () => saveAll.current() }));
  const changed = JSON.stringify(f) !== JSON.stringify(saved);
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const kind = kindOf(f.kind);
  // Whatever already has ingredients, a recipe or a price keeps its tabs, even turned into something else.
  const cooked = f.kind === "dish" || (!!d && (isCooked(d) || d.priceCents !== null));
  const at = cooked ? step : 0;
  const full = !!f.name.trim() && (!!d || (!!f.kind && !!create?.ready));
  const save = async () => {
    const s: Draft = { ...f, parts: f.parts.trim() ? Math.min(500, Math.max(1, Math.round(Number(f.parts) || 1))) : null };
    if (!d) return create!.save(s);
    // The dish's own fields last: a price saved on its own carries the name it had.
    const steps = [...unsaved.current.values(), ...(changed ? [(message?: string) => run({ type: "sheet", id: d.id, ...s }, message)] : [])];
    for (const [i, step] of steps.entries()) if (!(await step(i === steps.length - 1 ? "Fiche enregistrée" : undefined))) return false;
    return true;
  };
  // Enter in a field of another tab does what the button does.
  useEffect(() => {
    saveAll.current = () => {
      if (full && !pending) void save();
    };
  });
  // Its ingredients need it to exist: going to them notes it down first.
  const go = async (i: number) => {
    if (i === 1 && !d && !(await save())) return;
    setStep(i);
  };

  return (
    <UnsavedContext.Provider value={shared}>
    <div className="flex flex-col gap-3">
      <label className={said}>
        C&apos;est quoi ?
        <Input form={formId} autoFocus={!d} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Un gratin, des chips, un jeu de cartes…" maxLength={120} />
      </label>
      <label className={said}>
        Plutôt…
        <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Kind | "" })}>
          <option value="">Choisis…</option>
          {KINDS.map((k) => (
            <option key={k.id} value={k.id}>
              {k.icon} {k.label}
            </option>
          ))}
        </Select>
      </label>
      {!kind && !cooked && <p className="py-1 text-center text-sm text-muted">La suite s&apos;adapte à ce que tu choisis.</p>}
      {cooked && (
        <div role="group" aria-label="La fiche" className="grid grid-cols-3 gap-2">
          {[f.kind === "dish" ? "1 · Le plat" : "1 · La fiche", "2 · Ingrédients", "3 · Recette"].map((label, i) => (
            <button key={label} type="button" aria-pressed={at === i} disabled={pending || (i === 1 && !full)} onClick={() => void go(i)} className={`min-h-11 rounded-full text-xs font-extrabold disabled:opacity-50 ${at === i ? "bg-(--c) text-ground" : "bg-surface-raised text-muted"}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      <form
        id={formId}
        className="contents"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!full || pending) return;
          const fresh = !d;
          if ((await save()) && (fresh || !cooked)) onDone();
        }}
      >
        {kind && at === 0 && (
          <>
            {kind.id === "dish" ? (
              <div className="grid grid-cols-2 gap-2">
                <label className={said}>
                  Moment
                  <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
                    <option value="">Choisis…</option>
                    {DISH_CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </label>
                <label className={said}>
                  Parts
                  <Input value={f.parts} onChange={(e) => setF({ ...f, parts: e.target.value })} inputMode="numeric" placeholder="8" />
                </label>
              </div>
            ) : (
              <div className={kind.id === "game" ? "grid grid-cols-2 gap-2" : "contents"}>
                <label className={said}>
                  {kind.amount}
                  <Input value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder={kind.amountHint} maxLength={60} />
                </label>
                {kind.id === "game" && (
                  <label className={said}>
                    Durée
                    <Input value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} placeholder="30 min" maxLength={60} />
                  </label>
                )}
              </div>
            )}
            <Pills title={kind.needsTitle} list={kind.needs} value={f.needs} onChange={(id) => setF({ ...f, needs: flip(f.needs, id) })} />
            <Pills title={kind.suitsTitle} list={kind.suits} value={f.suits} onChange={(id) => setF({ ...f, suits: kind.id === "drink" ? (f.suits.includes(id) ? [] : [id]) : flip(f.suits, id) })} />
            <label className={said}>
              Une précision
              <Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={200} placeholder={kind.noteHint} />
            </label>
          </>
        )}
        {at === 2 && (
          <label className={said}>
            La recette, si tu veux la partager
            <Textarea value={f.steps} onChange={(e) => setF({ ...f, steps: e.target.value })} maxLength={2000} placeholder="Les étapes…" />
          </label>
        )}
      </form>

      {/* Kept (hidden) on the other tabs: what is typed in it is not lost, and the one button still saves it. */}
      {cooked && d && (
        <div className={at === 1 ? "flex flex-col gap-3" : "hidden"}>
          <Ingredients view={view} run={run} pending={pending} dish={d} />
          {view.canMenus && view.modules.includes("budget") && <DishPrice run={run} pending={pending} dish={d} />}
        </div>
      )}
      {at === 2 &&
        d &&
        (d.recipeId ? (
          <Link href={`/recettes/${d.recipeId}`} className="text-sm font-semibold text-primary underline underline-offset-2">
            Dans les recettes du CLHUB ✓
          </Link>
        ) : (
          view.canKeep && (
            <div>
              <TextButton disabled={pending || changed} onClick={() => void run({ type: "dishToRecipes", id: d.id }, "Ajouté aux recettes du CLHUB")}>
                Ajouter aux recettes du CLHUB
              </TextButton>
            </div>
          )
        ))}

      <Button type="submit" form={formId} disabled={pending || !full || (!!d && !changed && !waiting)}>
        {d ? "Enregistrer la fiche" : create?.label}
      </Button>

      {d && !create && (
        <div className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-3">
          {view.organizer && (
            <Select aria-label={`Qui apporte : ${d.name}`} value={d.guestId ?? ""} disabled={pending} onChange={(e) => void run({ type: "takeDish", id: d.id, on: !!e.target.value, ...(e.target.value ? { guestId: e.target.value } : {}) })} className="w-52!">
              <option value="">Personne (une idée)</option>
              {view.guests
                .filter((g) => g.answer !== "no" || g.id === d.guestId)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
            </Select>
          )}
          {mine && (
            <TextButton disabled={pending} onClick={() => void run({ type: "takeDish", id: d.id, on: false })}>
              Le laisser à quelqu&apos;un
            </TextButton>
          )}
          <Remove label={cooked ? "Retirer le plat" : "Retirer"} confirmLabel={d.ingredients.length ? `Retirer « ${d.name} » et ses ingrédients` : `Retirer « ${d.name} »`} onConfirm={async () => (await run({ type: "dropDish", id: d.id })) && onDone()} />
        </div>
      )}
    </div>
    </UnsavedContext.Provider>
  );
}

const SCOPES: { id: Scope; label: string }[] = [
  { id: "dish", label: "Juste sur la fiche" },
  { id: "mine", label: "Sur mes courses" },
  { id: "common", label: "Sur les courses communes" },
];

function Ingredients({ view, run, pending, dish: d }: P & { dish: DishRow }) {
  // A dish of the organizers' menu is shopped for together, per person; someone's own is theirs.
  const onMenu = !d.guestId && !d.idea;
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("");
  const [rule, setRule] = useState<"fixed" | "person">(onMenu ? "person" : "fixed");
  const [scope, setScope] = useState<Scope>(onMenu ? "common" : "dish");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [priceFor, setPriceFor] = useState<"unit" | "total">("total");
  const [editing, setEditing] = useState<string | null>(null);
  const budget = view.modules.includes("budget");
  const add = async (message = "Ingrédient ajouté") => {
    if (!(await run({ type: "addFood", dishId: d.id, name, quantity: Number(qty.replace(",", ".")) || 1, unit, scope, category, price, rule, priceFor }, message))) return false;
    setName("");
    setQty("");
    setUnit("");
    setPrice("");
    return true;
  };
  // Typed but not added yet: the sheet's one button adds it too.
  useUnsaved("new-ingredient", !!(name.trim() || qty.trim() || unit.trim() || price.trim()), add);
  // Put them all on a list at once.
  const moveAll = async (to: Scope) => {
    for (const i of d.ingredients) if (i.scope !== to) await run({ type: "setFood", id: i.id, scope: to });
  };
  return (
    <div className="flex flex-col gap-2">
      {d.ingredients.length > 0 && (
        <ul className="divide-y divide-line-soft">
          {d.ingredients.map((i) => (
            <li key={i.id} className="flex flex-col gap-2 py-1.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-ink">
                  {i.name}{" "}
                  <span className="text-muted">
                    · {i.rule === "person" ? `${quantity(i.ratio, i.unit)} par personne, soit ${quantity(i.units, i.unit)}` : quantity(i.units, i.unit)}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <Select aria-label={`Où : ${i.name}`} value={i.scope} disabled={pending} onChange={(e) => void run({ type: "setFood", id: i.id, scope: e.target.value })} className="w-52!">
                    {SCOPES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                  <TextButton onClick={() => setEditing(editing === i.id ? null : i.id)}>Modifier</TextButton>
                  <Remove label="Retirer" confirmLabel={`Retirer « ${i.name} »`} onConfirm={() => void run({ type: "removeFood", id: i.id })} />
                </span>
              </div>
              {editing === i.id &&
                (view.canMenus ? (
                  <EditIngredient run={run} pending={pending} dishId={d.id} item={i} budget={budget} onDone={() => setEditing(null)} />
                ) : (
                  <LineEdit run={run} pending={pending} id={i.id} name={i.name} quantity={i.ratio} unit={i.unit} onDone={() => setEditing(null)} />
                ))}
            </li>
          ))}
        </ul>
      )}
      {d.ingredients.length > 1 && (
        <div className="flex flex-wrap gap-3">
          <TextButton disabled={pending} onClick={() => void moveAll("mine")}>
            Tout mettre sur mes courses
          </TextButton>
          <TextButton disabled={pending} onClick={() => void moveAll("common")}>
            Tout mettre sur les courses communes
          </TextButton>
        </div>
      )}
      <form
        aria-label={`Nouvel ingrédient : ${d.name}`}
        className="grid grid-cols-2 gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await add();
        }}
      >
        <Input aria-label="Ingrédient" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ingrédient" className="col-span-2" />
        <Input aria-label="Quantité" value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" placeholder="Quantité" />
        <Input aria-label="Unité" value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={30} placeholder="g, L, paquet…" />
        {view.canMenus && (
          <Select aria-label="Pour qui" value={rule} onChange={(e) => setRule(e.target.value as "fixed" | "person")} className="col-span-2">
            <option value="person">Cette quantité par personne</option>
            <option value="fixed">Cette quantité pour toute la table</option>
          </Select>
        )}
        <Select aria-label="Où l'ajouter" value={scope} onChange={(e) => setScope(e.target.value as Scope)} className="col-span-2">
          {SCOPES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
        {scope === "common" && (
          <>
            <Select aria-label="Rayon" value={category} onChange={(e) => setCategory(e.target.value)} className="col-span-2">
              <option value="">Rayon…</option>
              {AISLES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            {budget && (
              <>
                <Input aria-label="Prix (€)" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Prix (facultatif)" />
                <Select aria-label="Ce prix est" value={priceFor} onChange={(e) => setPriceFor(e.target.value as "unit" | "total")}>
                  <option value="total">pour le tout</option>
                  <option value="unit">{unit.trim() ? `par ${unit.trim()}` : "à l'unité"}</option>
                </Select>
              </>
            )}
          </>
        )}
        <Button type="submit" variant="ghost" className="col-span-2 justify-self-start" disabled={pending || !name.trim()}>
          Ajouter l&apos;ingrédient
        </Button>
      </form>
    </div>
  );
}

/** Correct a line in place (those who make the menus). */
function EditIngredient({ run, pending, dishId, item: i, budget, onDone }: { run: Run; pending: boolean; dishId: string; item: FoodRow; budget: boolean; onDone: () => void }) {
  const [name, setName] = useState(i.name);
  const [ratio, setRatio] = useState(String(i.ratio).replace(".", ","));
  const [unit, setUnit] = useState(i.unit);
  const savedPrice = i.priceCents === null ? "" : centsForInput(i.priceCents);
  const [price, setPrice] = useState(savedPrice);
  const save = async (message = "Ingrédient enregistré") => {
    if (!(await run({ type: "ingredient", id: i.id, dishId, name, rule: i.rule === "person" ? "person" : "fixed", ratio, unit, priceCents: price, priceFor: i.priceFor === "unit" ? "unit" : "total" }, message))) return false;
    onDone();
    return true;
  };
  const sheet = useUnsaved(`ingredient:${i.id}`, name !== i.name || ratio !== String(i.ratio).replace(".", ",") || unit !== i.unit || price !== savedPrice, save);
  return (
    <form
      aria-label={`Modifier ${i.name}`}
      className="grid grid-cols-2 gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (sheet) sheet.saveAll();
        else await save();
      }}
    >
      <Input aria-label={`Nom : ${i.name}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="col-span-2" />
      <Input aria-label={`Quantité : ${i.name}`} value={ratio} onChange={(e) => setRatio(e.target.value)} inputMode="decimal" />
      <Input aria-label={`Unité : ${i.name}`} value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={30} />
      {budget && i.scope === "common" && <Input aria-label={`Prix (€) : ${i.name}`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Prix" />}
      {!sheet && (
        <Button type="submit" variant="ghost" className="justify-self-start" disabled={pending || !name.trim() || !ratio.trim()}>
          Enregistrer l&apos;ingrédient
        </Button>
      )}
    </form>
  );
}

/** When the dish has one price (ordered from a caterer): it replaces its ingredients' in the budget. */
function DishPrice({ run, pending, dish: d }: { run: Run; pending: boolean; dish: DishRow }) {
  const saved = d.pricing === "dish" && d.priceCents !== null ? centsForInput(d.priceCents) : "";
  const [price, setPrice] = useState(saved);
  const save = (message = "Prix enregistré") => run({ type: "dish", id: d.id, mealId: d.mealId, name: d.name, pricing: price.trim() ? "dish" : "ingredient", priceCents: price, pricePerPerson: d.pricePerPerson }, message);
  const sheet = useUnsaved("price", price !== saved, save);
  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (sheet) sheet.saveAll();
        else void save();
      }}
    >
      <Input aria-label={`Prix du plat entier : ${d.name}`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Prix du plat entier" className="w-48!" />
      {!sheet && (
        <Button type="submit" variant="ghost" disabled={pending || price === saved}>
          Enregistrer le prix
        </Button>
      )}
      {d.costCents > 0 && <span className="text-sm text-muted">Au budget : {euros(d.costCents)}</span>}
    </form>
  );
}

// ───────── Each one's shopping ─────────

/** My own shopping, then the others' (unless they keep theirs to themselves). */
export function Courses({ view, run, pending }: P) {
  const me = view.me?.guestId;
  const others = view.courses.filter((c) => c.guestId !== me && c.items.length);
  const shared = view.modules.includes("lists") ? undefined : view.lists.find((l) => l.kind === "menus");
  const sharedLines = shared ? shoppingOf(view, shared) : [];
  return (
    <div className="fete flex flex-col gap-4">
      {sharedLines.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>🛒 Les courses communes</SectionTitle>
          <Card className="overflow-hidden border-l-4 border-l-primary">
            <ShoppingLines view={view} run={run} pending={pending} lines={sharedLines} />
          </Card>
        </section>
      )}
      {me && (
        <section className="flex flex-col gap-2">
          <SectionTitle>🧺 Mes courses</SectionTitle>
          <Card className="border-l-4 border-l-accent p-4">
            <MyShopping view={view} run={run} pending={pending} />
          </Card>
        </section>
      )}
      {others.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-ink">Les courses des autres ({others.length})</summary>
          <div className="flex flex-col gap-2">
            {others.map((c) => (
              <Card key={c.guestId} className="p-4">
                <GroupLabel>{first(c.name)}</GroupLabel>
                <ShoppingOf items={c.items} />
              </Card>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

type ShoppingItem = FoodRow & { dish: string };

function ShoppingLine({ item: i }: { item: ShoppingItem }) {
  return (
    <>
      <span className={i.bought ? "text-muted line-through" : "text-ink"}>{i.name}</span> <span className="text-muted">· {quantity(i.units, i.unit)}</span>
      {i.dish && <span className="text-xs text-muted"> · {i.dish}</span>}
    </>
  );
}

/** Someone else's shopping, to read. */
export function ShoppingOf({ items }: { items: ShoppingItem[] }) {
  return (
    <ul className="mt-1 flex flex-col gap-1 text-sm">
      {items.map((i) => (
        <li key={i.id}>
          <ShoppingLine item={i} />
        </li>
      ))}
    </ul>
  );
}

/** One's own shopping: ticked, corrected, added to. */
export function MyShopping({ view, run, pending }: P) {
  const own = view.courses.find((c) => c.guestId === view.me?.guestId);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      {own?.items.length ? (
        <ul className="divide-y divide-line-soft">
          {own.items.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
              <label className="flex min-h-10 items-center gap-2">
                <input type="checkbox" checked={i.bought} disabled={pending} onChange={(e) => void run({ type: "setFood", id: i.id, bought: e.target.checked })} />
                <span><ShoppingLine item={i} /></span>
              </label>
              <span className="flex flex-wrap items-center gap-3">
                <TextButton onClick={() => setEditing(editing === i.id ? null : i.id)}>{editing === i.id ? "Ne rien changer" : "Modifier"}</TextButton>
                <Remove label="Retirer" confirmLabel={`Retirer « ${i.name} »`} onConfirm={() => void run({ type: "removeFood", id: i.id })} />
              </span>
              {editing === i.id && (
                <div className="w-full">
                  <LineEdit run={run} pending={pending} id={i.id} name={i.name} quantity={i.ratio} unit={i.unit} onDone={() => setEditing(null)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Rien pour l&apos;instant. Les ingrédients d&apos;un plat peuvent arriver ici.</p>
      )}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "addFood", dishId: null, name, quantity: 1, unit: "", scope: "mine", category: "", price: "" })) setName("");
        }}
      >
        <Input aria-label="Ajouter à mes courses" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Du pain, des bougies…" className="min-w-40 flex-1" />
        <Button type="submit" variant="ghost" disabled={pending || !name.trim()}>
          Ajouter à mes courses
        </Button>
      </form>
      {!view.organizer && (
        <label className="flex min-h-10 items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={own?.hidden ?? false} disabled={pending} onChange={(e) => void run({ type: "coursesHidden", hidden: e.target.checked })} />
          Cachée pour les autres
        </label>
      )}
    </div>
  );
}
