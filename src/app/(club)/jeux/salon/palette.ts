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

/** The same colours dressed for Christmas (fir, cranberry, gold, frost): the Room sets these variables while the décor is on. */
export const NOEL_VARS: Record<string, string> = {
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

/** Twelve liquids: the six wools, then six deeper tones for the levels with more than six colours. */
export const LIQUIDS = [PASTEL.blush, PASTEL.sky, PASTEL.butter, PASTEL.sage, PASTEL.lilac, PASTEL.peach, "#d98f8a", "#6d93ad", "#d6b04a", "#7fa377", "#a48cc0", "#d9996a"] as const;
