"use client";

import { useEffect, useState } from "react";
import { ELEMENTS, HEROES, WEAPONS, type HeroKey, type Run } from "../domain/tower";
import { TowerArt } from "./TowerArt";
import { loadTower, startRun, useTowerFailed, useTowerState } from "./towerStore";
import type { Climb } from "../data/climbs";
import "./tower.css";

const fr = (n: number) => n.toLocaleString("fr-FR");

/** Engraved in the stone: the day's challenge, or the best climb of each. */
export function Records({ day }: { day: boolean }) {
  const tower = useTowerState();
  const list: Climb[] = (day ? tower?.today : tower?.best) ?? [];
  if (!list.length) return null;
  return (
    <div className="tw-records">
      <h3>{day ? "Le défi du jour" : "Les plus belles montées"}</h3>
      <ol>
        {list.slice(0, 10).map((c) => (
          <li key={c.id}>
            <span>{c.name}</span>
            <small>
              étage {c.floor}, {HEROES[c.hero].is.toLowerCase()}
            </small>
            <b>{fr(c.score)}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}

const RULES: [string, string][] = [
  ["Les intentions", "Chaque ennemi montre ce qu'il va faire au prochain tour."],
  ["Les types", "Le feu bat la nature, la nature bat l'eau, l'eau bat le feu : dégâts ×2. Dans l'autre sens, ou contre son propre type : ×½."],
  ["Les armes neutres", "L'épée et le lasso brisent la garde des ennemis et interrompent les attaques marquées « ! »."],
  ["Parer", "Divise par deux les dégâts du tour, et charge ton pouvoir."],
  ["La série", "Elle multiplie tes points. Elle monte quand tu joues les types, brises une garde, interromps une charge, pares une grosse frappe, ou finis un étage vite ou sans dégâts. Un coup encaissé sans parer la fait baisser."],
  ["Ton sac", "Quatre armes et quatre passifs. Une arme au niveau 5, avec le bon passif, peut se transformer dans un coffre."],
  ["Les portes", "Entre deux étages : combat, élite (plus dur, score doublé) ou feu de camp. Un gardien tous les dix étages."],
  ["Les pactes", "Quand tout est au plus haut, les coffres proposent des malédictions qui multiplient ton score. Après l'étage 20, la tour s'emballe."],
];

/** In front of the gate: go on with my climb, or choose who I climb as. */
export function TowerGate({ me, hero, onClimb }: { me: string; hero: HeroKey | null; onClimb: (run: Run) => void }) {
  const tower = useTowerState();
  const failed = useTowerFailed();
  const [as, setAs] = useState<HeroKey>(hero ?? "bran");
  const [anew, setAnew] = useState(!!hero);
  useEffect(() => void loadTower(me), [me]);
  if (!tower)
    return (
      <div className="tw-gate">
        <h2>La tour</h2>
        {failed ? (
          <>
            <p>La porte ne s&apos;ouvre pas : le CLHUB ne répond pas.</p>
            <button type="button" className="tw-go" onClick={() => void loadTower(me)}>
              Réessayer
            </button>
          </>
        ) : (
          <p>La porte s&apos;entrouvre…</p>
        )}
      </div>
    );
  const mine = tower.run && tower.run.phase !== "over" ? tower.run : null;
  const best = tower.best.find((c) => c.id === me);
  const go = (day: string | null) => onClimb(startRun(as, day));
  return (
    <div className="tw-gate">
      <h2>La tour</h2>
      <p>
        Monte le plus haut possible.{best && ` Ton record : ${fr(best.score)} points, étage ${best.floor}.`}
      </p>
      {mine && (
        <button type="button" className="tw-go" onClick={() => onClimb(mine)}>
          Reprendre à l&apos;étage {mine.floor}
          <small>
            {HEROES[mine.hero].name}, {fr(mine.score)} points{mine.day ? ", défi du jour" : ""}
          </small>
        </button>
      )}
      {mine && !anew ? (
        <button type="button" className="tw-ghost" onClick={() => setAnew(true)}>
          Commencer une autre montée
        </button>
      ) : (
        <>
          {mine && <p className="tw-tip">Une autre montée efface celle que tu as commencée.</p>}
          <div role="radiogroup" aria-label="Avec les armes de qui monter" className="tw-heroes">
            {(Object.keys(HEROES) as HeroKey[]).map((k) => {
              const h = HEROES[k];
              return (
                <button key={k} type="button" role="radio" aria-checked={as === k} onClick={() => setAs(k)}>
                  <TowerArt k={h.w} size={32} />
                  <span>
                    <b>{h.name}</b>
                    <small>
                      {h.is}, {h.hp} PV
                    </small>
                    <span>
                      {WEAPONS[h.w].n} ({ELEMENTS[WEAPONS[h.w].ty].toLowerCase()}). {h.power} : {h.says.charAt(0).toLowerCase() + h.says.slice(1)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="tw-tip">Tu montes avec ton avatar : il prend l&apos;arme et le pouvoir que tu choisis.</p>
          <button type="button" className="tw-go" disabled={!tower.day} onClick={() => go(tower.day)}>
            Tenter le défi du jour
            <small>La même tour pour tout le monde. Ton meilleur score est gravé.</small>
          </button>
          <button type="button" className="tw-ghost" onClick={() => go(null)}>
            Monter librement
            <small>Une tour différente à chaque fois</small>
          </button>
        </>
      )}
      <Records day />
      <Records day={false} />
      <details>
        <summary>Comment on se bat</summary>
        <dl>
          {RULES.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
