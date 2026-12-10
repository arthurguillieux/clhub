/** The cabinet's other looks, for whoever has a score on every game. Cosmetic only (see globals.css). */
export const SKINS = [
  { id: "neon", label: "Néon" },
  { id: "gameboy", label: "Game Boy" },
  { id: "rouge", label: "Rouge rétro" },
  { id: "gris", label: "Noir et blanc" },
] as const;
export type SkinId = (typeof SKINS)[number]["id"];
export const SKIN_COOKIE = "arcade-skin";
export const skinOf = (value: string | undefined): SkinId => SKINS.find((s) => s.id === value)?.id ?? "neon";
/** The badge that keeps the looks unlocked, even once new games arrive. */
export const WHOLE_ROOM_KEY = "tour-de-la-salle";
