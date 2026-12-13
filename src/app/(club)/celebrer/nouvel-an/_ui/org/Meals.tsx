"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select, Textarea } from "@/core/ui/components/Field";
import { euros } from "@/core/money";
import type { EditionView } from "@/modules/nouvel-an/data";
import { isCooked } from "@/modules/nouvel-an/domain/dish";
import { MAIN_MOMENTS, MOMENTS } from "@/modules/nouvel-an/domain/template";
import { DishList, MealBody } from "../Meals";
import { Window } from "../Window";
import { DateBadge, dayTone, momentLook, tone } from "../fete";
import { Remove, TextButton, dayLabel } from "../kit";
import { More, Opener, field, s, type P } from "./bits";

type Meal = EditionView["meals"][number];

/** The meals as the guests see their days: a tile each, with how much there is on the table. */
export function Meals({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const meal = view.meals.find((m) => m.id === opened);
  const ideas = view.dishes.filter((d) => d.idea);
  const toKeep = view.dishes.filter((d) => !d.recipeId && !d.idea && isCooked(d)).length;
  const total = view.modules.includes("budget") ? view.dishes.reduce((a, d) => a + d.costCents, 0) : 0;
  return (
    <section className="flex flex-col gap-2.5">
      <p className="text-center text-sm text-muted">{view.meals.length ? "Touche un repas pour voir ce qu'il y a à table" : "Pas encore de repas au programme"}</p>
      {view.over && toKeep > 0 && (
        <Card className="flex flex-col gap-3 p-4">
          <p className="text-sm text-ink">La fête est passée&nbsp;: ses plats peuvent rejoindre les recettes du club.</p>
          <Button type="button" disabled={pending} onClick={() => void run({ type: "keepRecipes" })}>
            Garder {toKeep > 1 ? `les ${toKeep} plats` : "le plat"} dans les recettes
          </Button>
        </Card>
      )}
      {view.days.map((day, n) => {
        const meals = view.meals.filter((m) => m.day === day);
        if (!meals.length) return null;
        return (
          <div key={day} role="group" aria-label={dayLabel(day)} className="fete-block fete-day" style={tone(dayTone(n))}>
            <DateBadge day={day} />
            <div className={`grid flex-1 gap-1.5 sm:gap-2 ${meals.length % 4 === 0 ? "grid-cols-4" : "grid-cols-3"}`}>
              {meals.map((m) => {
                const look = momentLook(m.label);
                const there = view.dishes.filter((d) => d.mealId === m.id && !d.idea).length;
                const words = there ? `${there} prévu${s(there)}` : "rien encore";
                return (
                  <button key={m.id} type="button" aria-haspopup="dialog" aria-label={`${m.label}, ${dayLabel(day)} : ${words}`} onClick={() => setOpened(m.id)} className="fete-tile fete-meal" style={tone(look.colour)}>
                    <span aria-hidden="true">{look.icon}</span>
                    <span className="max-w-full truncate">{m.label === "Petit déjeuner" ? "Petit déj." : m.label}</span>
                    <span className={`text-[0.68rem] ${there ? "font-bold text-ink" : "font-semibold text-muted"}`}>{words}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {total > 0 && <p className="text-center text-sm text-muted">Tous les repas&nbsp;: {euros(total)}</p>}
      {ideas.length > 0 && (
        <Opener icon="💡" title={`${ideas.length} idée${s(ideas.length)} à prendre`} end="Voir" colour="var(--cat-jeux)">
          {view.meals
            .filter((m) => ideas.some((d) => d.mealId === m.id))
            .map((m) => (
              <div key={m.id} className="flex flex-col gap-2">
                <p className="text-sm text-muted">
                  {m.label}, {dayLabel(m.day)}
                </p>
                <DishList view={view} run={run} pending={pending} dishes={ideas.filter((d) => d.mealId === m.id)} />
              </div>
            ))}
        </Opener>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Opener look="soft" icon="🍽️" title="＋ Un autre repas">
          {(close) => <NewMeal view={view} run={run} pending={pending} onDone={close} />}
        </Opener>
        <Opener look="soft" icon="📅" title="📅 Les repas prévus" heading="Les repas prévus">
          <DayMeals view={view} run={run} pending={pending} />
        </Opener>
      </div>
      {meal && (
        <div style={tone(momentLook(meal.label).colour)}>
          <Window key={meal.id} title={`${meal.label}, ${dayLabel(meal.day)}`} icon={momentLook(meal.label).icon} onClose={() => setOpened(null)}>
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted">
                {meal.diners} à table
                {total > 0 ? ` · ${euros(view.dishes.filter((d) => d.mealId === meal.id).reduce((a, d) => a + d.costCents, 0))}` : ""}
              </p>
              <MealBody view={view} run={run} pending={pending} meal={meal} here />
              <More title="✏️ Son menu, le renommer, le déplacer">
                <EditMeal view={view} run={run} pending={pending} meal={meal} />
              </More>
            </div>
          </Window>
        </div>
      )}
    </section>
  );
}

function NewMeal({ view, run, pending, onDone }: P & { onDone: () => void }) {
  const [day, setDay] = useState(view.days[0] ?? "");
  const [moment, setMoment] = useState("");
  const [own, setOwn] = useState("");
  const label = moment === "Autre" ? own : moment;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "meal", id: null, day, label, menu: "" }, "Repas ajouté")) onDone();
      }}
    >
      <label className={field}>
        Quel jour&nbsp;?
        <Select aria-label="Jour du repas" value={day} onChange={(e) => setDay(e.target.value)}>
          {view.days.map((d) => (
            <option key={d} value={d}>
              {dayLabel(d)}
            </option>
          ))}
        </Select>
      </label>
      <label className={field}>
        Quel repas&nbsp;?
        <Select aria-label="Moment du repas" value={moment} onChange={(e) => setMoment(e.target.value)}>
          <option value="">Choisis…</option>
          {MOMENTS.map((m) => (
            <option key={m}>{m}</option>
          ))}
          <option value="Autre">Un autre nom…</option>
        </Select>
      </label>
      {moment === "Autre" && <Input autoFocus aria-label="Nom du repas" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Galette, feu d'artifice…" maxLength={60} />}
      <Button type="submit" disabled={pending || !label.trim()}>
        Ajouter ce repas
      </Button>
    </form>
  );
}

function EditMeal({ view, run, pending, meal }: P & { meal: Meal }) {
  const [label, setLabel] = useState(meal.label);
  const [menu, setMenu] = useState(meal.menu);
  const sameDay = view.meals.filter((x) => x.day === meal.day);
  const at = sameDay.findIndex((x) => x.id === meal.id);
  const dirty = label !== meal.label || menu !== meal.menu;
  return (
    <>
      <label className={field}>
        Le menu, qui cuisine
        <Textarea aria-label={`Menu : ${meal.label}`} value={menu} onChange={(e) => setMenu(e.target.value)} placeholder="Raclette, Camille aux fourneaux…" className="min-h-16" />
      </label>
      <label className={field}>
        Son nom
        <Select aria-label="Moment du repas" value={MOMENTS.includes(label) ? label : "Autre"} onChange={(e) => setLabel(e.target.value === "Autre" ? "" : e.target.value)}>
          {MOMENTS.map((m) => (
            <option key={m}>{m}</option>
          ))}
          <option value="Autre">Un autre nom…</option>
        </Select>
      </label>
      {!MOMENTS.includes(label) && <Input aria-label="Nom du repas" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Nom du repas" maxLength={60} />}
      <Button type="button" disabled={pending || !dirty || !label.trim()} onClick={() => void run({ type: "meal", id: meal.id, day: meal.day, label, menu }, "Repas enregistré")}>
        Enregistrer le repas
      </Button>
      <div className="flex flex-wrap items-center gap-2">
        {sameDay.length > 1 && (
          <>
            <TextButton aria-label={`Monter : ${meal.label}, ${dayLabel(meal.day)}`} disabled={pending || at === 0} onClick={() => void run({ type: "moveMeal", id: meal.id, dir: -1 })}>
              ↑ Plus tôt
            </TextButton>
            <TextButton aria-label={`Descendre : ${meal.label}, ${dayLabel(meal.day)}`} disabled={pending || at === sameDay.length - 1} onClick={() => void run({ type: "moveMeal", id: meal.id, dir: 1 })}>
              ↓ Plus tard
            </TextButton>
          </>
        )}
        <Remove label="Retirer ce repas" confirmLabel={`Retirer « ${meal.label} »`} onConfirm={() => run({ type: "removeMeal", id: meal.id })} />
      </div>
    </>
  );
}

/** Each day's breakfast, lunch and dinner: one switches off what isn't planned. */
function DayMeals({ view, run, pending }: P) {
  // Switching off a meal that has a menu or dishes asks first.
  const [drop, setDrop] = useState<string | null>(null);
  const filled = (m: Meal) => !!m.menu.trim() || view.dishes.some((d) => d.mealId === m.id);
  return (
    <>
      <p className="text-sm text-muted">Éteins ce qui n&apos;est pas prévu&nbsp;: les invités ne le verront pas.</p>
      {view.days.map((day, n) => {
        const asked = view.meals.find((m) => m.id === drop && m.day === day);
        return (
          <div key={day} role="group" aria-label={dayLabel(day)} className="flex flex-col gap-2" style={tone(dayTone(n))}>
            <div className="fete-block fete-day">
              <DateBadge day={day} />
              <div className="grid flex-1 grid-cols-3 gap-1.5 sm:gap-2">
                {MAIN_MOMENTS.map((label) => {
                  const meal = view.meals.find((m) => m.day === day && m.label === label);
                  const look = momentLook(label);
                  return (
                    <label key={label} className="fete-tile fete-check" style={tone(look.colour)}>
                      <input
                        type="checkbox"
                        aria-label={`Prévu : ${label}, ${dayLabel(day)}`}
                        checked={!!meal}
                        disabled={pending}
                        onChange={() => {
                          if (!meal) void run({ type: "meal", id: null, day, label, menu: "" });
                          else if (filled(meal)) setDrop(meal.id);
                          else void run({ type: "removeMeal", id: meal.id });
                        }}
                      />
                      <span aria-hidden="true">{look.icon}</span>
                      {label === "Petit déjeuner" ? "Petit déj." : label}
                    </label>
                  );
                })}
              </div>
            </div>
            {asked && (
              <div className="flex flex-col gap-2 rounded-2xl border border-line p-3">
                <p className="text-sm text-ink">« {asked.label} » a déjà un menu ou des plats, qui partiront avec.</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending}
                    onClick={() => {
                      setDrop(null);
                      void run({ type: "removeMeal", id: asked.id });
                    }}
                  >
                    Retirer ce repas
                  </Button>
                  <TextButton onClick={() => setDrop(null)}>Le garder</TextButton>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
