"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLongPoll } from "@/app/(killer)/killer/useLongPoll";
import { applyDemo, keyToAction, type DemoState, type DemoView } from "@/modules/loups/demo/state";
import { SFX } from "../../projection/[token]/sfx";
import { demoAction } from "../actions";
import { H, StationScene, W } from "./scene";
import { startWind } from "./wind";

const WIND = { calme: 0.16, blizzard: 0.95, aurore: 0.05 };

/** The noise a change makes. */
function play(before: DemoState, now: DemoState) {
  if (now.banner?.tone === "bad" && !now.intruder) return SFX.deny();
  if (now.intruder && !before.intruder) return SFX.zap();
  if (now.intruder?.penguin && !before.intruder?.penguin) return SFX.ok();
  if (now.power !== before.power) return now.power ? SFX.neon() : SFX.zap();
  if (now.doors.length !== before.doors.length) return SFX.door();
  if (now.card) return SFX.ok();
  if (now.weather !== before.weather) return SFX.wind();
  SFX.click();
}

/**
 * The demonstration's screen. It follows the phone; and its own keyboard does everything too, on the
 * spot, so the show goes on if the phone or the network lets go.
 */
export function Screen({ initial }: { initial: DemoView }) {
  const { data } = useLongPoll<DemoView>("/api/scenario/demo/poll", initial);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<StationScene | null>(null);
  const current = useRef<DemoState>(initial);
  const seen = useRef(initial.version);
  const pending = useRef(0);
  const wind = useRef<ReturnType<typeof startWind>>(null);
  const [started, setStarted] = useState(false);

  const show = useCallback((next: DemoState) => {
    const before = current.current;
    if (next.n === before.n) return;
    current.current = next;
    scene.current?.set(next, performance.now());
    if (!wind.current) return;
    play(before, next);
    wind.current(WIND[next.weather]);
  }, []);

  useEffect(() => {
    // Only what's new on the server, and never in the middle of a run of keys: an answer already seen
    // (or late) would take the screen back.
    if (!data || data.version <= seen.current) return;
    seen.current = data.version;
    if (pending.current === 0) show(data);
  }, [data, show]);

  useEffect(() => {
    const c = canvas.current?.getContext("2d", { alpha: false });
    if (!c) return;
    const font = getComputedStyle(canvas.current!).fontFamily;
    let request = 0;
    scene.current = new StationScene(c, font, current.current);
    const loop = (now: number) => {
      scene.current?.frame(now);
      request = requestAnimationFrame(loop);
    };
    request = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(request);
  }, []);

  // The alarm, while something walks in.
  useEffect(() => {
    if (!started) return;
    const alarm = setInterval(() => {
      const i = current.current.intruder;
      if (i && !i.penguin) SFX.deny();
    }, 1600);
    return () => clearInterval(alarm);
  }, [started]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const action = keyToAction(e.key, current.current);
      if (!action) return;
      show(applyDemo(current.current, action));
      // The phone hears about it when the network is there; the screen doesn't wait for it.
      pending.current++;
      demoAction(action)
        .catch(() => null)
        .then((answer) => {
          pending.current--;
          if (!answer || pending.current > 0) return;
          seen.current = Math.max(seen.current, answer.version);
          show(answer);
        });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show]);

  const start = () => {
    wind.current ??= startWind();
    wind.current?.(WIND[current.current.weather]);
    document.documentElement.requestFullscreen?.().catch(() => {});
    setStarted(true);
  };

  return (
    <div className="pj" style={started ? { cursor: "none" } : undefined}>
      <div className="pj-screen">
        <canvas ref={canvas} width={W} height={H} className="scn-vt block h-full w-full" role="img" aria-label="La station témoin" />
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.4)), repeating-linear-gradient(#0003 0 1px, transparent 1px 3px)" }} />
        {!started && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black/70 text-center">
            <button type="button" onClick={start} className="scn-btn scn-btn-primary px-8 py-4 text-2xl">
              Lancer l&apos;écran avec le son
            </button>
            <p className="scn-vt text-xl text-[var(--scn-ice)]">Ensuite, tout se pilote depuis le téléphone</p>
          </div>
        )}
      </div>
    </div>
  );
}
