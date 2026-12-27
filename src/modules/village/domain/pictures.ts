/** The corridor of the wing of Sekhmet: ten moments in the history of women, in the order of time. Two more every 8 March. */
export interface Picture {
  id: string;
  name: string;
  when: string;
  text: string;
  /** In public/village/aile; none: still under its veil. */
  src?: string;
}
export const PICTURES: Picture[] = [
  { id: "meduse", src: "/village/aile/meduse.webp", name: "Méduse", when: "Mythe grec", text: "Dans la légende, Persée lui coupe la tête et devient un héros. Ici, c'est elle qui tient la sienne. On l'avait punie pour un crime qu'elle avait subi." },
  { id: "sorcieres", src: "/village/aile/sorcieres.webp", name: "Les sorcières", when: "XVe – XVIIIe siècle", text: "En Europe, des dizaines de milliers de personnes ont été exécutées pour sorcellerie, surtout des femmes : guérisseuses, veuves, trop libres ou trop seules. Ici, aucune ne baisse les yeux." },
  { id: "versailles", src: "/village/aile/versailles.webp", name: "La marche sur Versailles", when: "5 octobre 1789", text: "Des milliers de Parisiennes marchent sous la pluie jusqu'à Versailles pour réclamer du pain. Le lendemain, le roi rentre à Paris avec elles." },
  { id: "olympe", src: "/village/aile/olympe.webp", name: "Olympe de Gouges", when: "1791", text: "« La femme naît libre et demeure égale à l'homme en droits. » Elle l'écrit en 1791. Deux ans plus tard, elle est guillotinée." },
  { id: "suffragettes", src: "/village/aile/suffragettes.webp", name: "Les suffragettes", when: "1903 – 1928", text: "Au Royaume-Uni, elles manifestent, on les arrête, elles font la grève de la faim. Une partie des femmes obtient le vote en 1918, toutes les autres en 1928." },
  { id: "curie", src: "/village/aile/curie.webp", name: "Marie Curie", when: "1911", text: "Elle reçoit son deuxième prix Nobel. Avant elle, personne n'en avait eu deux, ni homme ni femme." },
  { id: "vote", src: "/village/aile/vote.webp", name: "Le premier vote", when: "29 avril 1945", text: "Ce jour-là, les Françaises votent pour la première fois. Elles en avaient obtenu le droit un an plus tôt." },
  { id: "parks", src: "/village/aile/parks.webp", name: "Rosa Parks", when: "1er décembre 1955", text: "À Montgomery, dans un bus, on lui ordonne de laisser sa place à un passager blanc. Elle reste assise. Le boycott qui suit dure plus d'un an." },
  { id: "veil", src: "/village/aile/veil.webp", name: "Simone Veil", when: "26 novembre 1974", text: "Devant une Assemblée composée presque uniquement d'hommes, elle défend le droit à l'avortement. La loi entre en vigueur en janvier 1975." },
  { id: "liberte", src: "/village/aile/liberte.webp", name: "Femme, vie, liberté", when: "2022", text: "Après la mort de Jina Mahsa Amini, des Iraniennes retirent leur voile et le brûlent dans la rue, au péril de leur vie." },
];
const NEXT = "8 mars 2027";
/** The two that wait for their day. */
export const VEILED: Picture[] = ["voile-1", "voile-2"].map((id) => ({ id, name: "À découvrir", when: NEXT, text: "Il attend sous son voile. On le découvre tous ensemble, le matin du 8 mars." }));
/** The frame at the end of the corridor. */
export const LAST: Picture = { id: "dernier", name: "Le dernier cadre", when: "Bientôt", text: "Il est pour les femmes de nos vies : une mère, une sœur, une amie, une prof. Chaque femme du club pourra y accrocher le portrait de l'une d'elles, avec quelques mots." };
export const pictureOf = (id: string): Picture | undefined => [...PICTURES, ...VEILED, LAST].find((p) => p.id === id);
