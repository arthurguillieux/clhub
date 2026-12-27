"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/core/ui/components/Button";
import type { loadEngine } from "./store";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

/** The sword's button: a touch is a stroke; kept down until the blade shines, then let go, it goes all the way round. */
export function Strike({ name, engine }: { name: string; engine: React.RefObject<Engine | null> }) {
  const pointed = useRef(false);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => () => release.current?.(), []);
  return (
    <Button
      className="min-h-12 touch-none px-6 text-base shadow-xl select-none [-webkit-touch-callout:none]"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button || release.current) return;
        pointed.current = true;
        engine.current?.press(true);
        // Wherever the finger is lifted.
        const up = () => {
          for (const k of ["pointerup", "pointercancel"]) window.removeEventListener(k, up);
          release.current = null;
          engine.current?.press(false);
          // The click that follows says nothing more.
          setTimeout(() => (pointed.current = false), 350);
        };
        release.current = up;
        for (const k of ["pointerup", "pointercancel"]) window.addEventListener(k, up);
      }}
      onClick={() => {
        // From the keyboard, or read aloud: a simple stroke.
        if (!pointed.current) engine.current?.act("coup");
      }}
    >
      {name}
    </Button>
  );
}
