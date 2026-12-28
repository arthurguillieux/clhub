import type { DecorId } from "@/core/decor/decors";

/** The Salon's pastels, as they are all year round. */
export const PASTEL = {
  cream: "#fbf5ea",
  paper: "#fffaf0",
  sage: "#b9cdb0",
  sageD: "#6f8c68",
  sageInk: "#47624a",
  blush: "#f2c9c4",
  blushD: "#c9807a",
  sky: "#c4d9e8",
  skyD: "#6d93ad",
  butter: "#f5e2a8",
  butterD: "#c9a64a",
  lilac: "#d8cbe6",
  lilacD: "#9a86b4",
  peach: "#f6d2b5",
  peachD: "#cf9468",
  ink: "#4a4a40",
  muted: "#8b8a7c",
  wood: "#d9bf9b",
} as const;

/** The same colours dressed for a season (core/decor): the Room sets these variables while a décor is on. */
export const DECOR_VARS: Record<DecorId, Record<string, string>> = {
  noel: {
    "--sl-cream": "#fbf3ea",
    "--sl-paper": "#fffaf3",
    "--sl-sage": "#a9c7a8",
    "--sl-sageD": "#2f6b4a",
    "--sl-sageInk": "#1f4d37",
    "--sl-blush": "#f0b8b8",
    "--sl-blushD": "#b8333f",
    "--sl-butter": "#f6e3a1",
    "--sl-butterD": "#c99a2e",
    "--sl-sky": "#cfe3f0",
    "--sl-skyD": "#5f8fb0",
    "--sl-lilac": "#e3d3e6",
    "--sl-lilacD": "#8f5a86",
    "--sl-peach": "#f3cfb0",
    "--sl-peachD": "#b86b3a",
    "--sl-ink": "#40362f",
    "--sl-muted": "#85766a",
    "--sl-wood": "#cfa77a",
  },
  halloween: {
    "--sl-cream": "#fbf1e6",
    "--sl-paper": "#fffaf3",
    "--sl-sage": "#cdb79c",
    "--sl-sageD": "#7a4a8f",
    "--sl-sageInk": "#4b2a5e",
    "--sl-blush": "#f3c3a0",
    "--sl-blushD": "#c2571c",
    "--sl-butter": "#f7dc95",
    "--sl-butterD": "#c98a1e",
    "--sl-sky": "#d6cbe8",
    "--sl-skyD": "#7d63a8",
    "--sl-lilac": "#dccbea",
    "--sl-lilacD": "#7d4fa6",
    "--sl-peach": "#f7c896",
    "--sl-peachD": "#c96a1c",
    "--sl-ink": "#3d3036",
    "--sl-muted": "#84727a",
    "--sl-wood": "#b98f68",
  },
};

/** The Salon's colours: soft, warm, the same whatever the club's theme. Each one reads a variable (set at Christmas) and falls back to its pastel. */
export const P = Object.fromEntries(Object.entries(PASTEL).map(([k, hex]) => [k, `var(--sl-${k}, ${hex})`])) as { [K in keyof typeof PASTEL]: string };

/** Six wools: the body of the thread, and a deeper tone for its arrow. The pieces of a game keep their own colours all year. */
export const WOOLS = [
  { body: PASTEL.blush, deep: PASTEL.blushD },
  { body: PASTEL.sky, deep: PASTEL.skyD },
  { body: PASTEL.butter, deep: PASTEL.butterD },
  { body: PASTEL.sage, deep: PASTEL.sageD },
  { body: PASTEL.lilac, deep: PASTEL.lilacD },
  { body: PASTEL.peach, deep: PASTEL.peachD },
] as const;

/** Titles in a warm serif, the rest in a round sans. */
export const SERIF = "font-[Georgia,'Iowan_Old_Style','Palatino_Linotype',serif]";

/** Twelve liquids: six soft ones, then six deep ones for the levels with more than six colours. Far enough from each other that none is taken for its neighbour. */
export const LIQUIDS = ["#f3b3c4", "#a8d8f0", "#f8e79a", "#b2d99a", "#d2bdf0", "#f5a670", "#c0504f", "#3f78ad", "#c39220", "#4a8a55", "#7a52a8", "#7d5238"] as const;
