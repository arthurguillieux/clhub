import type { Heard } from "../domain/organ";

/** Its stops: their name, then the pipes that each of them opens. */
export const STOPS: [name: string, ranks: [number, number, number][]][];
/** What it can play by itself: its name, who wrote it, then when, how long (in seconds) and which note. */
export const PIECES: [name: string, by: string, notes: [number, number, number][]][];
/** `calm`: only to listen, the sound is prepared well ahead; at the keyboards, it must come at once. */
export function wake(calm: boolean): void;
/** Does its clock run? Not until the page has been touched. */
export function running(): boolean;
export function rest(): void;
export function level(): number;
export function listen(from: Heard, slow?: number): void;
/** `after`: in so many seconds, on the clock of the sound itself. */
export function press(note: number, stops: number, after?: number): void;
export function release(note: number, after?: number): void;
export function quiet(): void;
