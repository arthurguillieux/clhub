"use client";

import { useState } from "react";
import type { EditionView } from "@/modules/nouvel-an/data";
import { waiting, waitingByTab } from "@/modules/nouvel-an/domain/waiting";
import { nyeOrgAction } from "../actions";
import { Banner, tone } from "./fete";
import { ErrorLine, LastError, useNye } from "./kit";
import { Beds } from "./org/Beds";
import { Budget } from "./org/Budget";
import { Guests } from "./org/Guests";
import { Lists } from "./org/Lists";
import { Meals } from "./org/Meals";
import { Settings } from "./org/Settings";
import { Tasks } from "./org/Tasks";

type Tab = "invites" | "repas" | "courses" | "couchage" | "missions" | "budget" | "reglages";
const TABS: { id: Tab; label: string; icon: string; colour: string; shown: (v: EditionView) => boolean }[] = [
  { id: "invites", label: "Invités", icon: "👥", colour: "var(--cat-menage)", shown: () => true },
  { id: "repas", label: "Repas", icon: "🍽️", colour: "var(--cat-bricolage)", shown: () => true },
  { id: "courses", label: "Courses", icon: "🛒", colour: "var(--cat-jardinage)", shown: (v) => v.modules.includes("lists") || v.meals.length > 0 },
  { id: "couchage", label: "Couchage", icon: "🛏️", colour: "var(--cat-festif)", shown: (v) => v.modules.includes("sleep") },
  { id: "missions", label: "Missions", icon: "🎯", colour: "var(--accent)", shown: (v) => v.modules.includes("missions") },
  { id: "budget", label: "Budget", icon: "💶", colour: "var(--cat-jeux)", shown: (v) => v.modules.includes("budget") },
];

/**
 * The organizers' side, with the guests' page as a model (Arthur, 13/12/2026: « aussi agréable et
 * cool à gérer »): what waits for them first, one thing at a time, short lines, the detail in a window.
 */
export function OrgPanel({ initialView }: { initialView: EditionView }) {
  const { view, pending, error, clear, run } = useNye(initialView, (input) => nyeOrgAction(initialView.code, input));
  const [chosen, setChosen] = useState<Tab>("invites");
  const setTab = (t: Tab) => {
    clear();
    setChosen(t);
  };
  const shown = TABS.filter((t) => t.shown(view));
  const tab = chosen === "reglages" || shown.some((t) => t.id === chosen) ? chosen : "invites";
  const me = view.guests.find((g) => g.id === view.me?.guestId);
  const todo: Partial<Record<Tab, number>> = waitingByTab(waiting(view));
  const left = Object.values(todo).reduce((a, n) => a + n, 0);
  const p = { view, run, pending };
  return (
    <LastError value={{ error, clear }}>
      <div className="fete mt-2 flex flex-col gap-2.5 sm:mt-3 sm:gap-4" style={tone(TABS.find((t) => t.id === tab)?.colour ?? "var(--cat-menage)")} aria-busy={pending}>
        <Banner title={view.title} days={view.days}>
          <button type="button" aria-label="Réglages" aria-pressed={tab === "reglages"} onClick={() => setTab(tab === "reglages" ? "invites" : "reglages")} className="fete-gear">
            <span aria-hidden="true">⚙️</span>
          </button>
        </Banner>
        <p className="text-center text-[0.95rem] text-balance text-ink sm:text-base">
          Salut{me ? " " : ""}
          {me && <strong>{me.name.split(" ")[0]}</strong>},{" "}
          {left ? (
            <strong>{left > 1 ? `${left} choses t'attendent` : "une chose t'attend"}</strong>
          ) : view.guests.length <= 1 ? (
            "il ne manque que les invités !"
          ) : (
            "tout roule, ready to party\u00a0!\u00a0🎉"
          )}
        </p>
        <nav aria-label="Organisation" className="sticky top-0 z-10 -mx-1 grid auto-cols-fr grid-flow-col gap-1.5 bg-ground/95 px-1 py-0.5 backdrop-blur sm:gap-2 sm:py-2">
          {shown.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className="fete-tile fete-nav" style={tone(t.colour)} data-todo={todo[t.id] || undefined}>
              <span aria-hidden="true">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <ErrorLine error={error} />
        {tab === "invites" && <Guests {...p} />}
        {tab === "repas" && <Meals {...p} />}
        {tab === "courses" && <Lists {...p} />}
        {tab === "couchage" && <Beds {...p} />}
        {tab === "missions" && <Tasks {...p} />}
        {tab === "budget" && <Budget {...p} />}
        {tab === "reglages" && <Settings {...p} />}
      </div>
    </LastError>
  );
}
