"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { applyMove, solvedCube, type Cube, type Move } from "@/modules/arcade/domain/cube";
import { lit as litOf, type Lit } from "@/modules/arcade/domain/cubeTutorial";
import { drawCube, type Turning, type View } from "./cubeDraw";

export interface StageApi {
  set(cube: Cube): void;
  get(): Cube;
  /** Queues turns, each lasting `ms`. `user` marks the turns that come from the player (they are reported back). */
  play(moves: Move[], ms: number, user?: boolean): void;
  /** Drops what is queued and the turn under way. */
  stop(): void;
  busy(): boolean;
}

const SIZE = 640;
const REST: View = { ay: -0.62, ax: 0.5 };

/**
 * The cube on its canvas: it turns its layers one after the other, and the player turns the whole cube by dragging.
 * `lightUp` lights some pieces and dims the rest (the pieces, not the places: they follow the turns).
 */
export function CubeStage({ ref, lightUp, spin, onTurn, label }: { ref: Ref<StageApi>; lightUp?: Lit | null; spin?: boolean; onTurn?: (cube: Cube, move: Move) => void; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cube = useRef<Cube>(solvedCube());
  const queue = useRef<{ move: Move; ms: number; user: boolean }[]>([]);
  const current = useRef<{ move: Move; ms: number; user: boolean; start: number } | null>(null);
  const view = useRef<View>({ ...REST });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const props = useRef({ lightUp, spin, onTurn });
  useEffect(() => {
    props.current = { lightUp, spin, onTurn };
  });

  useImperativeHandle(ref, () => ({
    set: (c) => {
      cube.current = c;
      view.current = { ...REST };
      queue.current = [];
      current.current = null;
    },
    get: () => cube.current,
    play: (moves, ms, user = false) => {
      for (const move of moves) queue.current.push({ move, ms, user });
    },
    stop: () => {
      queue.current = [];
      current.current = null;
    },
    busy: () => current.current !== null || queue.current.length > 0,
  }));

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!current.current && queue.current.length) current.current = { ...queue.current.shift()!, start: now };
      let turning: Turning | null = null;
      const cur = current.current;
      if (cur) {
        const progress = Math.min(1, (now - cur.start) / cur.ms);
        // an ease in and out, so a turn feels like a turn
        turning = { move: cur.move, progress: progress < 0.5 ? 2 * progress * progress : 1 - 2 * (1 - progress) ** 2 };
        if (progress >= 1) {
          cube.current = applyMove(cube.current, cur.move);
          current.current = null;
          turning = null;
          if (cur.user) props.current.onTurn?.(cube.current, cur.move);
        }
      }
      if (props.current.spin && !drag.current) view.current = { ...view.current, ay: view.current.ay + dt * 0.35 };
      const ctx = canvas.current?.getContext("2d");
      if (ctx) {
        const kind = props.current.lightUp;
        drawCube(ctx, cube.current, view.current, turning, kind ? litOf(cube.current, kind) : null, 14);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvas}
      width={SIZE}
      height={SIZE * 0.78}
      className="block w-full cursor-grab touch-none select-none"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        view.current = { ay: view.current.ay + (e.clientX - d.x) * 0.012, ax: Math.max(-1.35, Math.min(1.35, view.current.ax + (e.clientY - d.y) * 0.012)) };
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    />
  );
}
