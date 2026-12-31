import type { Heard } from "../domain/organ";

/** Its stops: their name, then the pipes that each of them opens. */
export const STOPS: [name: string, ranks: [number, number, number][]][];
/** What it can play by itself: its name, who wrote it, then when, how long (in seconds) and which note. */
export const PIECES: [name: string, by: string, notes: [number, number, number][]][];
export function wake(): void;
export function rest(): void;
export function level(): number;
export function listen(from: Heard, slow?: number): void;
export function press(note: number, stops: number): void;
export function release(note: number): void;
export function quiet(): void;
