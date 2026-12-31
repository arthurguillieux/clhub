"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import type { Listeners } from "../engine/village";
import type { Spot } from "../domain/spot";
import type { Scene, VillageWorld } from "../types";
import { loadEngine } from "./store";
import "./village.css";
// With the rest: the aura and the stone speak before the tower itself is loaded.
import "./tower.css";
import "./organ.css";

type Engine = Awaited<ReturnType<typeof loadEngine>>;

interface Props extends Listeners {
  world: VillageWorld | null;
  scene: Scene;
  homeId?: string | null;
  /** Where I was the last time: there, rather than at the start of `scene`. */
  back?: Spot | null;
  /** Starts with the houses coming out of the ground. */
  reveal?: boolean;
  /** The first picture is there. */
  onShown?: (engine: Engine) => void;
  /** No 3D on this device, or the engine couldn't be fetched. */
  onFail?: () => void;
  className?: string;
}

/** Where the engine draws. The scene and the reveal are those of the start: afterwards one asks the engine. */
export function VillageStage({ world, scene, homeId = null, back = null, reveal, className = "", onShown, onFail, onNear, onOpen, onAway, onScene, onEnter, onLift, onSelect, onDrop, onNudge, onRoom, onWalls, onPaint, onLead, onFind, onBuild, onWater, onGarden, onSpot, onTalk, onFoe, onRide, onMouseLook, onBoard, onBottle, onOrgan }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const running = useRef<Engine | null>(null);
  const ready = !!world;

  // The engine keeps one set of listeners for the whole visit: they read the latest ones here.
  const heard = useRef<Listeners>({});
  useEffect(() => {
    heard.current = { onNear, onOpen, onAway, onScene, onEnter, onLift, onSelect, onDrop, onNudge, onRoom, onWalls, onPaint, onLead, onFind, onBuild, onWater, onGarden, onSpot, onTalk, onFoe, onRide, onMouseLook, onBoard, onBottle, onOrgan };
  });
  const begin = useEffectEvent((engine: Engine, element: HTMLElement) => {
    engine.update(world!);
    const listeners: Listeners = {
      onNear: (l) => heard.current.onNear?.(l),
      onOpen: (w) => heard.current.onOpen?.(w),
      onAway: () => heard.current.onAway?.(),
      onScene: (s) => heard.current.onScene?.(s),
      onEnter: (h) => heard.current.onEnter?.(h),
      onLift: (t) => heard.current.onLift?.(t),
      onSelect: (t) => heard.current.onSelect?.(t),
      onDrop: (t, x, y) => heard.current.onDrop?.(t, x, y),
      onNudge: (x, y) => heard.current.onNudge?.(x, y),
      onRoom: (x, y) => heard.current.onRoom?.(x, y),
      onWalls: (l, up) => heard.current.onWalls?.(l, up),
      onPaint: (s) => heard.current.onPaint?.(s),
      onLead: () => heard.current.onLead?.(),
      onFind: (k) => heard.current.onFind?.(k),
      onBuild: (n) => heard.current.onBuild?.(n),
      onWater: (h, p) => heard.current.onWater?.(h, p),
      onGarden: (b, w) => heard.current.onGarden?.(b, w),
      onSpot: (s) => heard.current.onSpot?.(s),
      onTalk: (w) => heard.current.onTalk?.(w),
      onFoe: (f) => heard.current.onFoe?.(f),
      onRide: (yes) => heard.current.onRide?.(yes),
      onMouseLook: (yes) => heard.current.onMouseLook?.(yes),
      onBoard: () => heard.current.onBoard?.(),
      onOrgan: (yes) => heard.current.onOrgan?.(yes),
      onBottle: () => heard.current.onBottle?.(),
    };
    engine.mount(element, scene, homeId, listeners, reveal, back);
    engine.onceShown(() => onShown?.(engine));
    running.current = engine;
  });
  const fail = useEffectEvent(() => onFail?.());

  useEffect(() => {
    const element = box.current;
    if (!ready || !element) return;
    let gone = false;
    loadEngine()
      .then((engine) => {
        if (!gone) begin(engine, element);
      })
      .catch((e: unknown) => {
        console.error("village:", e);
        if (!gone) fail();
      });
    // Out of sight, nothing is drawn.
    const eye = new IntersectionObserver(([e]) => running.current?.pause(!e!.isIntersecting));
    eye.observe(element);
    return () => {
      gone = true;
      eye.disconnect();
      running.current?.unmount(element);
      running.current = null;
    };
  }, [ready]);

  useEffect(() => {
    if (world) running.current?.update(world);
  }, [world]);

  return <div ref={box} className={`vg-stage ${className}`} />;
}
