"use client";

import Link from "next/link";
import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input, Select } from "@/core/ui/components/Field";
import { GroupLabel, SectionTitle } from "@/core/ui/components/Heading";
import { centsForInput, euros } from "@/core/money";
import type { DishRow, EditionView, ItemRow } from "@/modules/nouvel-an/data";
import { quantity, shopping, type ShoppingLine } from "@/modules/nouvel-an/domain/menus";
import { nyeGuestAction } from "../actions";
import { Choice, ErrorLine, Remove, TextButton, dayLabel, useNye, type Run } from "./kit";

type P = { view: EditionView; run: Run; pending: boolean };

/** The menus on their own page, for a guest who took on that mission. */
export function GuestMenus({ token, initialView }: { token: string; initialView: EditionView }) {
  const { view, pending, error, run } = useNye(initialView, (input) => nyeGuestAction(token, input));
  return (
    <div className="mt-6 flex flex-col gap-6" aria-busy={pending}>
      <ErrorLine error={error} />
      {view.canMenus ? <Menus view={view} run={run} pending={pending} /> : <p className="text-sm text-muted">Les menus sont à ceux qui ont pris cette mission.</p>}
    </div>
  );
}

const dishItems = (view: EditionView, dishId: string) => view.lists.flatMap((l) => l.items).filter((i) => i.dishId === dishId);

/** Meal by meal: the dishes, what goes in them, what they cost. The shopping list and the budget follow. */
export function Menus({ view, run, pending }: P) {
  const total = view.dishes.reduce((a, d) => a + d.costCents, 0);
  const toKeep = view.dishes.filter((d) => !d.recipeId).length;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <SectionTitle>Les menus</SectionTitle>
        <p className="mt-1 text-justify text-sm text-muted">
          Ajoute les plats de chaque repas, puis leurs ingrédients. Les quantités suivent le nombre de personnes à table, et tout arrive dans la liste « Courses des repas » et dans le budget. Les boissons restent dans leur liste.
        </p>
        {total > 0 && <p className="mt-2 text-sm font-semibold text-ink">Tous les repas : {euros(total)}</p>}
      </div>
      {view.organizer && view.over && view.dishes.length > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-ink">{toKeep ? "La fête est passée : ses plats peuvent rejoindre les recettes du club." : "Les plats sont dans les recettes du club ✓"}</p>
          {toKeep > 0 && (
            <Button type="button" disabled={pending} onClick={() => void run({ type: "keepRecipes" })}>
              Garder {toKeep > 1 ? `les ${toKeep} plats` : "le plat"} dans les recettes
            </Button>
          )}
        </Card>
      )}
      {view.meals.length === 0 && <p className="text-sm text-muted">{view.organizer ? "Ajoute d'abord les repas dans l'onglet Programme." : "Les organisateurs n'ont pas encore ajouté de repas."}</p>}
      {view.meals.map((m) => (
        <MealCard key={m.id} view={view} run={run} pending={pending} meal={m} />
      ))}
    </section>
  );
}

function MealCard({ view, run, pending, meal: m }: P & { meal: EditionView["meals"][number] }) {
  const [name, setName] = useState("");
  const dishes = view.dishes.filter((d) => d.mealId === m.id);
  const total = dishes.reduce((a, d) => a + d.costCents, 0);
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <GroupLabel>
          {dayLabel(m.day)} · {m.label}
        </GroupLabel>
        <span className="text-sm text-muted">
          {m.diners} à table{total > 0 ? ` · ${euros(total)}${m.diners > 1 ? `, soit ${euros(Math.round(total / m.diners))} chacun` : ""}` : ""}
        </span>
      </div>
      {m.diets.length > 0 && <p className="text-sm text-ink">À prendre en compte : {m.diets.join(" ; ")}</p>}
      {m.menu && <p className="text-sm whitespace-pre-wrap text-muted">Noté au programme : {m.menu}</p>}
      {dishes.length > 0 && (
        <ul className="divide-y divide-line-soft">
          {dishes.map((d) => (
            <Dish key={d.id} view={view} run={run} pending={pending} dish={d} diners={m.diners} />
          ))}
        </ul>
      )}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "dish", id: null, mealId: m.id, name, pricing: "ingredient", priceCents: "", pricePerPerson: false }, "Plat ajouté")) setName("");
        }}
      >
        <Input aria-label={`Nouveau plat : ${m.label}, ${dayLabel(m.day)}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Un plat (raclette, salade de fruits…)" className="w-52! grow" maxLength={60} />
        <Button type="submit" variant="ghost" disabled={pending || !name.trim()}>
          Ajouter le plat
        </Button>
      </form>
    </Card>
  );
}

function Dish({ view, run, pending, dish: d, diners }: P & { dish: DishRow; diners: number }) {
  const items = dishItems(view, d.id);
  // A dish just added opens by itself: its ingredients come next.
  const [open, setOpen] = useState(items.length === 0 && d.priceCents === null);
  const [name, setName] = useState(d.name);
  const savedPrice = d.priceCents === null ? "" : centsForInput(d.priceCents);
  const [price, setPrice] = useState(savedPrice);
  const [each, setEach] = useState(d.pricePerPerson);
  const save = (c: Partial<{ name: string; pricing: string; priceCents: string; pricePerPerson: boolean }>, said?: string) =>
    run({ type: "dish", id: d.id, mealId: d.mealId, name: d.name, pricing: d.pricing, priceCents: savedPrice, pricePerPerson: d.pricePerPerson, ...c }, said);
  const unpriced = d.pricing === "ingredient" ? items.filter((i) => i.packPriceCents === null).length : 0;
  return (
    <li className="py-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
        <span className="min-w-0">
          <span className="block font-semibold text-ink">{d.name}</span>
          <span className="block text-xs text-muted">
            {items.length ? items.map((i) => i.name).join(", ") : "pas encore d'ingrédients"}
            {unpriced ? ` · ${unpriced} sans prix` : ""}
          </span>
        </span>
        <span className="shrink-0 text-sm tabular-nums text-ink">{d.costCents ? euros(d.costCents) : "—"}</span>
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-4 pb-2">
          <Choice
            label={`Le prix de ${d.name}`}
            value={d.pricing}
            disabled={pending}
            options={[
              { id: "ingredient", label: "Prix par ingrédient" },
              { id: "dish", label: "Un prix pour le plat" },
            ]}
            onChange={(pricing) => void save({ pricing })}
          />
          {d.pricing === "dish" && (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void save({ priceCents: price, pricePerPerson: each }, "Prix enregistré");
              }}
            >
              <Input aria-label={`Prix du plat : ${d.name}`} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0,00" className="w-28!" />
              <Select aria-label={`Prix pour : ${d.name}`} value={each ? "each" : "all"} onChange={(e) => setEach(e.target.value === "each")} className="w-48!">
                <option value="all">€ pour tout le plat</option>
                <option value="each">€ par personne</option>
              </Select>
              <Button type="submit" variant="ghost" disabled={pending || (price === savedPrice && each === d.pricePerPerson)}>
                Enregistrer le prix
              </Button>
            </form>
          )}
          <div>
            <p className="text-sm text-muted">{d.pricing === "dish" ? "Les ingrédients à acheter (facultatif, leur prix ne compte pas) :" : "Les ingrédients :"}</p>
            <ul className="divide-y divide-line-soft">
              {items.map((i) => (
                <IngredientLine key={i.id} run={run} pending={pending} item={i} dish={d} diners={diners} />
              ))}
            </ul>
            {/* A fresh form after each ingredient added. */}
            <IngredientForm key={items.length} run={run} pending={pending} dish={d} />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line-soft pt-3">
            <Input aria-label={`Nom du plat : ${d.name}`} value={name} onChange={(e) => setName(e.target.value)} className="w-52!" maxLength={60} />
            <Button type="button" variant="ghost" disabled={pending || !name.trim() || name.trim() === d.name} onClick={() => void save({ name }, "Plat renommé")}>
              Renommer le plat
            </Button>
            <Remove label="Retirer le plat" confirmLabel={`Retirer « ${d.name} » et ses ingrédients`} onConfirm={() => void run({ type: "removeDish", id: d.id })} />
          </div>
        </div>
      )}
    </li>
  );
}

function IngredientLine({ run, pending, item: i, dish, diners }: { run: Run; pending: boolean; item: ItemRow; dish: DishRow; diners: number }) {
  const [edit, setEdit] = useState(false);
  return (
    <li className="py-1.5">
      <button type="button" aria-expanded={edit} onClick={() => setEdit(!edit)} className="flex min-h-10 w-full items-center justify-between gap-3 text-left text-sm">
        <span>
          <span className="font-semibold text-ink">{i.name}</span>
          <span className="text-muted">
            {" "}
            · {quantity(i.ratio, i.unit)}
            {i.rule === "person" ? ` par personne${diners > 0 ? `, soit ${quantity(i.need.units, i.unit)}` : ""}` : ""}
          </span>
        </span>
        {dish.pricing === "ingredient" && <span className="shrink-0 tabular-nums text-ink">{i.need.costCents === null ? "sans prix" : euros(i.need.costCents)}</span>}
      </button>
      {edit && (
        <div className="flex flex-col gap-2 pb-2">
          <IngredientForm run={run} pending={pending} dish={dish} item={i} onDone={() => setEdit(false)} />
          <div>
            <Remove label="Retirer l'ingrédient" confirmLabel={`Retirer « ${i.name} »`} onConfirm={() => void run({ type: "removeIngredient", id: i.id })} />
          </div>
        </div>
      )}
    </li>
  );
}

function IngredientForm({ run, pending, dish, item, onDone }: { run: Run; pending: boolean; dish: DishRow; item?: ItemRow; onDone?: () => void }) {
  const [f, setF] = useState({
    name: item?.name ?? "",
    ratio: item ? String(item.ratio).replace(".", ",") : "",
    unit: item?.unit ?? "",
    rule: item?.rule === "fixed" ? "fixed" : "person",
    price: item?.packPriceCents != null ? centsForInput(item.packPriceCents) : "",
    priceFor: item?.priceFor === "unit" ? "unit" : "total",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const field = "flex flex-col gap-1 text-xs text-muted";
  return (
    <form
      aria-label={item ? `Modifier ${item.name}` : `Nouvel ingrédient : ${dish.name}`}
      className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "ingredient", id: item?.id ?? null, dishId: dish.id, name: f.name, rule: f.rule, ratio: f.ratio, unit: f.unit, priceCents: f.price, priceFor: f.priceFor }, item ? "Ingrédient enregistré" : "Ingrédient ajouté")) onDone?.();
      }}
    >
      <label className={`${field} col-span-2 sm:col-span-1`}>
        Ingrédient
        <Input value={f.name} onChange={set("name")} maxLength={60} placeholder="Fromage à raclette" />
      </label>
      <label className={field}>
        Quantité
        <Input value={f.ratio} onChange={set("ratio")} inputMode="decimal" placeholder="200" />
      </label>
      <label className={field}>
        Unité
        <Input value={f.unit} onChange={set("unit")} maxLength={60} placeholder="g, kg, paquet…" />
      </label>
      <label className={`${field} col-span-2 sm:col-span-1`}>
        Pour
        <Select value={f.rule} onChange={set("rule")}>
          <option value="person">chaque personne</option>
          <option value="fixed">toute la table</option>
        </Select>
      </label>
      {dish.pricing === "ingredient" && (
        <>
          <label className={field}>
            Prix (€)
            <Input value={f.price} onChange={set("price")} inputMode="decimal" placeholder="facultatif" />
          </label>
          <label className={field}>
            Ce prix est
            <Select value={f.priceFor} onChange={set("priceFor")}>
              <option value="total">pour le tout</option>
              <option value="unit">{f.unit.trim() ? `par ${f.unit.trim()}` : "à l'unité"}</option>
            </Select>
          </label>
        </>
      )}
      <div className="col-span-2 flex items-end gap-2">
        <Button type="submit" variant="ghost" disabled={pending || !f.name.trim() || !f.ratio.trim()}>
          {item ? "Enregistrer l'ingrédient" : "Ajouter l'ingrédient"}
        </Button>
        {onDone && <TextButton onClick={onDone}>Annuler</TextButton>}
      </div>
    </form>
  );
}

// ───────── The dishes' shopping ─────────

/** The shopping lines of the dishes' list, the same thing in two dishes being one line. */
export function shoppingOf(view: EditionView, list: EditionView["lists"][number]): ShoppingLine[] {
  const name = new Map(view.dishes.map((d) => [d.id, d.name]));
  return shopping(list.items, (id) => (id && name.get(id)) || "");
}

/** Its rows: an organizer says who takes care of each, a guest offers to. */
export function ShoppingLines({ view, run, pending, lines }: P & { lines: ShoppingLine[] }) {
  const me = view.me?.guestId;
  const name = new Map(view.guests.map((g) => [g.id, g.name.split(" ")[0]]));
  if (!lines.length) return <p className="px-4 py-3 text-sm text-muted">Les ingrédients des plats arriveront ici.</p>;
  return (
    <ul className="divide-y divide-line-soft">
      {lines.map((l) => {
        const mine = !!me && l.guestIds.includes(me);
        const others = l.guestIds.filter((id) => id !== me);
        return (
          <li key={l.key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <span className="min-w-0 text-sm">
              <span className={`font-semibold ${l.bought ? "text-muted line-through" : "text-ink"}`}>{l.name}</span> <span className="text-muted">· {quantity(l.units, l.unit)}</span>
              <span className="block text-xs text-muted">
                {l.dishes.join(", ")}
                {!view.organizer && others.length ? ` · ${others.map((id) => name.get(id) ?? "?").join(", ")} s'en occupe` : ""}
              </span>
            </span>
            <span className="flex items-center gap-3">
              {(view.organizer || (mine && !others.length)) && (
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={l.bought} disabled={pending} onChange={(e) => void run({ type: "shop", itemIds: l.itemIds, bought: e.target.checked })} className="h-5 w-5!" />
                  acheté
                </label>
              )}
              {view.organizer ? (
                <Select aria-label={`Qui s'occupe de : ${l.name}`} value={l.guestIds[0] ?? ""} disabled={pending} onChange={(e) => void run({ type: "shop", itemIds: l.itemIds, guestId: e.target.value || null, on: !!e.target.value })} className="w-40!">
                  <option value="">Personne en charge</option>
                  {view.guests
                    .filter((g) => g.answer !== "no" || l.guestIds.includes(g.id))
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                </Select>
              ) : (
                !others.length && (
                  <TextButton disabled={pending} onClick={() => void run({ type: "shop", itemIds: l.itemIds, on: !mine }, mine ? undefined : "Merci ! C'est noté")}>
                    {mine ? "Je laisse" : "Je m'en occupe"}
                  </TextButton>
                )
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** From a mission to the menus' page. */
export function MenusLink({ token }: { token: string }) {
  return (
    <Link href={`/nouvel-an/${token}/menus`} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-2">
      Préparer les menus →
    </Link>
  );
}
