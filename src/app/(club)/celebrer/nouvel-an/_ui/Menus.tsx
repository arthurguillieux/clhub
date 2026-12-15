"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Select } from "@/core/ui/components/Field";
import type { EditionView } from "@/modules/nouvel-an/data";
import { AISLES } from "@/modules/nouvel-an/domain/dish";
import { quantity, shopping, type ShoppingLine } from "@/modules/nouvel-an/domain/menus";
import { nyeGuestAction } from "../actions";
import { MealsBoard } from "./Meals";
import { ErrorLine, Remove, TextButton, useNye, useUnsaved, type Run } from "./kit";

type P = { view: EditionView; run: Run; pending: boolean };

/** The menus on their own page, for a guest who took on that mission. */
export function GuestMenus({ token, initialView }: { token: string; initialView: EditionView }) {
  const { view, pending, error, run } = useNye(initialView, (input) => nyeGuestAction(token, input));
  return (
    <div className="mt-6 flex flex-col gap-6" aria-busy={pending}>
      <ErrorLine error={error} />
      {view.canMenus ? <MealsBoard view={view} run={run} pending={pending} /> : <p className="text-sm text-muted">Les menus sont à ceux qui ont pris cette mission.</p>}
    </div>
  );
}

// ───────── The dishes' shopping ─────────

/** The shopping lines of the dishes' list, the same thing in two dishes being one line. */
export function shoppingOf(view: EditionView, list: EditionView["lists"][number]): ShoppingLine[] {
  const name = new Map(view.dishes.map((d) => [d.id, d.name]));
  return shopping(list.items, (id) => (id && name.get(id)) || "");
}

/** One line of a shopping, corrected in place. */
export function LineEdit({ run, pending, id, name, quantity: q, unit, hint, onDone }: { run: Run; pending: boolean; id: string; name: string; quantity: number; unit: string; hint?: string; onDone: () => void }) {
  const [f, setF] = useState({ name, q: String(q).replace(".", ","), unit });
  const save = async (message = "Ligne enregistrée") => {
    if (!(await run({ type: "editFood", id, name: f.name, quantity: Number(f.q.replace(",", ".")) || 1, unit: f.unit }, message))) return false;
    onDone();
    return true;
  };
  // Inside a dish's sheet, its one button saves this too.
  const sheet = useUnsaved(`line:${id}`, f.name !== name || f.q !== String(q).replace(".", ",") || f.unit !== unit, save);
  return (
    <form
      aria-label={`Modifier ${name}`}
      className="grid grid-cols-2 gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (sheet) sheet.saveAll();
        else await save();
      }}
    >
      {hint && <p className="col-span-2 text-xs text-muted">{hint}</p>}
      <Input aria-label={`Nom : ${name}`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} className="col-span-2" />
      <Input aria-label={`Quantité : ${name}`} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} inputMode="decimal" />
      <Input aria-label={`Unité : ${name}`} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} maxLength={30} placeholder="g, L, paquet…" />
      {!sheet && (
        <Button type="submit" variant="ghost" className="justify-self-start" disabled={pending || !f.name.trim()}>
          Enregistrer la ligne
        </Button>
      )}
    </form>
  );
}

/** Its rows: an organizer says who takes care of each, a guest offers to. */
export function ShoppingLines({ view, run, pending, lines }: P & { lines: ShoppingLine[] }) {
  const me = view.me?.guestId;
  const [editing, setEditing] = useState<string | null>(null);
  const name = new Map(view.guests.map((g) => [g.id, g.name.split(" ")[0]]));
  const rows = new Map(view.lists.flatMap((l) => l.items).map((it) => [it.id, it]));
  // One corrects and removes what comes from one's own dishes; organizers and whoever does the menus, everything.
  const myDishes = new Set(view.dishes.filter((d) => !!me && d.guestId === me).map((d) => d.id));
  const mayChange = (ids: string[]) => view.organizer || view.canMenus || ids.every((id) => myDishes.has(rows.get(id)?.dishId ?? ""));
  const remove = async (ids: string[]) => {
    for (const id of ids) if (!(await run({ type: "removeFood", id }))) return;
  };
  if (!lines.length) return <p className="px-4 py-3 text-sm text-muted">Les ingrédients des plats arriveront ici.</p>;
  // By aisle, as one walks the shop; what has none comes first.
  const aisles = ["", ...AISLES].filter((c) => lines.some((l) => l.category === c));
  return (
    <ul className="divide-y divide-line-soft">
      {aisles.flatMap((aisle) => [
        aisle ? (
          <li key={`rayon-${aisle}`} className="bg-surface-raised px-4 py-1.5 text-xs font-semibold tracking-[0.12em] text-muted uppercase">
            {aisle}
          </li>
        ) : null,
        ...lines.filter((l) => l.category === aisle).map((l) => {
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
            <span className="flex flex-wrap items-center gap-3">
              {view.organizer && (
                <Select aria-label={`Rayon : ${l.name}`} value={l.category} disabled={pending} onChange={async (e) => { for (const id of l.itemIds) await run({ type: "setFood", id, category: e.target.value }); }} className="w-40!">
                  <option value="">Rayon…</option>
                  {AISLES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              )}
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
            {mayChange(l.itemIds) && (
              <div className="flex w-full flex-wrap items-center gap-3">
                <TextButton onClick={() => setEditing(editing === l.key ? null : l.key)}>{editing === l.key ? "Ne rien changer" : "Modifier"}</TextButton>
                <Remove label="Retirer" confirmLabel={`Retirer « ${l.name} »`} question={l.dishes.length ? `Retirer « ${l.name} » (${l.dishes.join(", ")}) ?` : undefined} onConfirm={() => void remove(l.itemIds)} />
              </div>
            )}
            {editing === l.key && (
              <div className="flex w-full flex-col gap-3">
                {l.itemIds.map((id) => {
                  const it = rows.get(id);
                  if (!it) return null;
                  const dish = view.dishes.find((d) => d.id === it.dishId)?.name;
                  const hint = [dish, it.rule === "person" ? "quantité par personne" : ""].filter(Boolean).join(" · ");
                  return <LineEdit key={id} run={run} pending={pending} id={id} name={it.name} quantity={it.ratio} unit={it.unit} hint={hint} onDone={() => setEditing(null)} />;
                })}
              </div>
            )}
          </li>
        );
        }),
      ])}
    </ul>
  );
}
