"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import { GroupLabel, SectionTitle } from "@/core/ui/components/Heading";
import { centsForInput, euros } from "@/core/money";
import type { DishRow, EditionView, FoodRow } from "@/modules/nouvel-an/data";
import { AISLES, DISH_CATEGORIES, NEEDS, SUITS, type Scope } from "@/modules/nouvel-an/domain/dish";
import { quantity } from "@/modules/nouvel-an/domain/menus";
import { daysOf } from "@/modules/nouvel-an/domain/plan";
import { LineEdit, ShoppingLines, shoppingOf } from "./Menus";
import { Remove, TextButton, dayLabel, type Run } from "./kit";
import { Avatar, Block, DateBadge, Window, dayTone, dishIcon, momentLook, tone } from "./fete";

type P = { view: EditionView; run: Run; pending: boolean };
type Meal = EditionView["meals"][number];

const first = (name: string) => name.split(" ")[0] ?? name;
const pill = (on: boolean) => `min-h-10 rounded-full border-2 px-3 text-sm font-semibold ${on ? "border-primary bg-primary/15 text-ink" : "border-line text-muted"}`;

type Picked = { meals: Set<string>; alone: Set<string> };

/**
 * A guest touches the meals they're at: that says they come, and which days. A day with no meal for
 * them has its own « Je suis là ». Saved at each touch, however fast they come: the last one wins.
 */
export function Attendance({ view, run }: Omit<P, "pending">) {
  const [draft, setDraft] = useState<Picked | null>(null);
  const [saved, setSaved] = useState(false);
  const queue = useRef<Picked | null>(null);
  const busy = useRef(false);
  const me = view.guests.find((g) => g.id === view.me?.guestId);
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
      ok = await run({ type: "answer", answer: there.length ? "yes" : "pending", ...(byMeal ? { meals: invited.filter((m) => p.meals.has(m.id)).map((m) => m.id) } : {}), ...(there.length ? { days: there } : {}) });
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
  const toSay = !draft && daysIn(stored).length > 0 && (me.answer === "pending" || !me.confirmed);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-center text-base font-extrabold text-ink">{invited.length ? "Touche les repas où tu seras là" : "Touche les jours où tu seras là"} <span aria-hidden="true">👇</span></h2>
      {days.map((d) => {
        const meals = invited.filter((m) => m.day === d);
        const all = meals.map((m) => m.id);
        const on = meals.length ? all.some((id) => picked.meals.has(id)) : picked.alone.has(d);
        const full = all.every((id) => picked.meals.has(id));
        return (
          <div key={d} role="group" aria-label={dayLabel(d)} className="fete-block flex items-center gap-3 p-3" style={tone(dayTone(view.days.indexOf(d)))}>
            <button type="button" aria-label={`Toute la journée : ${dayLabel(d)}`} className="rounded-[14px]" onClick={() => (meals.length ? void save({ ...picked, meals: flip(picked.meals, all, !full) }) : flipAlone(d))}>
              <DateBadge day={d} off={!on} />
            </button>
            <span className="sr-only">
              {dayLabel(d)} : {on ? "tu es là" : "tu n'es pas là"}
            </span>
            <div className="grid flex-1 grid-cols-3 gap-2">
              {meals.map((m) => {
                const look = momentLook(m.label);
                const lit = picked.meals.has(m.id);
                return (
                  <label key={m.id} className="fete-tile fete-check" style={tone(look.colour)}>
                    <input type="checkbox" checked={lit} onChange={() => void save({ ...picked, meals: flip(picked.meals, [m.id], !lit) })} />
                    <span aria-hidden="true">{look.icon}</span>
                    {m.label}
                  </label>
                );
              })}
              {!meals.length && (
                <label className="fete-tile fete-check" style={tone(dayTone(view.days.indexOf(d)))}>
                  <input type="checkbox" checked={on} onChange={() => flipAlone(d)} />
                  <span aria-hidden="true">🎉</span>
                  Je suis là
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
      <p role="status" className="min-h-5 text-center text-sm font-semibold text-primary">
        {draft ? "Enregistrement…" : saved ? "✓ Enregistré" : ""}
      </p>
    </section>
  );
}

/**
 * Meal by meal, what's on the table: who brings what, the ideas left for whoever wants them, each
 * dish with its sheet. `presence`: a guest's own page, with their meals only.
 */
export function MealsBoard({ view, run, pending, presence = false, manage, meId }: P & { presence?: boolean; manage?: (meal: Meal) => ReactNode; meId?: string }) {
  // Everything starts folded, days and meals: one opens what one came for.
  const [opened, setOpened] = useState<Set<string>>(new Set());
  /** A day opens with all its meals open. */
  const withMeals = (day: string) => [day, ...view.meals.filter((m) => m.day === day).map((m) => m.id)];
  const me = view.guests.find((g) => g.id === (meId ?? view.me?.guestId));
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
  const toKeep = view.dishes.filter((d) => !d.recipeId && !d.idea).length;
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
            sub={`${ofDay.length} repas · ${plates ? `${plates} plat${plates > 1 ? "s" : ""}` : "rien encore"}`}
            open={opened.has(day)}
            onFlip={() => setOpened(new Set(opened.has(day) ? [...opened].filter((x) => !withMeals(day).includes(x)) : [...opened, ...withMeals(day)]))}
          >
            {ofDay.map((m) => (
              <MealCard key={m.id} view={view} run={run} pending={pending} meal={m} here={!byMeal || attended.has(m.id)} open={opened.has(m.id)} onFlip={() => flip(m.id)}>
                {manage?.(m)}
              </MealCard>
            ))}
          </Block>
        );
      })}
    </div>
  );
}

function MealCard({ view, run, pending, meal: m, here, open, onFlip, children }: P & { meal: Meal; here: boolean; open: boolean; onFlip: () => void; children?: ReactNode }) {
  const [name, setName] = useState("");
  const [adding, setAdding] = useState<"mine" | "other" | "idea" | "menu" | null>(null);
  /** For an organizer: whose name the dish goes under. */
  const [forWhom, setForWhom] = useState("");
  const look = momentLook(m.label);
  const where = `${m.label}, ${dayLabel(m.day)}`;
  const me = view.me?.guestId;
  const dishes = view.dishes.filter((d) => d.mealId === m.id);
  const taken = dishes.filter((d) => !d.idea);
  const summary = [
    ...SUITS.slice(0, 2).map((s) => [s.label.toLowerCase(), taken.filter((d) => d.suits.includes(s.id)).length] as const),
    ...NEEDS.slice(0, 2).map((n) => [n.label.toLowerCase(), taken.filter((d) => d.needs.includes(n.id)).length] as const),
  ].filter(([, n]) => n > 0);
  const bring = view.modules.includes("bring");
  const money = view.modules.includes("budget") ? dishes.reduce((a, d) => a + d.costCents, 0) : 0;
  const add = async (idea: boolean, menu = false) => {
    const guestId = adding === "other" ? forWhom : undefined;
    if (await run({ type: "addDish", mealId: m.id, name, idea, menu, ...(guestId ? { guestId } : {}) })) setName("");
  };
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
      {!open && <p className="text-xs text-muted">{taken.length ? `${taken.length} plat${taken.length > 1 ? "s" : ""} : ${taken.map((d) => d.name).join(", ")}` : "Rien de prévu pour l'instant"}</p>}
      {open && (
        <>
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
                  <Button type="button" aria-label={`J'apporte un plat : ${where}`} aria-expanded={adding === "mine"} onClick={() => setAdding(adding === "mine" ? null : "mine")}>
                    ＋ J&apos;apporte un plat
                  </Button>
                )}
                {bring && view.organizer && (
                  <Button type="button" variant="ghost" aria-label={`Un plat au nom de quelqu'un : ${where}`} aria-expanded={adding === "other"} onClick={() => setAdding(adding === "other" ? null : "other")}>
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
                    void add(adding === "idea", adding === "menu");
                  }}
                >
                  {adding === "other" && (
                    <Select aria-label={`Au nom de qui : ${where}`} value={forWhom} onChange={(e) => setForWhom(e.target.value)} className="w-52!">
                      <option value="">Qui l&apos;apporte ?</option>
                      {view.guests
                        .filter((g) => g.answer !== "no")
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                    </Select>
                  )}
                  <Input autoFocus aria-label={`Un plat pour : ${where}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Une salade de fruits, un paquet de chips…" className="min-w-48 flex-1" maxLength={120} />
                  <Button type="submit" disabled={pending || !name.trim() || (adding === "other" && !forWhom)}>
                    {adding === "mine" ? "J'apporte ça" : adding === "other" ? "Ajouter à son nom" : adding === "idea" ? "Proposer une idée" : "Mettre au menu"}
                  </Button>
                </form>
              )}
            </>
          )}
          {children}
        </>
      )}
    </div>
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
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left">
          <span aria-hidden="true" className="fete-icon">
            {dishIcon(d.category)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink">{d.name}</span>
            <span className="block text-xs text-muted">
              {who}
              {d.parts ? ` · ${d.parts} parts` : ""}
              {d.category ? ` · ${d.category}` : ""}
              {d.needs.map((id) => ` · ${NEEDS.find((n) => n.id === id)?.label}`).join("")}
            </span>
          </span>
          {!d.idea && d.guestId && <Avatar name={d.guestName ?? "?"} label={mine ? "TOI" : undefined} />}
        </button>
        {d.idea && me && (
          <Button type="button" disabled={pending} style={tone("var(--cat-jeux)")} onClick={() => void run({ type: "takeDish", id: d.id, on: true })}>
            Je m&apos;en charge
          </Button>
        )}
      </div>
      {open && (
        <Window title={d.name} icon={dishIcon(d.category)} onClose={() => setOpen(false)}>
          <Sheet view={view} run={run} pending={pending} dish={d} mayEdit={mayEdit} mine={mine} />
        </Window>
      )}
    </li>
  );
}

/** A dish's sheet slides up over the page: one thing to fill at a time, nothing to scroll past. */
function Sheet({ view, run, pending, dish: d, mayEdit, mine }: P & { dish: DishRow; mayEdit: boolean; mine: boolean }) {
  const saved = { name: d.name, category: d.category, parts: d.parts ? String(d.parts) : "", needs: d.needs, suits: d.suits, note: d.note, steps: d.steps };
  const [f, setF] = useState(saved);
  const [step, setStep] = useState(0);
  const changed = JSON.stringify(f) !== JSON.stringify(saved);
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const save = (said: string) => run({ type: "sheet", id: d.id, ...f, parts: f.parts.trim() ? Math.max(1, Math.round(Number(f.parts) || 1)) : null }, said);

  if (!mayEdit)
    return (
      <div className="flex flex-col gap-2 text-sm">
        {d.suits.length > 0 && <p className="text-muted">{d.suits.map((id) => SUITS.find((s) => s.id === id)?.label).join(", ")}</p>}
        {d.note && <p className="text-ink">{d.note}</p>}
        {d.ingredients.length > 0 && <p className="text-muted">Ingrédients : {d.ingredients.map((i) => i.name).join(", ")}</p>}
        {d.steps && <p className="whitespace-pre-wrap text-ink">{d.steps}</p>}
        {!d.suits.length && !d.note && !d.ingredients.length && !d.steps && <p className="text-muted">Rien de plus pour l&apos;instant.</p>}
        {d.idea && (
          <div>
            <Remove label="Retirer l'idée" confirmLabel={`Retirer « ${d.name} »`} onConfirm={() => void run({ type: "dropDish", id: d.id })} />
          </div>
        )}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="La fiche" className="grid grid-cols-3 gap-2">
        {["1 · Le plat", "2 · Ingrédients", "3 · Recette"].map((label, i) => (
          <button key={label} type="button" aria-pressed={step === i} onClick={() => setStep(i)} className={`min-h-11 rounded-full text-xs font-extrabold ${step === i ? "bg-(--c) text-ground" : "bg-surface-raised text-muted"}`}>
            {label}
          </button>
        ))}
      </div>
      <form
        className={step === 0 ? "flex flex-col gap-2" : "hidden"}
        onSubmit={(e) => {
          e.preventDefault();
          void save("Fiche enregistrée");
        }}
      >
        <Input aria-label={`Nom du plat : ${d.name}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={120} />
        <div className="grid grid-cols-2 gap-2">
          <Select aria-label={`Catégorie : ${d.name}`} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            <option value="">Catégorie…</option>
            {DISH_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Input aria-label={`Nombre de parts : ${d.name}`} value={f.parts} onChange={(e) => setF({ ...f, parts: e.target.value })} inputMode="numeric" placeholder="Nombre de parts" />
        </div>
        <p className="text-xs text-muted">Il faut sur place</p>
        <div className="flex flex-wrap gap-2">
          {NEEDS.map((n) => (
            <button key={n.id} type="button" aria-pressed={f.needs.includes(n.id)} onClick={() => setF({ ...f, needs: flip(f.needs, n.id) })} className={pill(f.needs.includes(n.id))}>
              {n.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">Convient à</p>
        <div className="flex flex-wrap gap-2">
          {SUITS.map((s) => (
            <button key={s.id} type="button" aria-pressed={f.suits.includes(s.id)} onClick={() => setF({ ...f, suits: flip(f.suits, s.id) })} className={pill(f.suits.includes(s.id))}>
              {s.label}
            </button>
          ))}
        </div>
        <Input aria-label={`Précision : ${d.name}`} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={200} placeholder="Une précision (contient des œufs, à sortir une heure avant…)" />
        <Button type="submit" variant="ghost" className="self-start" disabled={pending || !changed || !f.name.trim()}>
          Enregistrer la fiche
        </Button>
      </form>

      <div className={step === 1 ? "flex flex-col gap-3" : "hidden"}>
        <Ingredients view={view} run={run} pending={pending} dish={d} />
        {view.canMenus && view.modules.includes("budget") && <DishPrice run={run} pending={pending} dish={d} />}
      </div>

      <form
        className={step === 2 ? "flex flex-col gap-2" : "hidden"}
        onSubmit={(e) => {
          e.preventDefault();
          void save("Recette enregistrée");
        }}
      >
        <Textarea aria-label={`Recette : ${d.name}`} value={f.steps} onChange={(e) => setF({ ...f, steps: e.target.value })} maxLength={2000} placeholder="Les étapes, si tu veux les partager." />
        <Button type="submit" variant="ghost" className="self-start" disabled={pending || f.steps === d.steps || !f.name.trim()}>
          Enregistrer la recette
        </Button>
        {d.recipeId ? (
          <Link href={`/recettes/${d.recipeId}`} className="text-sm font-semibold text-primary underline underline-offset-2">
            Dans les recettes du CLHUB ✓
          </Link>
        ) : (
          view.canKeep && (
            <TextButton disabled={pending || changed} onClick={() => void run({ type: "dishToRecipes", id: d.id }, "Ajouté aux recettes du CLHUB")}>
              Ajouter aux recettes du CLHUB
            </TextButton>
          )
        )}
      </form>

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
        <Remove label="Retirer le plat" confirmLabel={`Retirer « ${d.name} » et ses ingrédients`} onConfirm={() => void run({ type: "dropDish", id: d.id })} />
      </div>
    </div>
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
          if (await run({ type: "addFood", dishId: d.id, name, quantity: Number(qty.replace(",", ".")) || 1, unit, scope, category, price, rule, priceFor }, "Ingrédient ajouté")) {
            setName("");
            setQty("");
            setUnit("");
            setPrice("");
          }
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
  const [price, setPrice] = useState(i.priceCents === null ? "" : centsForInput(i.priceCents));
  return (
    <form
      aria-label={`Modifier ${i.name}`}
      className="grid grid-cols-2 gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "ingredient", id: i.id, dishId, name, rule: i.rule === "person" ? "person" : "fixed", ratio, unit, priceCents: price, priceFor: i.priceFor === "unit" ? "unit" : "total" }, "Ingrédient enregistré")) onDone();
      }}
    >
      <Input aria-label={`Nom : ${i.name}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="col-span-2" />
      <Input aria-label={`Quantité : ${i.name}`} value={ratio} onChange={(e) => setRatio(e.target.value)} inputMode="decimal" />
      <Input aria-label={`Unité : ${i.name}`} value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={30} />
      {budget && i.scope === "common" && <Input aria-label={`Prix (€) : ${i.name}`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Prix" />}
      <Button type="submit" variant="ghost" className="justify-self-start" disabled={pending || !name.trim() || !ratio.trim()}>
        Enregistrer l&apos;ingrédient
      </Button>
    </form>
  );
}

/** When the dish has one price (ordered from a caterer): it replaces its ingredients' in the budget. */
function DishPrice({ run, pending, dish: d }: { run: Run; pending: boolean; dish: DishRow }) {
  const saved = d.pricing === "dish" && d.priceCents !== null ? centsForInput(d.priceCents) : "";
  const [price, setPrice] = useState(saved);
  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        void run({ type: "dish", id: d.id, mealId: d.mealId, name: d.name, pricing: price.trim() ? "dish" : "ingredient", priceCents: price, pricePerPerson: d.pricePerPerson }, "Prix enregistré");
      }}
    >
      <Input aria-label={`Prix du plat entier : ${d.name}`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="Prix du plat entier" className="w-48!" />
      <Button type="submit" variant="ghost" disabled={pending || price === saved}>
        Enregistrer le prix
      </Button>
      {d.costCents > 0 && <span className="text-sm text-muted">Au budget : {euros(d.costCents)}</span>}
    </form>
  );
}

// ───────── Each one's shopping ─────────

/** My own shopping, then the others' (unless they keep theirs to themselves). */
export function Courses({ view, run, pending }: P) {
  const me = view.me?.guestId;
  const own = view.courses.find((c) => c.guestId === me);
  const others = view.courses.filter((c) => c.guestId !== me && c.items.length);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const line = (i: FoodRow & { dish: string }) => (
    <>
      <span className={i.bought ? "text-muted line-through" : "text-ink"}>{i.name}</span> <span className="text-muted">· {quantity(i.units, i.unit)}</span>
      {i.dish && <span className="text-xs text-muted"> · {i.dish}</span>}
    </>
  );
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
          <Card className="flex flex-col gap-2 border-l-4 border-l-accent p-4">
            {own?.items.length ? (
              <ul className="divide-y divide-line-soft">
                {own.items.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-sm">
                    <label className="flex min-h-10 items-center gap-2">
                      <input type="checkbox" checked={i.bought} disabled={pending} onChange={(e) => void run({ type: "setFood", id: i.id, bought: e.target.checked })} />
                      <span>{line(i)}</span>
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
                <ul className="mt-1 flex flex-col gap-1 text-sm">
                  {c.items.map((i) => (
                    <li key={i.id}>{line(i)}</li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
