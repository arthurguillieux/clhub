/**
 * Where the Agora leads. One comes in from the south; the museum is right opposite, and the founders' four wings are two
 * to the left, two to the right: one each. A founder's totem (domain/founders.ts) gives their wing its name and its arms;
 * what it holds is theirs to decide, and until then one sees its empty room.
 */
import { CAPUCHIN, SPECIES } from "./look";

export type Side = "n" | "ne" | "e" | "w" | "nw";
export interface Wing {
  id: string;
  /** Before it has its totem. */
  name: string;
  /** The wall of the octagon its door is in. */
  side: Side;
  /** The founder it goes to, by their place among the portraits; the museum is everyone's. */
  seat: number | null;
  /** Its banner, and the walls of its room; `glow`: the colour of its name. */
  field: string;
  metal: string;
  glow: string;
  /** What one catches in front of it, another each day. */
  hints: string[];
}
export const WINGS: Wing[] = [
  { id: "musee", name: "Le musée", side: "n", seat: null, field: "#3a2560", metal: "#e6b84a", glow: "#ffe2a0", hints: [] },
  {
    id: "bleue", name: "L'aile bleue", side: "nw", seat: 0, field: "#23478f", metal: "#e6b84a", glow: "#6ec4ff",
    hints: [
      "Un coup de marteau. Un « aïe ». Un grand silence.",
      "Les plans sont étalés par terre. Quelqu'un les tient à l'envers.",
      "Un mot est punaisé là : « Le chantier est en avance. Personne ne sait comment. »",
      "Des pas au plafond. Beaucoup de pas, et tout petits.",
      "Ça sent la peinture fraîche. Du bleu, forcément.",
    ],
  },
  {
    id: "verte", name: "L'aile verte", side: "ne", seat: 1, field: "#1f6b4a", metal: "#e6d29a", glow: "#58ffb0",
    hints: [
      "Un mot est punaisé là : « Ne pas déplacer les cartons, quelqu'un dort dedans. »",
      "Quelque chose vient de tomber d'une étagère. Exprès, on dirait.",
      "Un ouvrier ressort couvert de paillettes. Il ne veut rien dire.",
      "Quelqu'un fredonne au fond de la salle, puis s'arrête net.",
      "Une feuille verte pousse entre deux lattes du parquet. Déjà.",
    ],
  },
  {
    id: "doree", name: "L'aile dorée", side: "w", seat: 2, field: "#d99a1e", metal: "#2a2118", glow: "#ffb52e",
    hints: [
      "On entend rouler un tapis. Il a l'air très, très long.",
      "Un mot est punaisé là : « Merci de ne plus nourrir les ouvriers. »",
      "Tout est emballé dans du papier doré. Même l'échelle.",
      "Quelqu'un répète son discours d'inauguration pour la neuvième fois.",
      "Les plans ont été envoyés par pigeon. On attend toujours le pigeon.",
    ],
  },
  {
    id: "rouge", name: "L'aile rouge", side: "e", seat: 3, field: "#8c1d2c", metal: "#e6d29a", glow: "#ff9a6a",
    hints: [
      "Ça sent les marrons. Un ouvrier passe la tête, voit du monde, et la retire.",
      "Un grand « ooooh ! », puis quelqu'un d'autre fait « chut ! ».",
      "Un mot est punaisé là : « Peinture fraîche. Oui, on a vérifié. Deux fois. »",
      "Une scie, une perceuse, puis des applaudissements.",
      "Quelqu'un demande, de l'autre côté du mur : « C'est toi qui as la clé ? »",
    ],
  },
];
/** At a bear's door, one hears a bear: by totem. */
const HEARD: Record<number, string[]> = {
  1: [
    "Un mot est punaisé là : « Travaux suspendus jusqu'à la fin de la sieste. »",
    "Ça sent la peinture fraîche et le miel.",
    "Un coup de marteau. Un « aïe ». Un grognement.",
    "Les ouvriers ont encore commandé trente pots de miel. Pour la colle, disent-ils.",
    "Quelqu'un ronfle là-dedans, et les murs tremblent un peu.",
  ],
  2: [
    "Ça ronronne au fond de la salle. Un chat, ou une machine ?",
    "Une patte passe derrière le drap, tâtonne un peu, puis disparaît.",
    "Un ouvrier ressort couvert de poils. Il ne veut rien dire.",
    "Un mot est punaisé là : « Ne pas déplacer les cartons, quelqu'un dort dedans. »",
    "Quelque chose vient de tomber d'une étagère. Exprès, on dirait.",
  ],
  [CAPUCHIN]: [
    "Un mot est punaisé là : « Qui a pris le pinceau ? » Dessous, une toute petite empreinte.",
    "Un ouvrier cherche son béret partout. Il y a un rire, là-haut, dans les poutres.",
    "Ça sent la peinture à l'huile. Et la banane.",
    "Une queue dépasse de derrière le chevalet, puis s'enroule, l'air de rien.",
    "Un mot est punaisé là : « Les plans ont disparu. On a retrouvé un dessin à la place. Il est mieux. »",
  ],
};
/** Of which animal; the list follows SPECIES. */
const OF = ["", "de l'Ours", "du Chat", "du Chien", "du Lapin", "du Renard", "du Panda", "du Koala", "de la Souris", "de l'Écureuil", "de la Grenouille", "du Canard", "du Pingouin", "de Sekhmet", "du Capucin"];
/** The capuchin came with his own cloths: wine and gold, wherever his door is. */
const CLOTHS: Partial<Record<number, Pick<Wing, "field" | "metal" | "glow">>> = { [CAPUCHIN]: { field: "#6a1432", metal: "#e2b04a", glow: "#ff9ac0" } };
export const clothsOf = (wing: Wing, totem: number | null) => (totem != null && CLOTHS[totem]) || { field: wing.field, metal: wing.metal, glow: wing.glow };
/** « L'aile de l'Ours », or its colour until the totem is chosen. */
export const wingName = (wing: Wing, totem: number | null): string => (wing.seat != null && totem ? `L'aile ${OF[totem] || "du " + SPECIES[totem]}` : wing.name);
/** The hint of that day (yyyy-mm-dd): never the same two days running, nor the same mood at every door. */
export function hintOf(wing: Wing, day: string, totem: number | null = null): string {
  const said = (totem != null && HEARD[totem]) || wing.hints;
  return said[(Math.floor(Date.parse(day) / 86_400_000) + WINGS.indexOf(wing)) % said.length] ?? "";
}
