"use client";

import { useEffect, useState } from "react";
import { momentOf } from "../domain/midnight";
import "./village.css";

/** How long « Bonne année » fills the screen before it makes room for the dance. */
const SHOUT_MS = 9000;

interface Moment {
  phase: ReturnType<typeof momentOf>["phase"] | "dance";
  text: string;
}
const read = (left: number): Moment => (left <= -SHOUT_MS ? { phase: "dance", text: "" } : momentOf(left));

/** Where the night stands; draws again only when what is shown changes. `now` is the club's clock (ui/clock.ts). */
export function useMoment(zero: number, now: () => number): Moment {
  const [moment, setMoment] = useState(() => read(zero - now()));
  useEffect(() => {
    const look = () => {
      const m = read(zero - now());
      setMoment((was) => (was.phase === m.phase && was.text === m.text ? was : m));
    };
    look();
    const timer = setInterval(look, 50);
    return () => clearInterval(timer);
  }, [zero, now]);
  return moment;
}

/** What New Year's Eve writes over the Agora. `tv`: read from the sofa, with the way in for the phones. */
export function Countdown({ moment, year, tv = false, qr, here = [] }: { moment: Moment; year: number; tv?: boolean; /** The address of the Agora, to be scanned. */ qr?: string; /** Who has joined from their phone. */ here?: string[] }) {
  const { phase, text } = moment;
  return (
    <div className={`vg-ny vg-ny-${phase} ${tv ? "vg-ny-tv" : ""}`}>
      {phase === "before" && (
        <p className="vg-ny-clock" role="timer">
          <span>{tv ? "Le réveillon du CLHUB" : "Minuit dans"}</span>
          <b>{text}</b>
        </p>
      )}
      {phase === "minute" && (
        <p className="vg-ny-clock" role="timer">
          <span>Tout le monde devant le sapin !</span>
          <b>{text}</b>
        </p>
      )}
      {phase === "ten" && (
        <p key={text} className="vg-ny-figure" aria-live="assertive">
          {text}
        </p>
      )}
      {phase === "new" && (
        <p className="vg-ny-shout" role="status">
          Bonne année !<span className="sr-only"> {year}</span>
        </p>
      )}
      {tv && phase === "dance" && (
        <p className="vg-ny-clock vg-ny-after">
          <span>Bonne année</span>
          <b>{year}</b>
        </p>
      )}
      {tv && phase === "before" && (
        <div className="vg-ny-join">
          {qr && <span className="vg-ny-qr" role="img" aria-label="Le code à scanner pour rejoindre l'Agora" dangerouslySetInnerHTML={{ __html: qr }} />}
          <p>
            <b>Sors ton téléphone, rejoins l&apos;Agora</b>
            <span>{here.length ? `Déjà là : ${here.join(", ")}` : "Qui arrive en premier ?"}</span>
          </p>
        </div>
      )}
    </div>
  );
}
