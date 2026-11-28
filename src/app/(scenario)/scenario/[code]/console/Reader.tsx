"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ConsoleView } from "@/modules/loups/scenarios/data";
import type { PublicScenario } from "@/modules/loups/scenarios/types";
import { gestureAction } from "@/modules/loups/scenarios/guide";
import { alive, carried, contagionActive, immune, type Action } from "@/modules/loups/scenarios/engine";
import { buildThread, flatThread, nextKey, type ThreadGroup, type ThreadItem } from "@/modules/loups/scenarios/menu";
import type { Act } from "./controls";
import { DEFAULT_TEXTS, blocks, deadHolders, faultVariant, inline, pickVariant, resolveTexts, textVars, type ReadText } from "@/modules/loups/scenarios/texts";

const SIZE_KEY = "scn-reader-size";
const SIZES = [17, 19, 21, 24, 28, 32, 38];

const readSize = () => {
  try {
    const n = Number(localStorage.getItem(SIZE_KEY));
    return SIZES.includes(n) ? n : 21;
  } catch {
    return 21;
  }
};

/** The texts in force on this phone: the evening's file and its hand edits, loaded with the console. */
export function useTexts(view: ConsoleView): ReadText[] {
  return useMemo(() => resolveTexts(view.setup.texts?.imported, view.setup.texts?.edited), [view.setup.texts]);
}

const MENU = DEFAULT_TEXTS.menu ?? [];

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      // Private window: kept for this time only.
    }
  },
};

/** Where the evening is in the thread, from the journal: the phase's own place, read first when the phone doesn't know better. */
function placeOf(groups: ThreadGroup[], s: ConsoleView["state"]): string | null {
  const all = flatThread(groups);
  const first = (pred: (x: ThreadItem) => boolean) => all.find(pred)?.key ?? null;
  const part = (n: number) => groups.find((g) => g.part === n);
  if (s.phase === "welcome") return first((x) => x.id === "IG-01");
  if (s.phase === "bus") return first((x) => x.id === (s.loop === 1 ? "I1-01" : "I2-01"));
  if (s.phase === "arrival") return first((x) => x.id === (s.loop === 1 ? "I1-02" : "I2-03"));
  if ((s.phase === "night" || s.phase === "day") && part(s.loop)) return first((x) => x.part === s.loop && x.day === s.round && x.slot === (s.phase === "night" ? "nuit" : "jour"));
  if (s.phase === "good") return first((x) => x.id === "CG-01");
  if (s.phase === "bad") return first((x) => x.id === "CG-02");
  return null;
}

/** Whether the phone's place still belongs to the moment of the evening (else the evening has moved on). */
function samePlace(item: ThreadItem | undefined, s: ConsoleView["state"]): boolean {
  if (!item) return false;
  if (s.phase === "night" || s.phase === "day") return item.part === s.loop && item.day === s.round && item.slot === (s.phase === "night" ? "nuit" : "jour");
  return item.part === null;
}

/**
 * « Le menu narratif » (V1.5 §1.1): the text to read aloud, full screen on the phone, in the dark, and
 * where it stands in the evening's thread — Précédent / Suivant along it (Suivant follows the text's
 * `ensuite`), the room's choices at a crossroads, the endings to choose, the whole thread to jump
 * anywhere (and « Ajouter une journée »), the library at hand. Reading changes nothing in the evening;
 * the gestures and the game's moves on a text are buttons. The command bar stays above it.
 */
export function Reader({
  def,
  view,
  code,
  start,
  variant,
  onClose,
  act,
  move,
  onLaunch,
}: {
  def: PublicScenario;
  view: ConsoleView;
  code: string;
  start?: string;
  variant?: string | null;
  onClose: () => void;
  /** The gestures written in the texts (décor from the BASE face's point of view: they validate nothing). */
  act?: Act;
  /** The game's moves on a text (the patient zero, the contagion, the exile…). */
  move?: Act;
  onLaunch?: () => void;
}) {
  const texts = useTexts(view);
  const s = view.state;
  const menu = MENU;
  const daysKey = `scn-reader-days-${code}`;
  const placeKey = `scn-reader-place-${code}`;
  const [extra, setExtra] = useState<Record<number, number>>(() => {
    try {
      return JSON.parse(store.get(daysKey) ?? "{}") as Record<number, number>;
    } catch {
      return {};
    }
  });
  // A part shows its days at the start, those added by hand, and those already played.
  const days = useMemo(() => {
    const out: Record<number, number> = {};
    let part = 0;
    menu.forEach((m, index) => {
      if (!m.journees) return;
      part += 1;
      out[index] = Math.max(m.journees_au_depart ?? 3, extra[index] ?? 0, s.loop === part ? s.round : 0);
    });
    return out;
  }, [menu, extra, s.loop, s.round]);
  const groups = useMemo(() => buildThread(menu, days), [menu, days]);
  const all = useMemo(() => flatThread(groups), [groups]);
  const [key, setKey] = useState<string | null>(() => {
    const saved = store.get(placeKey);
    const item = all.find((x) => x.key === saved);
    return samePlace(item, s) ? saved : (placeOf(groups, s) ?? saved ?? all[0]?.key ?? null);
  });
  // A text out of the thread (the library, a crossroads' hiding place, an ending): read, then back to the thread.
  const [aside, setAside] = useState<string | null>(start ?? null);
  const [view_, setView] = useState<"text" | "thread" | "library">("text");
  const [forced, setForced] = useState(variant ?? null);
  const [size, setSize] = useState(readSize);
  const scroller = useRef<HTMLDivElement>(null);

  // The screen stays awake while a text is open (silently, where the browser allows it).
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const take = () =>
      navigator.wakeLock
        ?.request("screen")
        .then((l) => {
          if (gone) void l.release();
          else lock = l;
        })
        .catch(() => undefined);
    void take();
    const again = () => document.visibilityState === "visible" && void take();
    document.addEventListener("visibilitychange", again);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", again);
      void lock?.release().catch(() => undefined);
    };
  }, []);

  const zoom = (d: number) => {
    const next = SIZES[Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(size) + d))]!;
    setSize(next);
    store.set(SIZE_KEY, String(next));
  };
  const go = (k: string | null) => {
    if (!k) return;
    setForced(null);
    setAside(null);
    setKey(k);
    store.set(placeKey, k);
    setView("text");
    scroller.current?.scrollTo({ top: 0 });
  };
  const openAside = (id: string) => {
    setForced(null);
    setAside(id);
    setView("text");
    scroller.current?.scrollTo({ top: 0 });
  };
  // A crossroads' choice: the text in the same moment if it's there, else apart.
  const follow = (id: string) => {
    const here = all.find((x) => x.key === key);
    const same = all.find((x) => x.id === id && here && x.entry === here.entry && x.day === here.day && x.slot === here.slot);
    if (same) go(same.key);
    else openAside(id);
  };
  const addDay = (entry: number) => {
    const next = { ...extra, [entry]: (days[entry] ?? 3) + 1 };
    setExtra(next);
    store.set(daysKey, JSON.stringify(next));
  };

  const touch = useRef<number | null>(null);
  const item = all.find((x) => x.key === key);
  const id = aside ?? item?.id;
  const text = texts.find((t) => t.id === id);
  const group = groups.find((g) => item && g.items.includes(item));
  const where = aside ? "Hors du fil" : group ? (group.part ? `Partie ${group.part} · ${group.label}` : group.title) : "";
  const at = item ? all.indexOf(item) : -1;
  const next = aside ? (text?.ensuite ? nextKey(groups, item?.key ?? "", text.ensuite, s.loop) : null) : item ? nextKey(groups, item.key, text?.ensuite, item.part ?? s.loop) : null;
  // The endings: the menu's choice comes right after the last text of a part's days.
  const endings = groups.find((g) => g.choices && group && g.entry === group.entry + 1 && at === all.filter((x) => x.entry <= group.entry).length - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Texte à lire"
      className="fixed inset-x-0 top-0 bottom-[4.75rem] z-[60] flex flex-col bg-black text-[#eef4f8]"
      onTouchStart={(e) => (touch.current = (scroller.current?.scrollTop ?? 0) <= 0 ? e.touches[0]!.clientY : null)}
      onTouchEnd={(e) => {
        if (touch.current !== null && e.changedTouches[0]!.clientY - touch.current > 140) onClose();
        touch.current = null;
      }}
    >
      <div className="flex items-center gap-1.5 border-b border-[#1d2a33] px-2 py-1.5">
        <button type="button" className="scn-btn min-h-10 px-3 text-xs" onClick={() => zoom(-1)} aria-label="Texte plus petit">
          A−
        </button>
        <button type="button" className="scn-btn min-h-10 px-3 text-xs" onClick={() => zoom(1)} aria-label="Texte plus grand">
          A+
        </button>
        <button type="button" aria-pressed={view_ === "thread"} className={`scn-btn min-h-10 flex-1 px-2 text-xs ${view_ === "thread" ? "scn-btn-on" : ""}`} onClick={() => setView(view_ === "thread" ? "text" : "thread")}>
          Le fil
        </button>
        <button type="button" aria-pressed={view_ === "library"} className={`scn-btn min-h-10 flex-1 px-2 text-xs ${view_ === "library" ? "scn-btn-on" : ""}`} onClick={() => setView(view_ === "library" ? "text" : "library")}>
          Bibliothèque
        </button>
        <button type="button" className="scn-btn scn-btn-primary min-h-10 px-4 text-sm" onClick={onClose}>
          Masquer
        </button>
      </div>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {view_ === "thread" ? (
          <Thread groups={groups} current={key} texts={texts} onPick={go} onAddDay={addDay} menu={menu} />
        ) : view_ === "library" ? (
          <Library texts={texts} onPick={openAside} />
        ) : !id ? (
          <p className="text-[var(--scn-muted)]">Choisis un texte dans « Le fil » ou la « Bibliothèque ».</p>
        ) : !text ? (
          <p className="scn-vt text-2xl text-[var(--scn-amber)]">Texte à écrire : {id}</p>
        ) : (
          <>
            <p className="mb-2 text-[0.7rem] tracking-[0.18em] text-[var(--scn-muted)] uppercase">{where}</p>
            <Text text={text} view={view} size={size} force={forced} def={def} act={act} />
            {text.carrefour && (
              <section aria-label="Le carrefour" className="mt-5 flex flex-col gap-1.5">
                <p className="text-[0.66rem] font-bold tracking-[0.2em] text-[var(--scn-ice)]">CE QUE CHOISIT LA SALLE</p>
                {text.carrefour.map((c) => (
                  <button key={c.vers} type="button" className="scn-btn text-left" onClick={() => follow(c.vers)}>
                    {c.choix}
                    <small>
                      {c.vers} · {texts.find((t) => t.id === c.vers)?.titre ?? ""}
                    </small>
                  </button>
                ))}
              </section>
            )}
            <Moves id={text.id} def={def} view={view} move={move} onLaunch={onLaunch} />
            <Guide key={text.id} text={text} def={def} view={view} act={act} />
            {endings?.choices && (
              <section aria-label="La fin de la partie" className="mt-6 flex flex-col gap-1.5 border-t border-[#1d2a33] pt-4">
                <p className="text-[0.66rem] font-bold tracking-[0.2em] text-[var(--scn-amber)]">{endings.title.toUpperCase()} : QUELLE FIN ?</p>
                {endings.choices.map((c) => (
                  <button key={c.texte} type="button" className="scn-btn text-left" onClick={() => openAside(c.texte)}>
                    {c.titre}
                    <small>{c.texte}</small>
                  </button>
                ))}
              </section>
            )}
          </>
        )}
      </div>

      {view_ === "text" && (
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-t border-[#1d2a33] px-2 py-1.5">
          <button type="button" className="scn-btn min-h-11 text-xs" disabled={!aside && at <= 0} onClick={() => (aside ? go(key) : go(all[at - 1]?.key ?? null))}>
            {aside ? "↩ Retour au fil" : "← Précédent"}
            {!aside && at > 0 && <small>{all[at - 1]?.id}</small>}
          </button>
          <span className="text-xs text-[var(--scn-muted)] tabular-nums">{item ? `${at + 1} / ${all.length}` : ""}</span>
          <button type="button" className="scn-btn min-h-11 text-xs" disabled={!next} onClick={() => go(next)}>
            Suivant →{next && <small>{all.find((x) => x.key === next)?.id}</small>}
          </button>
        </div>
      )}
    </div>
  );
}

/** The whole thread, to jump anywhere: the introductions, each part's nights and days, the endings, the conclusion. */
function Thread({ groups, current, texts, onPick, onAddDay, menu }: { groups: ThreadGroup[]; current: string | null; texts: ReadText[]; onPick: (k: string) => void; onAddDay: (entry: number) => void; menu: NonNullable<typeof DEFAULT_TEXTS.menu> }) {
  const titleOf = (id: string) => texts.find((t) => t.id === id)?.titre ?? "";
  const entries = [...new Set(groups.map((g) => g.entry))];
  return (
    <div className="flex flex-col gap-4">
      {entries.map((entry) => {
        const mine = groups.filter((g) => g.entry === entry);
        return (
          <section key={entry} className="flex flex-col gap-2">
            <p className="scn-head">{menu[entry]?.titre.toUpperCase()}</p>
            {mine.map((g) => (
              <div key={g.key} className="flex flex-col gap-1">
                {g.part && <p className="text-xs font-bold tracking-[0.14em] text-[var(--scn-ice)]">{g.label.toUpperCase()}</p>}
                {g.choices && <p className="text-xs text-[var(--scn-muted)]">Une fin au choix : {g.choices.map((c) => c.titre.toLowerCase()).join(", ")}.</p>}
                {g.items.map((x) => (
                  <button key={x.key} type="button" aria-current={x.key === current} className={`scn-btn text-left text-sm ${x.key === current ? "scn-btn-on" : ""}`} onClick={() => onPick(x.key)}>
                    <span className="text-[var(--scn-muted)]">{x.id}</span> {titleOf(x.id)}
                    {texts.find((t) => t.id === x.id)?.statut === "à reprendre" && <small>à reprendre</small>}
                  </button>
                ))}
              </div>
            ))}
            {menu[entry]?.ajouter_une_journee && (
              <button type="button" className="scn-btn scn-btn-amber" onClick={() => onAddDay(entry)}>
                + Ajouter une journée
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** The library (V1.5): the places, the searches, the password, Marga, the faults — out of the thread, at hand at any moment. */
function Library({ texts, onPick }: { texts: ReadText[]; onPick: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const shelves = DEFAULT_TEXTS.bibliotheque ?? {};
  const titleOf = (id: string) => texts.find((t) => t.id === id)?.titre ?? "";
  return (
    <div className="flex flex-col gap-4">
      {Object.entries(shelves).map(([shelf, ids]) => (
        <section key={shelf} className="flex flex-col gap-1">
          <p className="scn-head">{shelf === "marga_failles" ? "MARGA ET LES FAILLES" : "LIEUX, FOUILLES, MOT DE PASSE"}</p>
          {ids.map((id) => (
            <button key={id} type="button" className="scn-btn text-left text-sm" onClick={() => onPick(id)}>
              <span className="text-[var(--scn-muted)]">{id}</span> {titleOf(id)}
            </button>
          ))}
        </section>
      ))}
      <AllTexts texts={texts} query={query} setQuery={setQuery} onPick={onPick} />
    </div>
  );
}

/**
 * The game's moves on the text that asks for them (V1.5, answer 11): the patient zero on N-02, the seer
 * on N-04, the contagion on N-05, the victim on N-07, the day on N-10, the exile on J-11, the shot on
 * J-14, an object's holder on J-07 and J-08, the medal on J-13, Δ's box on I1-10, the confirmation on I2-04.
 */
function Moves({ id, def, view, move, onLaunch }: { id: string; def: PublicScenario; view: ConsoleView; move?: Act; onLaunch?: () => void }) {
  const s = view.state;
  const params = view.setup.params;
  const [pick, setPick] = useState("");
  const [thing, setThing] = useState("");
  if (!move) return null;
  const living = alive(s);
  const freeOnes = living.filter((p) => carried(def, s, p.id).length === 0);
  const run = async (a: Action) => {
    if (!(await move(a))) setPick("");
  };
  const box = (children: React.ReactNode) => (
    <section aria-label="Dans la console" className="mt-5 flex flex-col gap-1.5 rounded-xl border border-[var(--scn-amber)] p-3 text-sm">
      <p className="text-[0.66rem] font-bold tracking-[0.2em] text-[var(--scn-amber)]">DANS LA CONSOLE</p>
      {children}
    </section>
  );
  const select = (label: string, players: { id: string; name: string; room: number }[]) => (
    <select aria-label={label} value={pick} onChange={(e) => setPick(e.target.value)} className="scn-field">
      <option value="">{label}…</option>
      {players.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} · ch. {p.room}
        </option>
      ))}
    </select>
  );
  const button = (label: string, a: Action | null, danger = false) => (
    <button type="button" className={`scn-btn ${danger ? "scn-btn-danger" : "scn-btn-primary"}`} disabled={!a} onClick={() => a && void run(a)}>
      {label}
    </button>
  );
  if (id === "I1-01" && view.status === "setup" && onLaunch) return box(<><button type="button" className="scn-btn scn-btn-amber" onClick={onLaunch}>▶ Lancer la partie<small>le bus démarre : la préparation ne change plus</small></button></>);
  if (view.status !== "live") return null;
  if (id === "N-02" && s.phase === "night" && s.round === 1)
    return box(<>{select("Patient zéro (jamais le chef)", living.filter((p) => !immune(s, params, p.id)))}{button(s.patientZero ? "Changer le patient zéro" : "Désigner le patient zéro", pick ? { t: "patientZero", player: pick } : null, true)}{s.patientZero && <p className="text-xs">Patient zéro : {s.players.find((p) => p.id === s.patientZero)?.name}</p>}</>);
  if (id === "N-04" && s.phase === "night")
    return box(
      <>
        <select aria-label="Chambre révélée" value={pick} onChange={(e) => setPick(e.target.value)} className="scn-field">
          <option value="">Chambre…</option>
          {[...s.players].sort((a, b) => a.room - b.room).map((p) => (
            <option key={p.id} value={p.room}>
              {p.room} · {p.name}
            </option>
          ))}
        </select>
        {s.seerRoom === null ? button("Révéler à l'écran", pick ? { t: "seerRoom", room: Number(pick) } : null) : button(`Cacher la chambre ${s.seerRoom}`, { t: "seerRoom", room: null })}
      </>,
    );
  if (id === "N-05" && s.phase === "night" && contagionActive(s, params))
    return box(<>{select("Contaminé (jamais le chef)", living.filter((p) => !p.infected && !immune(s, params, p.id)))}{button("Noter le contaminé", pick ? { t: "infect", player: pick } : null, true)}{s.tonight.infect && <p className="text-xs">Cette nuit : {s.players.find((p) => p.id === s.tonight.infect)?.name}</p>}</>);
  if (id === "N-07" && s.phase === "night")
    return box(<>{select("Victime", living)}{button("Noter la victime", pick ? { t: "victim", player: pick } : null, true)}{s.tonight.victim && <p className="text-xs">Victime : {s.players.find((p) => p.id === s.tonight.victim)?.name}</p>}</>);
  if (id === "N-10" && s.phase === "night") return box(button("☀️ Le jour se lève (passer la base en mode jour)", { t: "dawn" }));
  if (id === "J-11" && s.phase === "day") return box(<>{select("Exilé par le vote", living)}{button("Exiler", pick ? { t: "exile", player: pick } : null, true)}</>);
  if (id === "J-14" && s.phase === "day" && s.items.pistolet?.holder && !s.items.pistolet.used)
    return box(<>{select("Cible du pistolet", living.filter((p) => p.id !== s.items.pistolet?.holder))}{button("Enregistrer le tir", pick ? { t: "shoot", target: pick } : null, true)}</>);
  if (id === "J-13" && !s.chief && s.formerChief) return box(<>{select("Nouveau chef (quelqu'un qui n'a rien)", freeOnes)}{button("Donner la médaille", pick ? { t: "chief", player: pick, heir: true } : null)}</>);
  if (id === "I1-10" && s.chief && !s.doors.dortoir) return box(button(`Taper ${s.players.find((p) => p.id === s.chief)?.name ?? ""} dans le boîtier : Δ s'ouvre`, { t: "unlock", door: "dortoir" }));
  if (id === "I2-04" && s.chiefToConfirm) return box(<>{button("Confirmer le chef de la partie 1", { t: "chiefConfirm" })}<button type="button" className="scn-btn" onClick={() => void run({ t: "chief", player: null })}>Relancer l&apos;élection</button></>);
  if (id === "J-07" || id === "J-08") {
    // The object found today, or the dead holder's: to someone who carries nothing (R-19, R-20).
    const dead = id === "J-08" ? deadHolders(s) : [];
    const offered = id === "J-08" ? dead.map((d) => (d.id === "vie" || d.id === "mort" ? "trousse" : d.id)) : s.foundToday.filter((x) => ["pistolet", "trousse", "cle"].includes(x));
    const options = [...new Set(offered)];
    if (!options.length) return null;
    const names: Record<string, string> = { pistolet: "Pistolet de détresse", trousse: "Trousse de secours", cle: "Clé du PC sécurité" };
    return box(
      <>
        <select aria-label="L'objet" value={thing || options[0]} onChange={(e) => setThing(e.target.value)} className="scn-field">
          {options.map((o) => (
            <option key={o} value={o}>
              {names[o] ?? o}
            </option>
          ))}
        </select>
        {select("Porteur (ceux qui n'ont rien)", freeOnes)}
        {button("Confier l'objet", pick ? { t: "giveItem", item: thing || options[0]!, player: pick } : null)}
      </>,
    );
  }
  return null;
}

function Text({ text, view, size, force, def, act }: { text: ReadText; view: ConsoleView; size: number; force?: string | null; def: PublicScenario; act?: Act }) {
  const s = view.state;
  const vars = textVars(s, text.id);
  const parts = blocks(text.texte);
  const labels = parts.filter((b) => b.kind === "variant").map((b) => b.label!);
  const shot = s.lastShot;
  const chosen = force ?? pickVariant(text.id, labels, { night: s.round, targetInfected: text.id === "J-14" && shot ? shot.infected : null, volunteers: null, badge: s.flags.badge0 });
  return (
    <article className="flex flex-col gap-4" style={{ fontSize: size, lineHeight: 1.5 }}>
      <header>
        <p className="text-[0.55em] tracking-[0.2em] text-[var(--scn-muted)]">
          {text.id} · {text.partie}
          {text.statut === "à reprendre" && <span className="ml-2 rounded border border-[var(--scn-amber)] px-1 text-[var(--scn-amber)]">à reprendre</span>}
        </p>
        <h2 className="scn-vt text-[1.3em] leading-tight text-[var(--scn-ice)]">{text.titre}</h2>
        {text.quand && (
          <details className="mt-1 text-[0.6em] text-[var(--scn-amber)]">
            <summary className="cursor-pointer truncate">{text.quand}</summary>
            <p>{text.quand}</p>
          </details>
        )}
      </header>
      {parts.map((b, i) => {
        if (b.kind === "variant" && chosen && b.label !== chosen) return null;
        if (b.kind === "stage")
          return (
            <p key={i} className="text-[0.62em] text-[var(--scn-amber)] italic">
              <Inline text={b.text} vars={vars} />
            </p>
          );
        return (
          <div key={i}>
            {b.kind === "variant" && <p className="text-[0.6em] tracking-[0.1em] text-[var(--scn-amber)] uppercase">{b.label}</p>}
            <p className="font-sans">
              <WithGestures text={b.text} vars={vars} def={def} view={view} act={act} />
            </p>
          </div>
        );
      })}
    </article>
  );
}

/**
 * « ⟦🔊 Porte extérieure : fermer⟧ » (V1.5 §1.2): a gesture at the very place it happens in the text,
 * a button when the console knows how to do it, a box to tick otherwise (as D-38).
 */
function WithGestures({ text, vars, def, view, act }: { text: string; vars: Record<string, string | null>; def: PublicScenario; view: ConsoleView; act?: Act }) {
  const pieces = text.split(/(⟦[^⟧]+⟧)/);
  if (pieces.length === 1) return <Inline text={text} vars={vars} />;
  return (
    <>
      {pieces.map((piece, i) => {
        const m = piece.match(/^⟦([^⟧]+)⟧$/);
        if (!m) return piece ? <Inline key={i} text={piece} vars={vars} /> : null;
        return <InlineGesture key={i} label={m[1]!} def={def} view={view} act={act} />;
      })}
    </>
  );
}

function InlineGesture({ label, def, view, act }: { label: string; def: PublicScenario; view: ConsoleView; act?: Act }) {
  const [done, setDone] = useState(false);
  const action = act ? gestureAction(def, view.setup.params, label) : null;
  if (action)
    return (
      <button
        type="button"
        className={`scn-btn my-1 inline-flex min-h-10 w-full items-center px-3 text-left text-[0.7em] ${done ? "scn-btn-on" : "scn-btn-amber"}`}
        onClick={async () => {
          if (!(await act!(action))) setDone(true);
        }}
      >
        {done ? "✓ " : "▶ "}
        {label}
      </button>
    );
  return (
    <label className="my-1 flex min-h-10 items-center gap-3 rounded-lg border border-[#2c4252] px-3 text-[0.7em]">
      <input type="checkbox" checked={done} onChange={() => setDone(!done)} className="h-5 w-5 accent-[var(--scn-amber)]" />
      <span className={done ? "text-[var(--scn-muted)] line-through" : ""}>{label}</span>
    </label>
  );
}

function Inline({ text, vars }: { text: string; vars: Record<string, string | null> }) {
  return (
    <>
      {inline(text, vars).map((p, i) =>
        p.kind === "var" ? (
          <mark key={i} className="rounded bg-[rgba(127,216,255,.18)] px-0.5 text-[#e8f8ff]">
            {p.text}
          </mark>
        ) : p.kind === "unknown" ? (
          <span key={i} className="text-[var(--scn-muted)]">
            {p.text}
          </span>
        ) : p.kind === "choice" ? (
          <span key={i} className="text-[var(--scn-amber)]">
            {p.text}
          </span>
        ) : p.kind === "bold" ? (
          <b key={i}>{p.text}</b>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

function AllTexts({ texts, query, setQuery, onPick }: { texts: ReadText[]; query: string; setQuery: (q: string) => void; onPick: (id: string) => void }) {
  const q = query.trim().toLowerCase();
  const shown = texts.filter((t) => !q || t.id.toLowerCase().includes(q) || t.titre.toLowerCase().includes(q));
  const parts = [...new Set(shown.map((t) => t.partie))];
  return (
    <div className="flex flex-col gap-3">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher : NUIT-13, chef, réveil…" aria-label="Chercher un texte" className="scn-field" />
      {parts.map((part) => (
        <div key={part}>
          <p className="scn-head mb-1">{part.toUpperCase() || "—"}</p>
          <ul className="flex flex-col gap-1">
            {shown
              .filter((t) => t.partie === part)
              .map((t) => (
                <li key={t.id}>
                  <button type="button" className="scn-btn w-full text-left text-sm" onClick={() => onPick(t.id)}>
                    <span className="text-[var(--scn-muted)]">{t.id}</span> {t.titre}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * When a fault goes off: FAILLE-01, small, above the command bar, without hiding the console. One
 * variant only, never the same twice in the evening (faultVariant).
 */
export function FaultHint({ view, onRead }: { view: ConsoleView; onRead: (variant: string | null) => void }) {
  const texts = useTexts(view);
  const count = view.state.faults.length;
  const [seen, setSeen] = useState(count);
  if (count <= seen) return null;
  const t = texts.find((x) => x.id === "FAILLE-01");
  const parts = t ? blocks(t.texte) : [];
  const variant = faultVariant(
    parts.filter((b) => b.kind === "variant").map((b) => b.label!),
    view.state.faults,
  );
  const shown = parts.find((b) => b.kind === "variant" && b.label === variant) ?? parts.find((b) => b.kind === "read");
  return (
    <div className="fixed inset-x-2 bottom-[5.25rem] z-[65] mx-auto flex max-w-lg items-start gap-2 rounded-xl border border-[var(--scn-magenta)] bg-[rgba(12,18,24,.97)] p-2 text-xs">
      <p className="min-w-0 flex-1">
        <span className="text-[var(--scn-magenta)]">FAILLE-01{variant ? ` · ${variant.replace(/^Variante /, "")}` : ""}</span>{" "}
        {shown ? <Inline text={shown.text} vars={textVars(view.state, "FAILLE-01")} /> : "Texte à écrire : FAILLE-01"}
      </p>
      <button
        type="button"
        className="scn-btn min-h-9 px-2 text-xs"
        onClick={() => {
          setSeen(count);
          onRead(variant);
        }}
      >
        Lire
      </button>
      <button type="button" className="scn-btn min-h-9 px-2 text-xs" aria-label="Fermer" onClick={() => setSeen(count)}>
        ✕
      </button>
    </div>
  );
}

/**
 * « Le meneur guidé » (V1.4 §5): under the text, what to ask the room (big, to read without looking for it),
 * then what to do in the base, in order — a button when the console knows how (it acts as décor: no step
 * of the protocol is validated by it), a box to tick otherwise.
 */
function Guide({ text, def, view, act }: { text: ReadText; def: PublicScenario; view: ConsoleView; act?: Act }) {
  const [done, setDone] = useState<number[]>([]);
  const vars = textVars(view.state, text.id);
  const fill = (line: string) => line.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
  const questions = text.questions ?? [];
  const gestes = text.gestes ?? [];
  if (!questions.length && !gestes.length) return null;
  return (
    <section aria-label="Le guide du meneur" className="mt-6 flex flex-col gap-4 border-t border-[#1d2a33] pt-4">
      {questions.length > 0 && (
        <div>
          <p className="text-[0.66rem] font-bold tracking-[0.2em] text-[var(--scn-magenta)]">À DEMANDER À LA SALLE</p>
          {questions.map((q, i) => (
            <p key={i} className="mt-1 text-2xl leading-tight font-semibold text-[#fff4fb]">
              {fill(q)}
            </p>
          ))}
        </div>
      )}
      {gestes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[0.66rem] font-bold tracking-[0.2em] text-[var(--scn-amber)]">À FAIRE DANS LA BASE</p>
          {gestes.map((g0, i) => {
            const g = fill(g0);
            const action = act ? gestureAction(def, view.setup.params, g) : null;
            const ok = done.includes(i);
            return action ? (
              <button
                key={i}
                type="button"
                className={`scn-btn text-left ${ok ? "scn-btn-on" : ""}`}
                onClick={async () => {
                  if (!(await act!(action))) setDone([...done, i]);
                }}
              >
                {ok ? "✓ " : "▶ "}
                {g}
              </button>
            ) : (
              <label key={i} className="flex min-h-10 items-center gap-3 rounded-lg border border-[#2c4252] px-3 text-sm">
                <input type="checkbox" checked={ok} onChange={() => setDone(ok ? done.filter((x) => x !== i) : [...done, i])} className="h-5 w-5 accent-[var(--scn-amber)]" />
                <span className={ok ? "text-[var(--scn-muted)] line-through" : ""}>{g}</span>
              </label>
            );
          })}
        </div>
      )}
    </section>
  );
}
