/**
 * How a villager looks: every choice is an index in one of the lists below. Append to a list, never reorder it:
 * the saved looks hold the numbers. The 3D engine draws from the same lists.
 */

export const SPECIES = ["Humain", "Ours", "Chat", "Chien", "Lapin", "Renard", "Panda", "Koala", "Souris", "Écureuil", "Grenouille", "Canard", "Pingouin", "Sekhmet", "Capucin"];
/** The goddess with the head of a lioness, the capuchin of the Renaissance: each only for the founder whose totem it is (data/village.ts). Nobody becomes them by chance. */
export const SEKHMET = 13;
export const CAPUCHIN = 14;
const BY_CHANCE = SEKHMET;
export const FURS = ["#9a6440", "#c08a55", "#ecbb6a", "#e8843c", "#f3e2c4", "#faf7f0", "#a3a9b8", "#45404c", "#86b8e6", "#f7adc0", "#86cf80", "#fad653"];
export const FUR_NAMES = ["Brun", "Caramel", "Miel", "Roux", "Crème", "Blanc", "Gris", "Noir", "Bleu", "Rose", "Vert", "Jaune"];
/** The fur each species comes with. */
export const NATURAL_FUR = [0, 0, 2, 1, 4, 3, 5, 6, 6, 3, 10, 11, 7, 0, 0];
export const MARKINGS = ["Uni", "Masque clair", "Taches", "Rayures"];
export const SKINS = ["#fbe3d0", "#f3cdb0", "#eab98f", "#d39b6b", "#b87a4e", "#8d5a3a", "#6a4029", "#472a1d"];
export const HAIR_COLORS = ["#2b2220", "#5a3522", "#8a5a30", "#d9a441", "#efd68a", "#c4502e", "#8e939f", "#e9e9f0", "#e86aa8", "#4f7df0", "#3fae8a", "#8f57c9"];
export const HAIR_COLOR_NAMES = ["Noir", "Brun", "Châtain", "Blond", "Blond clair", "Roux", "Gris", "Blanc", "Rose", "Bleu", "Vert", "Violet"];
export const HAIRCUTS = ["Courts", "Longs", "Bouclés", "Carré", "Chignon", "Queue de cheval", "Tresses", "Afro", "Crête", "Rasés", "Chauve"];
export const BEARDS = ["Aucune", "Moustache", "Bouc", "Courte", "Longue"];
export const CLOTH_COLORS = ["#e8404d", "#2f9e6b", "#3f7fe0", "#8f57c9", "#f0a93a", "#2b2b3a", "#e86aa8", "#3fb5b0", "#8a5a3a", "#f4efe4", "#7d8597", "#1f3a5f"];
export const CLOTH_COLOR_NAMES = ["Rouge", "Vert", "Bleu", "Violet", "Ocre", "Noir", "Rose", "Turquoise", "Brun", "Blanc", "Gris", "Marine"];
export const EYES = ["#1b1826", "#5a3a1e", "#3f78c4", "#3f8a55", "#7a7f8c"];
export const EYE_NAMES = ["Noirs", "Marron", "Bleus", "Verts", "Gris"];
export const EXPRESSIONS = ["Souriant", "Rieur", "Neutre", "Surpris"];
export const TOPS = ["Pull", "Chemise", "Veste ouverte", "Sweat à capuche", "Robe", "Salopette"];
export const PATTERNS = ["Uni", "Rayures", "Flocons"];
export const BOTTOMS = ["Pantalon", "Short", "Jupe"];
export const HATS = ["Rien", "Bonnet", "Bonnet de Noël", "Casquette", "Béret", "Chapeau", "Bois de renne", "Casque audio", "Couronne"];
export const GLASSES = ["Aucune", "Rondes", "Carrées", "De soleil"];
export const ACCESSORIES = ["Rien", "Écharpe", "Nœud papillon", "Sac à dos", "Appareil photo", "Collier"];
/** What this member may be: everyone but those two, unless it is their totem. */
export const mayBe = (es: number, totem: number | null | undefined) => (es !== SEKHMET && es !== CAPUCHIN) || totem === es;
/** Hers alone: what she wears, her very long hair, what she holds. */
export const OUTFITS = ["La guerrière", "La souveraine", "La gardienne"];
export const TRESSES = ["Libres", "À demi attachés", "Une longue tresse"];
export const BLONDS = ["#e2b04e", "#f3dc9a", "#c98f3f"];
export const BLOND_NAMES = ["Doré", "Clair", "Miel"];
export const HANDS = ["Sceptre et ankh", "Deux khépeshs", "La flamme", "Mains libres"];
export const DISCS = ["Sans", "Avec"];
/** His alone: his face, his velvets, what he holds. */
export const MUZZLES = ["Capucin à face blanche", "Capucin brun"];
export const CAPES = ["Cape à revers de satin", "Manteau de fourrure", "Pourpoint seul"];
export const CAPE_COLORS = ["#7d1c3c", "#5b2a78", "#4a1c44"];
export const CAPE_COLOR_NAMES = ["Bordeaux", "Violet", "Prune et bordeaux"];
export const BERETS = ["Béret à plume", "Grand béret", "Tête nue"];
export const HELD = ["Rien", "Un pinceau", "Une banane"];
export const HEIGHTS = ["Petite", "Moyenne", "Grande"];
export const BUILDS = ["Fine", "Moyenne", "Ronde"];

/** Below, 0 is what nobody has chosen yet, dark as it always was: red comes after the others. */
export const RED_BELOW = CLOTH_COLORS.length;
export const colorBelow = (v: number) => (v === RED_BELOW ? 0 : v || 5);

/** Each part of a look, and how many choices it has. Two-letter names, as the engine reads them. */
const CHOICES = {
  /** species, fur, markings */
  es: SPECIES.length,
  fu: FURS.length,
  mk: MARKINGS.length,
  sk: SKINS.length,
  /** hair: colour, cut */
  hc: HAIR_COLORS.length,
  hs: HAIRCUTS.length,
  /** hat, its colour */
  ht: HATS.length,
  hk: CLOTH_COLORS.length,
  ac: ACCESSORIES.length,
  ta: HEIGHTS.length,
  si: BUILDS.length,
  ye: EYES.length,
  ex: EXPRESSIONS.length,
  ba: BEARDS.length,
  gl: GLASSES.length,
  /** top: cut, colour, pattern, second colour */
  to: TOPS.length,
  co: CLOTH_COLORS.length,
  mo: PATTERNS.length,
  k2: CLOTH_COLORS.length,
  /** bottom, its colour, shoes */
  bt: BOTTOMS.length,
  bc: CLOTH_COLORS.length + 1,
  sc: CLOTH_COLORS.length + 1,
  /** Sekhmet: outfit, hair, its blond, hands, the disc of the sun */
  sd: OUTFITS.length,
  sh: TRESSES.length,
  sb: BLONDS.length,
  sm: HANDS.length,
  so: DISCS.length,
  /** The capuchin: face, clothes, their colour, hat, hand */
  cv: MUZZLES.length,
  cw: CAPES.length,
  cy: CAPE_COLORS.length,
  ch: BERETS.length,
  cm: HELD.length,
} as const;

export type LookPart = keyof typeof CHOICES;
export type Look = Record<LookPart, number>;
export const LOOK_PARTS = Object.keys(CHOICES) as LookPart[];
const THEIRS: LookPart[] = ["sd", "sh", "sb", "sm", "so", "cv", "cw", "cy", "ch", "cm"];

export const PLAIN_LOOK: Look = { es: 0, fu: 0, mk: 0, sk: 2, hc: 0, co: 0, hs: 0, ht: 0, ac: 0, ta: 1, si: 1, ye: 0, ex: 0, ba: 0, gl: 0, hk: 0, to: 0, mo: 0, k2: 9, bt: 0, bc: 0, sc: 0, sd: 1, sh: 0, sb: 0, sm: 0, so: 0, cv: 0, cw: 0, cy: 0, ch: 0, cm: 0 };

/** Whatever comes from outside, made a look: an unknown or missing part takes its plain value. */
export function readLook(raw: unknown): Look {
  const from = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const look = { ...PLAIN_LOOK };
  for (const part of LOOK_PARTS) {
    const v = from[part];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < CHOICES[part]) look[part] = v;
  }
  return look;
}

/** A number that stays the same for a given id. */
export const seedOf = (id: string) => [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);

/** A small repeatable dice: the same seed gives the same draws. */
export function diceOf(seed: number): (sides: number) => number {
  let n = (seed % 2147483646) + 1;
  return (sides) => {
    n = (n * 16807) % 2147483647;
    return n % sides;
  };
}

/** Dressed at random: an animal most of the time, in its own fur. */
export function randomLook(dice: (sides: number) => number): Look {
  const look = { ...PLAIN_LOOK };
  // What came later stays plain: the same person keeps the same first look.
  for (const part of LOOK_PARTS) if (!THEIRS.includes(part)) look[part] = dice(part === "es" ? BY_CHANCE : part === "bc" || part === "sc" ? RED_BELOW : CHOICES[part]);
  look.es = dice(4) === 0 ? 0 : 1 + dice(BY_CHANCE - 1);
  look.fu = NATURAL_FUR[look.es]!;
  look.mk = 0;
  look.hc = dice(8);
  look.ba = 0;
  look.ex = dice(2);
  if (dice(3)) look.gl = 0;
  if (dice(3)) look.ht = 0;
  if (look.ht === 2 || look.ht === 6 || look.ht === 8) look.ht = 1; // the costumes are a choice, not a surprise
  return look;
}

/** What someone looks like until they choose: always the same for the same person. */
export const defaultLook = (id: string): Look => randomLook(diceOf(seedOf(id)));
/** The same for a child: small, in overalls or a jumper. */
export const defaultChildLook = (id: string): Look => ({ ...defaultLook(id), ta: 0, gl: 0, ac: 0, to: seedOf(id) % 2 ? 5 : 0 });
