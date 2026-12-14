"use client";

import Link from "next/link";
import { useState } from "react";
import { useLongPoll } from "@/app/(killer)/killer/useLongPoll";
import { ROOM_NAMES, SAY_MAX, WINGS, spotsIn, type DemoAction, type DemoView } from "@/modules/loups/demo/state";
import { demoAction } from "../actions";

/** The phone of the demonstration: everything on one page, in the order one shows it. */
export function Remote({ initial }: { initial: DemoView }) {
  const { data } = useLongPoll<DemoView>("/api/scenario/demo/poll", initial);
  const [mine, setMine] = useState<DemoView>(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [lost, setLost] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // The answer to one's own gesture often comes before the poll's.
  const s = data && data.version > mine.version ? data : mine;

  const act = async (action: DemoAction) => {
    setBusy(true);
    setConfirming(false);
    try {
      const next = await demoAction(action);
      setLost(!next);
      if (next) setMine(next);
    } catch {
      setLost(true);
    } finally {
      setBusy(false);
    }
  };
  const button = (label: string, action: DemoAction, look = "", on = false) => (
    <button type="button" disabled={busy} aria-pressed={on} onClick={() => void act(action)} className={`scn-btn min-h-12 text-sm ${on ? "scn-btn-on" : look}`}>
      {label}
    </button>
  );
  const title = (value: string) => <h2 className="scn-vt mt-5 mb-2 text-xl text-[var(--scn-ice)]">{value}</h2>;

  return (
    <div className="mx-auto max-w-md px-4 pt-4 pb-10">
      <Link href="/jeux/loups/scenarios" className="inline-block py-2 text-sm text-[var(--scn-muted)] underline">
        ← Scénarios spéciaux
      </Link>
      <h1 className="scn-vt text-3xl text-[var(--scn-ice)]">STATION TÉMOIN</h1>
      <p className="sticky top-0 z-10 -mx-4 mt-2 border-y border-[var(--scn-line)] bg-[var(--scn-panel)] px-4 py-2 text-sm text-[var(--scn-txt)]" aria-live="polite">
        {lost ? "La connexion a sauté. Le clavier de l’ordinateur prend le relais." : `À l’écran : ${s.line}`}
      </p>

      {title("Le courant")}
      <div className="grid grid-cols-2 gap-2">
        {button("💡 Allumer la base", { t: "power", on: true }, "scn-btn-primary", s.power)}
        {button("🔦 Couper le courant", { t: "power", on: false }, "", !s.power)}
      </div>

      {title("Les salles")}
      <ul className="flex flex-col gap-2">
        {WINGS.map((w) => {
          const open = s.doors.includes(w);
          return (
            <li key={w} className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
              <span className="text-[var(--scn-txt)]">{ROOM_NAMES[w]}</span>
              {button(open ? "Fermer" : "Ouvrir", { t: "door", room: w })}
              {button(s.at === w && s.near ? "On y est" : "Entrer", { t: "go", room: w }, open ? "scn-btn-primary" : "", s.at === w && s.near)}
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-xs text-[var(--scn-muted)]">« Entrer » devant une porte fermée : l’accès est refusé, ça fait son effet.</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {button("Entrer dans le dôme", { t: "go", room: "dome" }, "", s.at === "dome" && s.near)}
        {button("🗺️ Voir tout le plan", { t: "plan" }, "", !s.near)}
      </div>

      {title(`Fouiller : ${ROOM_NAMES[s.at].toLowerCase()}`)}
      <div className="flex flex-col gap-2">
        {spotsIn(s.at).map((p, i) => (
          <button key={p.id} type="button" disabled={busy} onClick={() => void act({ t: "search", spot: p.id })} className="scn-btn min-h-12 text-left text-sm">
            {i + 1}. {p.label} {p.find ? "★" : ""} {s.searched.includes(p.id) ? "✓" : ""}
          </button>
        ))}
      </div>
      <p className="mt-1 text-xs text-[var(--scn-muted)]">★ : il y a un objet à trouver. Les numéros sont ceux de l’écran.</p>

      {title("Dehors")}
      <div className="grid grid-cols-3 gap-2">
        {button("Calme", { t: "weather", weather: "calme" }, "", s.weather === "calme")}
        {button("🌨️ Blizzard", { t: "weather", weather: "blizzard" }, "", s.weather === "blizzard")}
        {button("🌌 Aurore", { t: "weather", weather: "aurore" }, "", s.weather === "aurore")}
      </div>

      {title("Intrusion")}
      {!s.intruder ? (
        <div className="grid grid-cols-2 gap-2">
          {button("🚨 Par le garage", { t: "intrude", from: "garage" }, "scn-btn-danger")}
          {button("🚨 Par la serre", { t: "intrude", from: "serre" }, "scn-btn-danger")}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {!s.intruder.penguin && button("🐧 C’était un manchot", { t: "penguin" }, "scn-btn-primary")}
          {button("Faire disparaître", { t: "gone" })}
        </div>
      )}

      {title("Écrire à l’écran")}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          void act({ t: "say", text });
          setText("");
        }}
      >
        <input value={text} maxLength={SAY_MAX} onChange={(e) => setText(e.target.value)} aria-label="Le texte à écrire à l’écran" placeholder="Qui ouvre la porte ?" className="min-h-12 min-w-0 flex-1 rounded-lg border border-[var(--scn-line)] bg-[var(--scn-card)] px-3 text-base text-[var(--scn-txt)]" />
        <button type="submit" disabled={busy || !text.trim()} className="scn-btn scn-btn-primary min-h-12 text-sm">
          Afficher
        </button>
      </form>

      {title("Avant de commencer")}
      {confirming ? (
        <div className="grid grid-cols-2 gap-2">
          {button("Remettre à zéro", { t: "reset" }, "scn-btn-danger")}
          <button type="button" className="scn-btn min-h-12 text-sm" onClick={() => setConfirming(false)}>
            Garder comme ça
          </button>
        </div>
      ) : (
        <button type="button" className="scn-btn min-h-12 w-full text-sm" onClick={() => setConfirming(true)}>
          Remettre la station à zéro
        </button>
      )}
      <details className="mt-4 text-sm text-[var(--scn-txt)]">
        <summary className="cursor-pointer py-2">Si le téléphone lâche : le clavier de l’ordinateur</summary>
        <ul className="mt-1 flex flex-col gap-1 text-[var(--scn-muted)]">
          <li>L : le courant</li>
          <li>1 à 6 ({WINGS.map((w) => ROOM_NAMES[w].toLowerCase()).join(", ")}) : ouvrir la porte, puis entrer</li>
          <li>0 : le dôme ; P : tout le plan</li>
          <li>F : fouiller l’endroit suivant</li>
          <li>B : blizzard ; A : aurore</li>
          <li>I : intrusion, puis manchot, puis plus rien</li>
        </ul>
      </details>
    </div>
  );
}
