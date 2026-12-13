"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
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

type P = { view: EditionView; run: Run; pending: boolean };
type Meal = EditionView["meals"][number];

const first = (name: string) => name.split(" ")[0] ?? name;
const pill = (on: boolean) => `min-h-10 rounded-full border px-3 text-sm ${on ? "border-primary/60 bg-primary/15 text-ink" : "border-line text-muted"}`;
const tag = "rounded-full border border-line px-2 py-0.5 text-xs text-muted";

/** A guest says which of their meals they're at. */
export function Attendance({ view, run, pending }: P) {
  const me = view.guests.find((g) => g.id === view.me?.guestId);
  if (!me || me.answer === "no" || !view.modules.includes("presence") || !view.meals.length) return null;
  const mine = daysOf({ days: me.days }, view.days);
  const attended = new Set(me.meals ?? view.meals.map((m) => m.id));
  const toggle = (id: string) => {
    const next = new Set(attended);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void run({ type: "answer", meals: view.meals.filter((m) => next.has(m.id)).map((m) => m.id) });
  };
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>Tes repas</SectionTitle>
      <p className="text-sm text-muted">Coche ceux où tu es à table.</p>
      {view.days
        .filter((d) => mine.includes(d))
        .map((d) => {
          const meals = view.meals.filter((m) => m.day === d && me.invitedTo.includes(m.id));
          if (!meals.length) return null;
          return (
            <Card key={d} className="p-4">
              <GroupLabel>{dayLabel(d)}</GroupLabel>
              <div className="mt-1 flex flex-col">
                {meals.map((m) => (
                  <label key={m.id} className="flex min-h-11 items-center gap-2.5 font-semibold text-ink">
                    <input type="checkbox" checked={attended.has(m.id)} disabled={pending} onChange={() => toggle(m.id)} />
                    {m.label}
                  </label>
                ))}
              </div>
            </Card>
          );
        })}
    </section>
  );
}

/**
 * Meal by meal, what's on the table: who brings what, the ideas left for whoever wants them, each
 * dish with its sheet. `presence`: a guest's own page, with their meals only.
 */
export function MealsBoard({ view, run, pending, presence = false, manage, meId }: P & { presence?: boolean; manage?: (meal: Meal) => ReactNode; meId?: string }) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const me = view.guests.find((g) => g.id === (meId ?? view.me?.guestId));
  const byMeal = presence && view.modules.includes("presence");
  const mine = me ? daysOf({ days: me.days }, view.days) : view.days;
  const meals = view.meals.filter((m) => !presence || !me || (mine.includes(m.day) && (!byMeal || me.invitedTo.includes(m.id))));
  const attended = new Set(me?.meals ?? view.meals.map((m) => m.id));
  if (!meals.length) return <p className="text-sm text-muted">Pas encore de repas au programme.</p>;
  const toKeep = view.dishes.filter((d) => !d.recipeId && !d.idea).length;
  const total = view.modules.includes("budget") ? view.dishes.reduce((a, d) => a + d.costCents, 0) : 0;
  const allClosed = meals.every((m) => closed.has(m.id));
  const flip = (id: string) => setClosed((now) => new Set(now.has(id) ? [...now].filter((x) => x !== id) : [...now, id]));
  return (
    <div className="flex flex-col gap-3">
      {meals.length > 1 && (
        <Button type="button" variant="ghost" className="self-end" onClick={() => setClosed(allClosed ? new Set() : new Set(meals.map((m) => m.id)))}>
          {allClosed ? "Tout déplier" : "Tout replier"}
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
      {meals.map((m) => (
        <MealCard key={m.id} view={view} run={run} pending={pending} meal={m} here={!byMeal || attended.has(m.id)} open={!closed.has(m.id)} onFlip={() => flip(m.id)}>
          {manage?.(m)}
        </MealCard>
      ))}
    </div>
  );
}

function MealCard({ view, run, pending, meal: m, here, open, onFlip, children }: P & { meal: Meal; here: boolean; open: boolean; onFlip: () => void; children?: ReactNode }) {
  const [name, setName] = useState("");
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
    if (await run({ type: "addDish", mealId: m.id, name, idea, menu })) setName("");
  };
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <GroupLabel>{dayLabel(m.day)}</GroupLabel>
        <span className="text-xs text-muted">
          {m.diners} à table{money > 0 ? ` · ${euros(money)}` : ""}
        </span>
      </div>
      <h3 className="font-semibold text-ink">
        <button type="button" aria-expanded={open} onClick={onFlip} className="flex min-h-11 w-full items-center justify-between gap-2 text-left">
          <span>{m.label}</span>
          <span aria-hidden="true" className="text-muted">{open ? "▾" : "▸"}</span>
        </button>
      </h3>
      {!open && <p className="text-xs text-muted">{taken.length ? `${taken.length} plat${taken.length > 1 ? "s" : ""} : ${taken.map((d) => d.name).join(", ")}` : "Rien de prévu pour l'instant"}</p>}
      {open && (
        <>
      {summary.length > 0 && <p className="text-xs text-muted">{summary.map(([label, n]) => `${label} : ${n}`).join(" · ")}</p>}
      {m.diets.length > 0 && <p className="text-sm text-ink">À prendre en compte : {m.diets.join(" ; ")}</p>}
      {m.menu && <p className="text-sm whitespace-pre-wrap text-muted">{m.menu}</p>}
      {dishes.length > 0 && (
        <ul className="divide-y divide-line-soft">
          {dishes.map((d) => (
            <Dish key={d.id} view={view} run={run} pending={pending} dish={d} />
          ))}
        </ul>
      )}
      {(view.canMenus || (bring && here)) && (
        <form
          className="flex flex-wrap gap-2 border-t border-line-soft pt-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (bring && me) void add(false);
            else void add(false, true);
          }}
        >
          <Input aria-label={`Un plat pour : ${m.label}, ${dayLabel(m.day)}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Une salade de fruits, un paquet de chips…" className="min-w-48 flex-1" maxLength={120} />
          {bring && me && (
            <Button type="submit" variant="ghost" disabled={pending || !name.trim()}>
              J&apos;apporte ça
            </Button>
          )}
          {bring && (
            <Button type="button" variant="ghost" disabled={pending || !name.trim()} onClick={() => void add(true)}>
              Proposer une idée
            </Button>
          )}
          {view.canMenus && (
            <Button type="button" variant="ghost" disabled={pending || !name.trim()} onClick={() => void add(false, true)}>
              Mettre au menu
            </Button>
          )}
        </form>
      )}
      {children}
        </>
      )}
    </Card>
  );
}

function Dish({ view, run, pending, dish: d }: P & { dish: DishRow }) {
  const [open, setOpen] = useState(false);
  const me = view.me?.guestId;
  const mine = !!me && d.guestId === me;
  const mayEdit = view.canMenus || mine;
  const who = d.idea ? "idée, à prendre" : d.guestId ? (mine ? "toi" : first(d.guestName ?? "?")) : "au menu";
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-11 min-w-0 flex-1 text-left">
          <span className={`block font-semibold ${d.idea ? "text-muted" : "text-ink"}`}>{d.name}</span>
          <span className="block text-xs text-muted">
            {who}
            {d.parts ? ` · ${d.parts} parts` : ""}
            {d.category ? ` · ${d.category}` : ""}
          </span>
        </button>
        <span className="flex flex-wrap items-center gap-1.5">
          {d.needs.map((id) => (
            <span key={id} className={tag}>
              {NEEDS.find((n) => n.id === id)?.label}
            </span>
          ))}
          {d.idea && me && (
            <Button type="button" variant="ghost" disabled={pending} onClick={() => void run({ type: "takeDish", id: d.id, on: true })}>
              Je m&apos;en charge
            </Button>
          )}
        </span>
      </div>
      {open && <Sheet view={view} run={run} pending={pending} dish={d} mayEdit={mayEdit} mine={mine} />}
    </li>
  );
}

function Sheet({ view, run, pending, dish: d, mayEdit, mine }: P & { dish: DishRow; mayEdit: boolean; mine: boolean }) {
  const saved = { name: d.name, category: d.category, parts: d.parts ? String(d.parts) : "", needs: d.needs, suits: d.suits, note: d.note, steps: d.steps };
  const [f, setF] = useState(saved);
  const changed = JSON.stringify(f) !== JSON.stringify(saved);
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const save = (said: string) => run({ type: "sheet", id: d.id, ...f, parts: f.parts.trim() ? Math.max(1, Math.round(Number(f.parts) || 1)) : null }, said);

  if (!mayEdit)
    return (
      <div className="mt-1 flex flex-col gap-2 rounded-xl border border-line-soft p-3 text-sm">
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
    <div className="mt-1 flex flex-col gap-4 rounded-xl border border-line p-3">
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save("Fiche enregistrée");
        }}
      >
        <p className="font-semibold text-ink">1. Le détail</p>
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

      <Ingredients view={view} run={run} pending={pending} dish={d} />

      <form
        className="flex flex-col gap-2 border-t border-line-soft pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save("Recette enregistrée");
        }}
      >
        <p className="font-semibold text-ink">3. La recette (facultative)</p>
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

      {view.canMenus && view.modules.includes("budget") && <DishPrice run={run} pending={pending} dish={d} />}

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
    <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
      <p className="font-semibold text-ink">2. Les ingrédients</p>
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
    <div className="flex flex-col gap-4">
      {sharedLines.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Les courses communes</SectionTitle>
          <Card className="overflow-hidden">
            <ShoppingLines view={view} run={run} pending={pending} lines={sharedLines} />
          </Card>
        </section>
      )}
      {me && (
        <section className="flex flex-col gap-2">
          <SectionTitle>Mes courses</SectionTitle>
          <Card className="flex flex-col gap-2 p-4">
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
