"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "@/core/ui/components/Toaster";
import { boardTrainAction } from "../actions";
import { PLACES, routeOf } from "../domain/train";
import { iRide, setTrain, useHushed, useTrain, type Ride } from "./trainStore";

/** Whoever finds it full or gone is told so; the others are in their seat at once, wherever they were. */
export async function board(): Promise<boolean> {
  try {
    const { how, train, me } = await boardTrainAction();
    iRide(me);
    setTrain(train);
    if (how === "full") toast("Le petit train est complet. Il revient dans deux minutes.");
    if (how === "away") toast("Le petit train vient de partir. Il revient dans un instant.");
    return how === "aboard";
  } catch {
    toast("Le petit train n'a pas répondu. Réessaie.");
    return false;
  }
}

/** « Le petit train part dans 14 s », on whatever page one is: a ticket, that goes by itself when the train does. */
export function TrainCall() {
  const ride = useTrain();
  const hushed = useHushed();
  const inVillage = usePathname() === "/village";
  const [no, setNo] = useState<number | null>(null);
  if (!ride || ride.mine || no === ride.seed || (inVillage ? hushed : !ride.loud)) return null;
  return <Ticket key={ride.seed} ride={ride} away={!inVillage} onNo={() => setNo(ride.seed)} />;
}

function Ticket({ ride, away, onNo }: { ride: Ride; away: boolean; onNo: () => void }) {
  const router = useRouter();
  const left = useCountdown(ride.at);
  const [pending, setPending] = useState(false);
  // Loading the village takes a moment: from another page, the last seconds would only disappoint.
  const [late] = useState(() => ride.at - Date.now() < 3000);
  if (left <= 0 || late) return null;
  const full = ride.taken >= PLACES;
  return (
    <div className="vg-ticket pointer-events-auto">
      <p className="font-display text-lg leading-tight font-extrabold">
        <span aria-hidden="true">🚂</span> Le petit train va partir !
      </p>
      <p className="text-sm leading-snug">
        {ride.by ? `${ride.by} est à bord. ` : ""}
        {routeOf(ride.route).n}, une minute et demie.
      </p>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          disabled={pending || full}
          onClick={async () => {
            setPending(true);
            if ((await board()) && away) router.push("/village");
            setPending(false);
          }}
          className="min-h-11 rounded-full bg-[#17443a] px-5 text-base font-bold text-white hover:bg-[#0f322a] disabled:opacity-60"
        >
          {full ? "Complet" : "Monter à bord"}
        </button>
        <span aria-hidden="true" className="font-display text-2xl font-extrabold tabular-nums">
          {left} s
        </span>
      </div>
      <button type="button" onClick={onNo} aria-label="Fermer" className="absolute top-0 right-1 grid h-11 w-11 place-items-center text-[#6b4a2a] hover:text-black">
        ✕
      </button>
    </div>
  );
}

/** Whole seconds before that moment. */
export function useCountdown(at: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  return Math.max(0, Math.ceil((at - now) / 1000));
}
