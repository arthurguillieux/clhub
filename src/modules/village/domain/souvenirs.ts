import type { Point } from "./wild";

/**
 * The album: a few things that lie about the village, and a few moments, one keeps a picture of. No order, no count to
 * reach, nobody else sees whose is fuller; what isn't found today will be there another day.
 */
export interface Souvenir {
  k: string;
  n: string;
  /** What is written under its picture. */
  text: string;
  /** On its empty place, for who wonders. */
  hint: string;
  /** It lies somewhere: in the village or in the Agora, at this cell; only from dusk to dawn, or only in the snow. */
  lies?: { scene: "village" | "agora"; at: Point; when?: "dark" | "snow" };
}

export const SOUVENIRS: Souvenir[] = [
  { k: "gland", n: "Un gland coiffé", text: "Il a gardé son chapeau, même en forêt.", hint: "Au bord d'un sentier, sous les arbres.", lies: { scene: "village", at: [3, -17] } },
  { k: "galet", n: "Un galet en cœur", text: "La mare l'a poli pendant des années, pour toi.", hint: "Au bord de l'eau.", lies: { scene: "village", at: [25, -23] } },
  { k: "bateau", n: "Un bateau en papier", text: "Amarré au bout du ponton. Son capitaine n'est jamais revenu.", hint: "Tout au bout des planches.", lies: { scene: "village", at: [17, -25] } },
  { k: "cerfvolant", n: "Un cerf-volant perdu", text: "Il a fini sa course derrière la colline.", hint: "Le vent l'a poussé derrière la colline.", lies: { scene: "village", at: [45, -35] } },
  { k: "bocal", n: "Un bocal à lucioles", text: "Le couvercle est ouvert : elles restent parce qu'elles veulent bien.", hint: "Dans la clairière, quand le jour baisse.", lies: { scene: "village", at: [0, -31], when: "dark" } },
  { k: "cle", n: "Une vieille clé", text: "Elle n'ouvre aucune porte du village. Toutes ont été essayées.", hint: "Derrière le kiosque à fleurs, là où personne ne passe.", lies: { scene: "village", at: [28, 22] } },
  { k: "jeton", n: "Un jeton d'arcade", text: "Bon pour une partie, sur une borne qui n'existe plus.", hint: "Il a roulé, dans l'Agora.", lies: { scene: "agora", at: [15.4, 19.4] } },
  { k: "as", n: "Un as de cœur", text: "Il manque donc une carte dans un jeu, quelque part.", hint: "Tombé d'une table, en terrasse.", lies: { scene: "village", at: [19.2, 25.3] } },
  { k: "moufle", n: "Une moufle esseulée", text: "Si tu croises une main froide, demande-lui.", hint: "Quand il neige, quelqu'un laisse des traces.", lies: { scene: "village", at: [7, -39], when: "snow" } },
  { k: "plume", n: "Une plume de fuyard", text: "Le dindon court toujours.", hint: "Quelqu'un traverse parfois le village à toutes jambes." },
  { k: "carotte", n: "Une carotte de rechange", text: "Au cas où le bonhomme de neige perdrait la sienne.", hint: "Quand il neige, devant l'Agora, un bonhomme attend des bras." },
  { k: "renard", n: "Le renard", text: "Il a posé son museau dans ta main. Une seconde.", hint: "Il aime les gens qui ne sont pas pressés." },
  { k: "herisson", n: "Le hérisson", text: "Il pique, mais il a bon fond.", hint: "Il dort tout l'hiver. Patience." },
  { k: "panorama", n: "Le village vu d'en haut", text: "Cherche ta maison.", hint: "Il y a une longue-vue, là-haut." },
  { k: "voeu", n: "Une étoile filante", text: "Le vœu, lui, reste secret.", hint: "La nuit, lève parfois la tête." },
  { k: "arc", n: "Un arc-en-ciel", text: "Personne n'a trouvé où il se pose.", hint: "En plein jour, à la belle saison." },
  { k: "aurore", n: "Une aurore boréale", text: "Rare sous nos latitudes. Tu étais là.", hint: "Certaines nuits, le ciel danse." },
];
export const souvenir = (k: string) => SOUVENIRS.find((s) => s.k === k);
/** Those lying in this scene now, but those found already. */
export const lying = (scene: string, found: ReadonlySet<string>, dark: boolean, snow: boolean) =>
  SOUVENIRS.filter((s) => s.lies?.scene === scene && !found.has(s.k) && (!s.lies.when || (s.lies.when === "dark" ? dark : snow)));

/** The steps in the snow, from the road to the mitten, one after the other. */
export const FOOTSTEPS: Point[] = [[12.6, -9.6], [9.5, -13.2], [8.6, -18], [7.3, -23], [7.2, -28.5], [7.8, -33], [7.6, -36.2], [7.5, -38.2]];

// ───────── The rare moments: worked out from the hour, so that everyone sees them together ─────────

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
/** A number drawn from a number, always the same. */
export function draw(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export type Moment = "voeu" | "arc" | "aurore";
const SLOT = 12 * MINUTE;
/** What the sky is doing at this moment. `sun`: its height in degrees; `snow`: it is snowing. */
export function momentAt(ms: number, sun: number, snow: boolean): Moment | null {
  const minute = Math.floor(ms / MINUTE) % 60;
  if (sun < -6) {
    // The nights go from noon to noon.
    const night = Math.floor((ms - DAY / 2) / DAY);
    if (draw(night) % 4 === 0 && minute >= 10 && minute < 25) return "aurore";
    const slot = Math.floor(ms / SLOT),
      from = slot * SLOT + (draw(slot) % 660) * 1000;
    return draw(slot + 7) % 3 === 0 && ms >= from && ms < from + 12_000 ? "voeu" : null;
  }
  return sun > 5 && !snow && draw(Math.floor(ms / DAY) + 3) % 3 === 0 && minute >= 30 && minute < 45 ? "arc" : null;
}
/** Where the cat sleeps tonight, among so many homes; null by day: it is in the Agora. `hour`: here. */
export const catHome = (ms: number, hour: number, homes: number): number | null => (homes && (hour >= 20 || hour < 9) ? draw(Math.floor((ms - DAY / 2) / DAY) + 11) % homes : null);
