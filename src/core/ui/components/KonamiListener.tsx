"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { recordKonamiCodeFoundAction, recordRageRoomFoundAction } from "@/core/easterEggs/actions";

const Defouloir = dynamic(() => import("@/core/easterEggs/Defouloir").then((m) => m.Defouloir), { ssr: false });

const SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];

/** The village answers the code in its own way (engine/shake.js). */
const elsewhere = () => /^\/village(\/|$)/.test(location.pathname);
const writing = (e: KeyboardEvent) => e.target instanceof Element && !!e.target.closest("input, textarea, select, [contenteditable]");

/**
 * Mounted once at the root — works on any page, logged in or not (the record action just no-ops without a session).
 * The code opens the « défouloir »: a hammer and a few other tools, for the page one is on.
 */
export function KonamiListener() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    let position = 0;
    function onKeyDown(e: KeyboardEvent) {
      if (writing(e)) {
        position = 0;
        return;
      }
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === SEQUENCE[position]) {
        position += 1;
        if (position === SEQUENCE.length) {
          position = 0;
          // Each place has its own secret achievement.
          const there = elsewhere();
          if (!there) setOpen(true);
          (there ? recordKonamiCodeFoundAction : recordRageRoomFoundAction)().catch(() => {});
        }
      } else {
        position = key === SEQUENCE[0] ? 1 : 0;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return open ? <Defouloir onClose={close} /> : null;
}
