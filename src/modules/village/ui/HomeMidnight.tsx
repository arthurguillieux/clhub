"use client";

import Link from "next/link";
import { useEffect } from "react";
import { clubNow } from "./clock";
import { useMoment } from "./Countdown";
import { loadEngine } from "./store";
import { useTonight } from "./useNight";

/** On the home page, on 31 December from 23:30 to 0:30: straight to the Agora. */
export function HomeMidnight() {
  const night = useTonight();
  return night && <Invitation zero={night.zero} />;
}
function Invitation({ zero }: { zero: number }) {
  const { phase, text } = useMoment(zero, clubNow);
  // The Agora is on its way before being asked for: at midnight the network has better to do.
  useEffect(() => void loadEngine().catch(() => {}), []);
  const after = phase === "new" || phase === "dance";
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-6 sm:px-6">
      <Link href="/village?minuit=1" className="vg-invite">
        <span>{after ? "Bonne année !" : "Minuit dans"}</span>
        {!after && <b role="timer">{text}</b>}
        <span className="vg-invite-go">{after ? "Danser dans l'Agora" : "Rejoindre l'Agora"}</span>
      </Link>
    </div>
  );
}
