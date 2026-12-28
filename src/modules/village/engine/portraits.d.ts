import type { GoatLook } from "../domain/goats";
import type { House } from "../domain/house";
import type { Look } from "../domain/look";

export function portrait(look: Look, options?: { head?: boolean; size?: number; a?: number; p?: number; zoom?: number }): string;
export function pieceThumb(where: "in" | "out", k: string, c?: number, t?: number, b?: number, s?: number, n?: string): string;
/** Something of the album (domain/souvenirs.ts). */
export function keepThumb(k: string): string;
/** Something carried (domain/bag.ts), or the album. */
export function bagThumb(k: string): string;
export function goatThumb(look: GoatLook): string;
/** A garden gnome (domain/gnomes.ts). */
export function gnomeThumb(code: string, size?: number, a?: number): string;
export function houseThumb(house: House, size?: number): string;
/** The living room, as it is furnished. */
export function insideThumb(house: House): string;
export function closeStudio(): void;
