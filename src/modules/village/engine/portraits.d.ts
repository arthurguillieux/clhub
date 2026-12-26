import type { House } from "../domain/house";
import type { Look } from "../domain/look";

export function portrait(look: Look, options?: { head?: boolean; size?: number; a?: number; p?: number; zoom?: number }): string;
export function pieceThumb(where: "in" | "out", k: string, c?: number, t?: number, b?: number): string;
export function houseThumb(house: House): string;
export function closeStudio(): void;
