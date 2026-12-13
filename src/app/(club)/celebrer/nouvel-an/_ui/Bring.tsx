"use client";

import { useState } from "react";
import { Card } from "@/core/ui/components/Card";
import { Button } from "@/core/ui/components/Button";
import { Input } from "@/core/ui/components/Field";
import { SectionTitle } from "@/core/ui/components/Heading";
import type { EditionView } from "@/modules/nouvel-an/data";
import { daysOf } from "@/modules/nouvel-an/domain/plan";
import { Remove, TextButton, dayLabel, type Run } from "./kit";

type Meal = EditionView["meals"][number];

/**
 * What people bring to one meal, the ideas nobody took yet, and the box to add one. `me`: whose it is
 * (null: an organizer adds ideas); `forName`: an organizer filling in someone else's sheet.
 */
export function BringBox({ view, run, pending, meal, me, forName }: { view: EditionView; run: Run; pending: boolean; meal: Meal; me: string | null; forName?: string }) {
  const [text, setText] = useState("");
  const rows = view.bring.filter((b) => b.mealId === meal.id && (!forName || !b.guestId || b.guestId === me));
  const theirs = forName && me ? { guestId: me } : {};
  const add = async (idea: boolean) => {
    if (await run({ type: "bring", mealId: meal.id, text, idea, ...theirs })) setText("");
  };
  return (
    <div className="mt-2 flex flex-col gap-1.5 text-sm">
      {rows.map((b) => (
        <div key={b.id} className="flex flex-wrap items-center justify-between gap-2">
          <span className={b.guestId ? "text-ink" : "text-muted"}>
            {b.guestId ? <strong className="font-semibold">{b.guestId === me && !forName ? "Toi" : (b.guestName ?? "?").split(" ")[0]}</strong> : "Idée"} : {b.text}
          </span>
          <span className="flex items-center gap-3">
            {!b.guestId && me && (
              <TextButton disabled={pending} onClick={() => void run({ type: "takeBring", id: b.id, on: true, ...theirs })}>
                {forName ? `${forName} s'en charge` : "Je m'en charge"}
              </TextButton>
            )}
            {b.guestId && b.guestId === me && b.text && (
              <TextButton disabled={pending} onClick={() => void run({ type: "takeBring", id: b.id, on: false })}>
                Le laisser à quelqu&apos;un
              </TextButton>
            )}
            {(b.guestId === me || !b.guestId || view.organizer) && <Remove label="Retirer" confirmLabel={`Retirer « ${b.text} »`} onConfirm={() => void run({ type: "removeBring", id: b.id })} />}
          </span>
        </div>
      ))}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (me) void add(false);
          else void add(true);
        }}
      >
        <Input aria-label={`Ce qui est ramené : ${meal.label}`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Une salade de fruits, un paquet de chips…" className="min-w-48 flex-1" maxLength={120} />
        {me && (
          <Button type="submit" variant="ghost" disabled={pending || !text.trim()}>
            {forName ? `${forName} ramène` : "Je ramène"}
          </Button>
        )}
        <Button type="button" variant="ghost" disabled={pending || !text.trim()} onClick={() => void add(true)}>
          Proposer comme idée
        </Button>
      </form>
    </div>
  );
}

/** The guest's meals: which ones they come to, and what they bring to each. Hidden when neither is on. */
export function MyMeals({ view, run, pending }: { view: EditionView; run: Run; pending: boolean }) {
  const me = view.guests.find((g) => g.id === view.me?.guestId);
  const byMeal = view.modules.includes("presence");
  const bring = view.modules.includes("bring");
  if (!me || me.answer === "no" || (!byMeal && !bring) || !view.meals.length) return null;
  const mine = daysOf({ days: me.days }, view.days);
  const attended = new Set(me.meals ?? view.meals.map((m) => m.id));
  const toggle = (id: string) => {
    const next = new Set(attended);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    void run({ type: "answer", meals: view.meals.filter((m) => next.has(m.id)).map((m) => m.id) });
  };
  return (
    <section>
      <SectionTitle>Tes repas</SectionTitle>
      <p className="mt-1 text-sm text-muted">
        {byMeal ? "Coche ceux où tu es à table : ça donne le nombre de convives. " : ""}
        {bring ? "Dis ce que tu ramènes, ou laisse une idée à quelqu'un d'autre." : ""}
      </p>
      <div className="mt-3 flex flex-col gap-3">
        {view.days
          .filter((d) => mine.includes(d))
          .map((d) => {
            const meals = view.meals.filter((m) => m.day === d && (!byMeal || me.invitedTo.includes(m.id)));
            if (!meals.length) return null;
            return (
              <Card key={d} className="p-4">
                <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">{dayLabel(d)}</p>
                <ul className="mt-2 flex flex-col gap-3">
                  {meals.map((m) => {
                    const here = !byMeal || attended.has(m.id);
                    return (
                      <li key={m.id} className="border-t border-line-soft pt-2 first:border-0 first:pt-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {byMeal ? (
                            <label className="flex min-h-11 items-center gap-2.5 font-semibold text-ink">
                              <input type="checkbox" checked={here} disabled={pending} onChange={() => toggle(m.id)} />
                              {m.label}
                            </label>
                          ) : (
                            <span className="font-semibold text-ink">{m.label}</span>
                          )}
                          <span className="text-xs text-muted">{m.diners} à table</span>
                        </div>
                        {bring && (here || view.bring.some((b) => b.mealId === m.id)) && <BringBox view={view} run={run} pending={pending} meal={m} me={here ? me.id : null} />}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
      </div>
    </section>
  );
}
