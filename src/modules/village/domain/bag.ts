/** What everyone carries about the village: a word on what it is for, and where. The album of souvenirs is there too, apart. */
export interface Carried {
  k: string;
  n: string;
  text: string;
}
/** Found in the Lost Woods: only then is it in the bag. */
export const SWORD_CARRIED: Carried = { k: "epee", n: "L'épée des Bois perdus", text: "Elle revient toute seule dans ta main dès que tu entres dans les Bois. Pour un coup d'épée : le bouton, ou la barre d'espace. Garde appuyé jusqu'à ce qu'elle brille, puis relâche : elle tourne tout autour de toi !" };
export const BAG: Carried[] = [
  { k: "patins", n: "Tes patins", text: "Quand la mare est gelée, ils se chaussent au bord de la glace." },
  { k: "arrosoir", n: "Ton arrosoir", text: "Pour une plante qui pique du nez, chez toi comme chez les autres." },
  { k: "biscuits", n: "Tes biscuits", text: "Un chien passe, un biscuit, et voilà un ami." },
];
