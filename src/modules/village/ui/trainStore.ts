"use client";

import { useSyncExternalStore } from "react";
import { onTold } from "@/core/presence/link";
import type { Train } from "../domain/train";

/** The little train as this page knows it (data/train.ts): told by the club, and dated by this page's own clock. */
export interface Ride extends Omit<Train, "left"> {
  /** When it leaves, for Date.now(). */
  at: number;
  /** I am aboard. */
  mine: boolean;
}
const readers = new Set<() => void>();
let ride: Ride | null = null;
/** Who I am: said by the village, or by the train when I get on. */
let me: string | null = null;
export function iRide(id: string): void {
  if (me === id) return;
  me = id;
  if (!ride) return;
  ride = { ...ride, mine: id in ride.seats };
  readers.forEach((f) => f());
}
export function setTrain(told: Train | null): void {
  if (!told && !ride) return;
  if (told) {
    const { left, ...rest } = told,
      at = Date.now() + left;
    // The same ride told again: its hour doesn't move for a slow message.
    ride = { ...rest, mine: !!me && me in told.seats, at: ride?.seed === told.seed ? Math.min(ride.at, at) : at };
  } else ride = null;
  readers.forEach((f) => f());
}
/** I get off: at once here, without waiting for the club to answer. Gives what puts me back in my seat if it never does. */
export function leaveSeat(): () => void {
  const before = ride;
  if (!before || !me) return () => {};
  const seats = Object.fromEntries(Object.entries(before.seats).filter(([id]) => id !== me));
  ride = { ...before, seats, taken: Math.max(0, before.taken - 1), mine: false };
  readers.forEach((f) => f());
  return () => {
    if (ride?.seed !== before.seed) return;
    ride = before;
    readers.forEach((f) => f());
  };
}
let hearing = 0;
let stops: (() => void)[] = [];
function subscribe(f: () => void) {
  readers.add(f);
  if (!hearing++) stops = [onTold<{ train?: Train | null }>("hello", (h) => setTrain(h.train ?? null)), onTold("train", setTrain)];
  return () => {
    readers.delete(f);
    if (!--hearing) stops.forEach((stop) => stop());
  };
}
export const useTrain = () =>
  useSyncExternalStore(
    subscribe,
    () => ride,
    () => null,
  );

/** Here, now, it isn't proposed: I am decorating, in the tower, or it is a television. */
let hushed = false;
export function hushTrain(yes: boolean): void {
  if (hushed === yes) return;
  hushed = yes;
  readers.forEach((f) => f());
}
export const useHushed = () =>
  useSyncExternalStore(
    subscribe,
    () => hushed,
    () => true,
  );
