import type { DamageColor } from "@/modules/jeux/domain/damage";

/** The arena's colours: yellow digits on a background of one's choice among seven (on the yellow one, the digits turn white). */
export const YELLOW = "#ffcb05";
export const INK = "#1d2b6b";

export const SKIN: Record<DamageColor, { name: string; from: string; to: string; edge: string; digit?: string; plus?: string }> = {
  rouge: { name: "Rouge", from: "#e8412f", to: "#b3201a", edge: "#ff8a6b" },
  bleu: { name: "Bleu", from: "#3a6be0", to: "#213e9c", edge: "#8fb0ff" },
  vert: { name: "Vert", from: "#2fae5f", to: "#167a3d", edge: "#8ff0b0" },
  violet: { name: "Violet", from: "#8e55e0", to: "#5a2fa8", edge: "#c9a6ff" },
  rose: { name: "Rose", from: "#e2569c", to: "#a82a6b", edge: "#ffa6d0" },
  jaune: { name: "Jaune", from: "#f2b705", to: "#c47f00", edge: "#ffe27a", digit: "#ffffff", plus: "#ffffff" },
  noir: { name: "Noir", from: "#3a3f52", to: "#14171f", edge: "#9aa3bd" },
};
