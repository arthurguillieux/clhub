"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { beatNow } from "./store";

const EVERY_MS = 15_000; // BEAT_MS, kept here so that the server's registry stays out of the page

/** Tells the club we're here, while the page is in front of us: on arrival, at each change of page, then now and then. */
export function PresenceBeacon() {
  const path = usePathname();
  useEffect(() => {
    let member = true;
    const tell = async () => {
      if (member && document.visibilityState === "visible") member = await beatNow();
    };
    void tell();
    const timer = window.setInterval(tell, EVERY_MS);
    document.addEventListener("visibilitychange", tell);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tell);
    };
  }, [path]);
  return null;
}
