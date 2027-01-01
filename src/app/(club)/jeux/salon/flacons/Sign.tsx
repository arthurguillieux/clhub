"use client";

import { useSyncExternalStore } from "react";

/** One sign per liquid, in the order of LIQUIDS: shapes that can't be taken for one another, even very small. */
const SIGNS = [
  "M10 17C3 12 2 8.5 2 6.5A4 4 0 0 1 10 5A4 4 0 0 1 18 6.5C18 8.5 17 12 10 17Z", // heart
  "M10 1.5C13 6 16 9 16 12.5A6 6 0 0 1 4 12.5C4 9 7 6 10 1.5Z", // drop
  "M10 1L12.6 7.1L19 7.6L14.1 11.9L15.6 18.3L10 14.9L4.4 18.3L5.9 11.9L1 7.6L7.4 7.1Z", // star
  "M10 2L18.5 17H1.5Z", // triangle
  "M13 2A8.5 8.5 0 1 0 18 13.5A7 7 0 0 1 13 2Z", // moon
  "M10 3A7 7 0 1 1 9.99 3Z", // disc
  "M7.5 2H12.5V7.5H18V12.5H12.5V18H7.5V12.5H2V7.5H7.5Z", // plus
  "M3.5 3.5H16.5V16.5H3.5Z", // square
  "M12 1L4 11.5H9L7.5 19L16 8H11Z", // lightning
  "M10 1L17.5 10L10 19L2.5 10Z", // diamond
  "M10 2A8 8 0 1 1 9.99 2ZM10 6.5A3.5 3.5 0 1 0 10.01 6.5Z", // ring
  "M2 3.5H18V8H2ZM2 12H18V16.5H2Z", // two bars
] as const;

/** Dark with a light edge: it reads on every liquid, and still does when a phone repaints the colours its own way. */
export function Sign({ liquid }: { liquid: number }) {
  return (
    <svg aria-hidden data-sign={liquid} viewBox="0 0 20 20" className="h-[66%] max-h-4 w-auto overflow-visible">
      <path d={SIGNS[liquid]} fill="#1d2126" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" fillRule="evenodd" />
    </svg>
  );
}

const KEY = "salon-flacons-symboles-v1";
const listeners = new Set<() => void>();
let kept: string | null = null;
const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return kept;
  }
};
const listen = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

/** Whether the liquids carry their signs, a choice kept on this device. */
export function useSigns(): [boolean, () => void] {
  const on = useSyncExternalStore(listen, read, () => null) === "1";
  return [
    on,
    () => {
      kept = on ? "0" : "1";
      try {
        localStorage.setItem(KEY, kept);
      } catch {}
      listeners.forEach((f) => f());
    },
  ];
}
