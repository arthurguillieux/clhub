"use client";

import { useEffect } from "react";
import type { Here } from "./registry";
import { link, onTold } from "./link";
import { beatNow, setOthers } from "./store";

/** Keeps the line open with the club, and passes on who comes and goes, and what waits in the bell. */
export function LiveLink() {
  useEffect(() => {
    let soon: ReturnType<typeof setTimeout> | undefined;
    const stops = [
      onTold<{ others: Here[] }>("hello", (h) => setOthers(h.others)),
      onTold<Here[]>("here", setOthers),
      // A moment later: what was told may still be on its way into the database, and often comes with something else.
      onTold("beat", () => {
        clearTimeout(soon);
        soon = setTimeout(beatNow, 250);
      }),
      link(),
    ];
    return () => {
      clearTimeout(soon);
      stops.forEach((stop) => stop());
    };
  }, []);
  return null;
}
