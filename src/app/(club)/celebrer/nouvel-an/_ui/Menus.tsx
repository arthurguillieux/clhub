"use client";

import { Select } from "@/core/ui/components/Field";
import type { EditionView } from "@/modules/nouvel-an/data";
import { AISLES } from "@/modules/nouvel-an/domain/dish";
import { quantity, shopping, type ShoppingLine } from "@/modules/nouvel-an/domain/menus";
import { nyeGuestAction } from "../actions";
import { MealsBoard } from "./Meals";
import { ErrorLine, TextButton, useNye, type Run } from "./kit";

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

/** Its rows: an organizer says who takes care of each, a guest offers to. */
export function ShoppingLines({ view, run, pending, lines }: P & { lines: ShoppingLine[] }) {
  const me = view.me?.guestId;
  const name = new Map(view.guests.map((g) => [g.id, g.name.split(" ")[0]]));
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
          </li>
        );
        }),
      ])}
    </ul>
  );
}
