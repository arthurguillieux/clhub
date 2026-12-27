"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { damageOf, chargeNeeded, CHARMS, effect, ELEMENTS, FOES, HEROES, improvable, levelOf, MAX_LEVEL, PACTS, pactsOf, play, restOf, ROOMS, standing, told, WEAPONS, type Element, type Foe, type Move, type Offer, type Run, type WeaponKey } from "../domain/tower";
import { Records } from "./TowerGate";
import { powerArt, recipeFor, recipeOf, TowerArt, type Art } from "./TowerArt";
import { leaveRun, putAway, setRun, startRun, useTowerState } from "./towerStore";
import type { loadEngine } from "./store";
import "./tower.css";

type Engine = Awaited<ReturnType<typeof loadEngine>>;
const fr = (n: number) => n.toLocaleString("fr-FR");
const Type = ({ k }: { k: Element }) => (
  <span className="tw-type" data-type={k}>
    {ELEMENTS[k]}
  </span>
);
const Bar = ({ v, most, tone }: { v: number; most: number; tone: string }) => (
  <span className="tw-bar">
    <i style={{ width: `${Math.max(0, Math.min(100, (100 * v) / most))}%`, background: tone }} />
  </span>
);
/** What a weapon does, in a few words. */
const reach = (id: WeaponKey) => (WEAPONS[id].t === "one" ? "une cible" : WEAPONS[id].t === "all" ? "tous" : `${WEAPONS[id].shots} flèches au hasard`);
const turns = (n: number) => `${n} tour${n > 1 ? "s" : ""}`;

/** On a floor of the tower: what one sees of the fight, and what one can do in it. */
export function Tower({ engine, name, face, onFoe, onLeave }: { engine: React.RefObject<Engine | null>; name: string; face: string | null; onFoe: (hear: ((id: string | number) => void) | null) => void; onLeave: () => void }) {
  const tower = useTowerState();
  const [shown, setShown] = useState<Run | null>(tower?.run ?? null);
  const [busy, setBusy] = useState(false);
  const [aim, setAim] = useState<string | null>(null);
  const [said, setSaid] = useState<string[]>([]);
  const [gear, setGear] = useState(false);
  const dock = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());

  const foes = shown ? standing(shown) : [];
  const aimed = foes.find((f) => f.id === aim) ?? foes[0] ?? null;
  useEffect(() => engine.current?.aimAt(aimed?.id ?? null), [engine, aimed?.id]);
  useLayoutEffect(() => {
    engine.current?.setCards(new Map(cards.current));
  });
  // The picture goes above what is written.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const see = new ResizeObserver(() => engine.current?.setInset(0, el.offsetHeight + 12));
    see.observe(el);
    const e = engine.current;
    return () => {
      see.disconnect();
      e?.setInset(0, 0);
      e?.setCards(new Map());
    };
  }, [engine]);

  const move = async (m: Move) => {
    const e = engine.current;
    if (busy || !shown || !e) return void e?.hurry();
    const next = play(shown, m);
    if (!next) return;
    const door = shown.phase === "door" && m.t === "choix";
    setBusy(true);
    setGear(false);
    // Kept at once: closing the page undoes nothing.
    setRun(next.run, next.run.phase !== "fight" || door);
    const says = next.beats.flatMap((b) => b.says);
    if (door) {
      setSaid([]);
      await e.climb(next.run, m.i);
      setSaid(says);
    } else {
      await e.playBeats(next.beats, (b) => {
        setShown(b.run);
        if (b.says.length) setSaid(b.says);
      });
    }
    setShown(next.run);
    setBusy(false);
  };
  const pushDoor = useEffectEvent((i: number) => {
    if (shown?.phase === "door") void move({ t: "choix", i });
  });
  useEffect(() => {
    onFoe((what) => (typeof what === "number" ? pushDoor(what) : setAim(what)));
    return () => {
      onFoe(null);
      leaveRun();
    };
  }, [onFoe]);
  /** From the keyboard: 1 to 4, « p » to parry, space for the power, the arrows to aim. */
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !shown || (e.target as HTMLElement | null)?.closest?.("input, textarea, dialog")) return;
    const n = +e.key;
    if (shown.phase === "fight") {
      if (n >= 1 && n <= shown.w.length) void move({ t: "arme", i: n - 1, foe: aimed?.id });
      else if (e.key.toLowerCase() === "p") void move({ t: "parer" });
      else if (e.key.toLowerCase() === "o") void move({ t: "pouvoir" });
      else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && aimed) {
        const i = foes.indexOf(aimed) + (e.key === "ArrowLeft" ? -1 : 1);
        setAim(foes[(i + foes.length) % foes.length]!.id);
      }
    } else if (n >= 1 && n <= 9 && shown.phase !== "over") void move({ t: "choix", i: n - 1 });
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => onKey(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  if (!shown) return null;
  const r = shown;
  const ask = (i: number) => void move({ t: "choix", i });
  const next = r.floor % 10 === 0 ? r.floor + 10 : Math.ceil(r.floor / 10) * 10;
  return (
    <div className="tw" data-many={(r.phase === "fight" && foes.length > 3) || undefined} data-busy={busy || undefined}>
      <div className="tw-top">
        <button type="button" className="tw-out" onClick={onLeave} aria-label="Redescendre : ta partie est gardée">
          <span aria-hidden="true">‹</span>
          <span className="max-sm:sr-only">Redescendre</span>
        </button>
        <div className="tw-plate">
          <b>Étage {r.floor}</b>
          <span>{r.room === "boss" ? "Le gardien de l'étage" : `${ROOMS[r.room].n} · gardien à l'étage ${next}`}</span>
        </div>
        <div className="tw-plate tw-score">
          <b>{fr(r.score)}</b>
          <span>
            Série ×{r.combo.toLocaleString("fr-FR")}
            {pactsOf(r) > 1 && <i> · pactes ×{pactsOf(r).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}</i>}
          </span>
        </div>
      </div>

      {r.phase === "fight" &&
        foes.map((f) => (
          <FoeCard
            key={`${r.floor}-${f.id}`}
            run={r}
            foe={f}
            on={f === aimed && foes.length > 1}
            onAim={() => setAim(f.id)}
            hang={(e) => {
              if (e) cards.current.set(f.id, e);
              else cards.current.delete(f.id);
            }}
          />
        ))}

      <div className="tw-dock" ref={dock}>
        <p className="tw-said" aria-live="polite">
          {said.join(" ")}
        </p>
        {r.phase === "fight" ? (
          <div className="tw-panel tw-fight">
            <Me run={r} name={name} face={face} open={gear} onOpen={() => setGear(!gear)} />
            {gear ? (
              <Gear run={r} />
            ) : (
              <div className="tw-acts">
                {r.w.map((w, i) => {
                  const W = WEAPONS[w.id],
                    k = aimed && W.t === "one" ? effect(W.ty, aimed.ty) : 1,
                    wait = w.cd;
                  return (
                    <button key={w.id} type="button" disabled={wait > 0} aria-disabled={busy} onClick={() => void move({ t: "arme", i, foe: aimed?.id })}>
                      <TowerArt k={w.id} />
                      <span>
                        <b>{W.n}</b>
                        <small>
                          {wait > 0 ? (
                            `prête dans ${turns(wait)}`
                          ) : (
                            <>
                              <Type k={W.ty} /> · {damageOf(r, w.id, w.lv)}
                              {k !== 1 && <em data-good={k > 1 || undefined}>{k > 1 ? " ×2" : " ×½"}</em>}, {reach(w.id)}
                            </>
                          )}
                        </small>
                      </span>
                    </button>
                  );
                })}
                <button type="button" aria-disabled={busy} onClick={() => void move({ t: "parer" })}>
                  <TowerArt k="parer" />
                  <span>
                    <b>Parer</b>
                    <small>dégâts divisés par 2</small>
                  </span>
                </button>
                <Power run={r} busy={busy} onUse={() => void move({ t: "pouvoir" })} />
              </div>
            )}
          </div>
        ) : r.phase === "over" ? (
          <Over
            run={r}
            busy={busy}
            onOut={() => {
              putAway();
              onLeave();
            }}
            onAgain={() => {
              // As the same hero, the same day's tower or another one.
              const run = startRun(r.hero, r.day && tower ? tower.day : null);
              setBusy(true);
              setSaid([]);
              void engine.current?.climb(run).then(() => {
                setShown(run);
                setAim(null);
                setBusy(false);
              });
            }}
          />
        ) : (
          <div className="tw-panel tw-between">
            <Me run={r} name={name} face={face} open={gear} onOpen={() => setGear(!gear)} />
            {gear ? <Gear run={r} /> : <Choice run={r} busy={busy} onChoose={ask} />}
          </div>
        )}
      </div>
    </div>
  );
}

function FoeCard({ run, foe, on, onAim, hang }: { run: Run; foe: Foe; on: boolean; onAim: () => void; hang: (e: HTMLElement | null) => void }) {
  const what = told(run, foe),
    { k, ch } = foe.next,
    hot = k === "big" || k === "wave" || k === "charge";
  return (
    <button ref={hang} type="button" className="tw-foe" aria-pressed={on} onClick={onAim} aria-label={`Viser ${FOES[foe.k].n}, ${ELEMENTS[foe.ty]}, ${foe.hp} PV sur ${foe.hpMax}${what ? `, prépare : ${what}` : ""}`}>
      <span className="tw-name">
        <b>{FOES[foe.k].n}</b>
        <Type k={foe.ty} />
      </span>
      <Bar v={foe.hp} most={foe.hpMax} tone="#ff6b78" />
      <span className="tw-hp">
        {foe.hp} PV
        {foe.shield > 0 && <span> · garde {foe.shield}</span>}
        {foe.elite && <span> · élite</span>}
      </span>
      <span className="tw-next" data-tone={hot ? "hot" : k === "guard" || k === "stun" ? "safe" : undefined}>
        {what ? (ch ? `! ${what}` : what) : "?"}
      </span>
    </button>
  );
}

function Me({ run: r, name, face, open, onOpen }: { run: Run; name: string; face: string | null; open: boolean; onOpen: () => void }) {
  return (
    <div className="tw-me">
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn here */}
      {face ? <img src={face} alt="" /> : <span className="tw-face" />}
      <div className="tw-grow">
        <p>
          <b>{name}</b> <small>niveau {r.lvl}</small>
        </p>
        <p className="tw-hp">
          <span>
            {r.hp} / {r.hpMax} PV
          </span>
          {r.shield > 0 && <span>bouclier {r.shield}</span>}
        </p>
        <Bar v={r.hp} most={r.hpMax} tone={r.hp < r.hpMax * 0.3 ? "#ff6b78" : "#5fe3a1"} />
        {(r.poison > 0 || r.burn > 0 || r.guard > 0) && (
          <p className="tw-ills">
            {r.guard > 0 && <span>Rempart, {turns(r.guard)}</span>}
            {r.poison > 0 && <span>Poison, {turns(r.poison)}</span>}
            {r.burn > 0 && <span>Brûlure, {turns(r.burn)}</span>}
          </p>
        )}
      </div>
      <button type="button" className="tw-gear" aria-expanded={open} onClick={onOpen}>
        {open ? "Fermer" : "Équipement"}
      </button>
    </div>
  );
}

function Power({ run: r, busy, onUse }: { run: Run; busy: boolean; onUse: () => void }) {
  const need = chargeNeeded(r),
    left = need - r.charge;
  return (
    <button type="button" className="tw-power" disabled={left > 0} aria-disabled={busy} title={HEROES[r.hero].says} onClick={onUse} style={{ "--full": `${(100 * r.charge) / need}%` } as React.CSSProperties}>
      <TowerArt k={powerArt(r.hero)} />
      <span>
        <b>{HEROES[r.hero].power}</b>
        <small>{left > 0 ? `encore ${left} action${left > 1 ? "s" : ""}` : "ton pouvoir est prêt"}</small>
      </span>
    </button>
  );
}

/** All that I carry, and what each thing can become. */
function Gear({ run: r }: { run: Run }) {
  return (
    <div className="tw-list">
      <ul>
        {r.w.map((w) => {
          const W = WEAPONS[w.id],
            to = recipeOf(w.id),
            rest = restOf(w.id, w.lv);
          return (
            <li key={w.id}>
              <TowerArt k={w.id} />
              <div>
                <b>{W.n}</b> <small>{W.was ? "transformée" : `niveau ${w.lv} sur ${MAX_LEVEL}`}</small>
                <p>
                  <Type k={W.ty} /> · {damageOf(r, w.id, w.lv)} de dégâts, {rest ? `puis ${turns(rest)} de repos` : "à chaque tour"}. {W.d}
                </p>
                {to && <p className="tw-tip">Au niveau {MAX_LEVEL}, et avec {CHARMS[to[1]].n}, un coffre peut la transformer.</p>}
              </div>
            </li>
          );
        })}
        {r.pas.map((p) => {
          const to = recipeFor(p.id);
          return (
            <li key={p.id}>
              <TowerArt k={p.id} />
              <div>
                <b>{CHARMS[p.id].n}</b> <small>niveau {p.lv} sur {MAX_LEVEL}</small>
                <p>{CHARMS[p.id].d(p.lv)}.</p>
                {to && !r.gone.includes(to[0]) && <p className="tw-tip">Peut transformer : {WEAPONS[to[0]].n}.</p>}
              </div>
            </li>
          );
        })}
        {(Object.entries(r.pacts) as [keyof typeof PACTS, number][]).map(([k, n]) => (
          <li key={k}>
            <TowerArt k="pacte" />
            <div>
              <b>{PACTS[k].n}</b> {n > 1 && <small>{n} fois</small>}
              <p>{PACTS[k].d}.</p>
            </div>
          </li>
        ))}
        <li>
          <TowerArt k={powerArt(r.hero)} />
          <div>
            <b>{HEROES[r.hero].power}</b> <small>ton pouvoir</small>
            <p>{HEROES[r.hero].says}</p>
          </div>
        </li>
      </ul>
    </div>
  );
}

interface Card {
  art: Art;
  over: string;
  name: string;
  text: string;
  gold?: boolean;
}
function cardOf(r: Run, o: Offer): Card {
  switch (o.k) {
    case "evo":
      return { art: o.to, over: `Transformation · ${ELEMENTS[WEAPONS[o.to].ty]}`, name: WEAPONS[o.to].n, text: `${WEAPONS[o.w].n} change de nature. ${WEAPONS[o.to].d}`, gold: true };
    case "w":
      return { art: o.id, over: `Arme · ${ELEMENTS[WEAPONS[o.id].ty]}`, name: WEAPONS[o.id].n, text: `${damageOf(r, o.id, 1)} de dégâts. ${WEAPONS[o.id].d}` };
    case "p":
      return { art: o.id, over: "Passif", name: CHARMS[o.id].n, text: `${CHARMS[o.id].d(1)}.` };
    case "up":
      return better(r, o.o);
    case "pact":
      return { art: "pacte", over: `Pacte · score ×${PACTS[o.id].m.toLocaleString("fr-FR")}`, name: PACTS[o.id].n, text: `${PACTS[o.id].d}.` };
    case "refuse":
      return { art: "or", over: "Sans danger", name: "Refuser les pactes", text: `${fr(100 * r.floor)} points, avant ta série.` };
    case "potion":
      return { art: "potion", over: "Tout de suite", name: "Potion", text: "Te rend la moitié de tes PV." };
    case "gold":
      return { art: "or", over: "Tout de suite", name: "Or", text: `${fr(200 + 50 * r.floor)} points, avant ta série.` };
  }
}
function better(r: Run, o: ReturnType<typeof improvable>[number]): Card {
  const lv = levelOf(r, o);
  return o.kind === "w"
    ? { art: o.id, over: `Niveau ${lv} → ${lv + 1}`, name: WEAPONS[o.id].n, text: `Dégâts ${damageOf(r, o.id, lv)} → ${damageOf(r, o.id, lv + 1)}${restOf(o.id, lv + 1) < restOf(o.id, lv) ? ", et un tour de repos en moins" : ""}.` }
    : { art: o.id, over: `Niveau ${lv} → ${lv + 1}`, name: CHARMS[o.id].n, text: `${CHARMS[o.id].d(lv + 1)}.` };
}

/** Where each door is, from left to right. */
const SIDES: Record<number, string[]> = { 1: ["La seule porte"], 2: ["À gauche", "À droite"], 3: ["À gauche", "Au milieu", "À droite"] };
function Choice({ run: r, busy, onChoose }: { run: Run; busy: boolean; onChoose: (i: number) => void }) {
  const [title, hint, cards]: [string, string, Card[]] =
    r.phase === "up"
      ? ["Niveau gagné !", r.pts > 1 ? `Choisis ce que tu améliores (${r.pts} fois).` : "Choisis ce que tu améliores.", improvable(r).map((o) => better(r, o))]
      : r.phase === "chest"
        ? ["Le coffre s'ouvre", "Un seul de ces trésors est pour toi.", r.offers.map((o) => cardOf(r, o))]
        : r.phase === "rest"
          ? [
              "Un feu de camp",
              "Personne ici. Tu as le temps de souffler.",
              [
                { art: "potion", over: "Se reposer", name: "Dormir un peu", text: "Te rend 40 % de tes PV." },
                { art: "fight", over: "S'entraîner", name: "Améliorer un objet", text: "Un niveau de plus, pour ce que tu veux." },
              ],
            ]
          : ["Par où monter ?", `Choisis une porte vers l'étage ${r.floor + 1}.`, r.doors.map((d, i) => ({ art: d, over: SIDES[r.doors.length]?.[i] ?? "", name: ROOMS[d].n, text: ROOMS[d].d }))];
  return (
    <div className="tw-choice">
      <h2>{title}</h2>
      <p>{hint}</p>
      <div className="tw-cards">
        {cards.map((c, i) => (
          <button key={`${r.phase}-${r.floor}-${i}-${c.name}`} type="button" aria-disabled={busy} data-gold={c.gold || undefined} onClick={() => onChoose(i)}>
            <TowerArt k={c.art} size={34} />
            <span>
              <small>{c.over}</small>
              <b>{c.name}</b>
              <span>{c.text}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Over({ run: r, busy, onOut, onAgain }: { run: Run; busy: boolean; onOut: () => void; onAgain: () => void }) {
  return (
    <div className="tw-panel tw-between">
      <div className="tw-choice">
        <h2>Ta montée s&apos;arrête à l&apos;étage {r.floor}</h2>
        <p>
          <b>{fr(r.score)} points</b>, {r.kills} ennemi{r.kills > 1 ? "s" : ""} vaincu{r.kills > 1 ? "s" : ""}, niveau {r.lvl}. {r.day ? "Ton meilleur score du jour est gravé." : "Ton meilleur score est gravé."}
        </p>
        <Records day={!!r.day} />
        <div className="tw-ends">
          <button type="button" className="tw-go" disabled={busy} onClick={onAgain}>
            Remonter
          </button>
          <button type="button" className="tw-ghost" onClick={onOut}>
            Sortir de la tour
          </button>
        </div>
      </div>
    </div>
  );
}
