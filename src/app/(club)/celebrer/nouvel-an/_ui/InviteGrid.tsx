"use client";

import type { EditionView } from "@/modules/nouvel-an/data";
import { dayLabel } from "./kit";

const pill = (on: boolean) => `min-h-10 rounded-full border px-2.5 text-[0.8rem] sm:px-3 sm:text-sm ${on ? "border-primary/60 bg-primary/15 text-ink" : "border-line text-muted line-through"}`;

/**
 * Meal by meal, what someone is invited to: a row a day, a toggle a meal. A day without any meal is
 * one toggle of its own.
 */
export function InviteGrid({ view, invited, openDays, disabled, onChange }: { view: EditionView; invited: string[]; openDays: string[] | null; disabled?: boolean; onChange: (mealIds: string[], freeDays: string[]) => void }) {
  const on = new Set(invited);
  const free = view.days.filter((d) => !view.meals.some((m) => m.day === d) && (!openDays || openDays.includes(d)));
  const toggleMeal = (id: string) => onChange(view.meals.map((m) => m.id).filter((x) => (x === id ? !on.has(id) : on.has(x))), free);
  const toggleDay = (day: string) => onChange(invited, free.includes(day) ? free.filter((d) => d !== day) : [...free, day]);
  return (
    <div role="group" aria-label="Les repas" className="flex flex-col gap-2">
      {view.days.map((d) => {
        const meals = view.meals.filter((m) => m.day === d);
        return (
          <div key={d} className="grid grid-cols-[5.2rem_1fr] items-center gap-1.5 sm:grid-cols-[6rem_1fr]">
            <span className=" text-sm text-ink">{dayLabel(d)}</span>
            <div className="flex flex-wrap gap-1.5">
            {meals.length ? (
              meals.map((m) => (
                <button key={m.id} type="button" disabled={disabled} aria-pressed={on.has(m.id)} aria-label={`${dayLabel(d)} : ${m.label}`} onClick={() => toggleMeal(m.id)} className={pill(on.has(m.id))}>
                  {m.label}
                </button>
              ))
            ) : (
              <button type="button" disabled={disabled} aria-pressed={free.includes(d)} aria-label={`${dayLabel(d)} : toute la journée`} onClick={() => toggleDay(d)} className={pill(free.includes(d))}>
                La journée
              </button>
            )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
