"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const MARGIN = 16;
const MIN_SCALE = 0.5;

/**
 * Keeps the whole cabinet inside the window, on a computer as on a phone: when it is taller than what the
 * window offers, it is drawn smaller (never bigger), from the top and centred. Touch and mouse positions are
 * read from the screen's real rectangle, so they stay right at any size.
 */
export function Fit({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  const placed = useRef(false);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => {
      const natural = el.offsetHeight;
      if (!natural) return;
      const scale = Math.max(MIN_SCALE, Math.min(1, (window.innerHeight - MARGIN * 2) / natural));
      setFit((f) => (f.scale === scale && f.height === natural ? f : { scale, height: natural }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Once, when the cabinet is first sized: bring it fully into view if part of it is off-screen.
  useEffect(() => {
    if (placed.current || !fit.height) return;
    placed.current = true;
    const r = outer.current?.getBoundingClientRect();
    if (r && (r.top < 0 || r.bottom > window.innerHeight)) outer.current?.scrollIntoView({ block: "center" });
  }, [fit.height]);

  return (
    <div ref={outer} style={fit.height ? { height: fit.height * fit.scale } : undefined}>
      <div ref={inner} style={{ transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined, transformOrigin: "top center" }}>
        {children}
      </div>
    </div>
  );
}
