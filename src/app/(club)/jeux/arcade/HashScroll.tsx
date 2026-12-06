"use client";

import { useEffect } from "react";

/** The boards stream in after the cabinet: once they are there, go to the section the link pointed at (#classements). */
export function HashScroll() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    let tries = 0;
    const t = setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 20) {
        clearInterval(t);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 150);
    return () => clearInterval(t);
  }, []);
  return null;
}
