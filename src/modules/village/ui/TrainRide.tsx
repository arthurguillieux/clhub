"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { leaveTrainAction } from "../actions";
import { PROFESSOR } from "../domain/south";
import { LEAVES_MS, PLACES, lineAt, phaseAt } from "../domain/train";
import { setTrain, type Ride } from "./trainStore";

const SOUND = "clhub-train-son";
const soundWanted = () => {
  try {
    return localStorage.getItem(SOUND) === "1";
  } catch {
    return false;
  }
};

/** Aboard: what the professor says, how long before it leaves, and how to get off. */
export function TrainRide({ ride, onSound, onReturn }: { ride: Ride; onSound: (yes: boolean) => void; /** I went all the way round. */ onReturn: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const [sound, setSound] = useState(soundWanted);
  const [off, setOff] = useState(false);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, []);
  const hear = useEffectEvent((yes: boolean) => onSound(yes));
  useEffect(() => {
    hear(sound);
    return () => hear(false);
  }, [sound]);

  const t = now - ride.at,
    phase = phaseAt(t, ride.route),
    back = phase === "returns",
    home = phase === "home";
  const arrive = useEffectEvent(() => onReturn());
  useEffect(() => {
    if (back) arrive();
  }, [back]);
  useEffect(() => {
    if (home) setTrain(null);
  }, [home]);

  const others = ride.taken - 1;
  const text =
    phase === "boards"
      ? `Départ dans ${Math.ceil(-t / 1000)} s. ${others ? (others === 1 ? "Quelqu'un d'autre est à bord." : `${others} autres voyageurs sont à bord.`) : "Tout le club est prévenu : d'autres vont peut-être monter."}${ride.taken === PLACES ? " C'est complet !" : ""}`
      : phase === "leaves"
        ? "En voituuuure ! Les chiens courent derrière, ils ont l'habitude."
        : phase === "rides"
          ? lineAt(ride.route, ride.seed, (t - LEAVES_MS) / 1000)
          : back
            ? "Terminus, tout le monde descend ! Merci de laisser le train dans l'état où… enfin, laissez-le."
            : null;
  return (
    <>
      {text && (
        <section className="vg-talk vg-ride" aria-label={PROFESSOR}>
          <b>{PROFESSOR}</b>
          <p>{text}</p>
        </section>
      )}
      <div className="vg-hud absolute top-17 right-3 flex flex-col items-end gap-2">
        <button
          type="button"
          disabled={off}
          onClick={async () => {
            setOff(true);
            await leaveTrainAction().then(setTrain, () => setOff(false));
          }}
          className={PILL}
        >
          Descendre du train
        </button>
        <button
          type="button"
          onClick={() => {
            setSound(!sound);
            try {
              localStorage.setItem(SOUND, sound ? "0" : "1");
            } catch {
              // Only for this ride, then.
            }
          }}
          className={PILL}
        >
          {sound ? "Couper le son" : "Mettre le son"}
        </button>
      </div>
    </>
  );
}
const PILL = "pointer-events-auto inline-flex min-h-11 items-center rounded-full bg-[#0c0c14]/80 px-4 text-sm font-semibold text-white hover:bg-[#0c0c14] disabled:opacity-60";
