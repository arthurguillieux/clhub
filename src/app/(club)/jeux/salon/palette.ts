/** The Salon's colours: soft, warm, the same whatever the club's theme. */
export const P = {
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

/** Six wools: the body of the thread, and a deeper tone for its arrow. */
export const WOOLS = [
  { body: P.blush, deep: P.blushD },
  { body: P.sky, deep: P.skyD },
  { body: P.butter, deep: P.butterD },
  { body: P.sage, deep: P.sageD },
  { body: P.lilac, deep: P.lilacD },
  { body: P.peach, deep: P.peachD },
] as const;

/** Titles in a warm serif, the rest in a round sans. */
export const SERIF = "font-[Georgia,'Iowan_Old_Style','Palatino_Linotype',serif]";

/** Twelve liquids: the six wools, then six deeper tones for the levels with more than six colours. */
export const LIQUIDS = [P.blush, P.sky, P.butter, P.sage, P.lilac, P.peach, "#d98f8a", "#6d93ad", "#d6b04a", "#7fa377", "#a48cc0", "#d9996a"] as const;
