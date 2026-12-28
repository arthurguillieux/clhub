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
/** The next 8th of March whose two pictures wait under a veil: raised by hand once the corridor is long enough for two more. */
export const YEAR = 2027;
/** The two that wait for their day. */
export const VEILED: Picture[] = ["voile-1", "voile-2"].map((id) => ({ id, name: "À découvrir", when: `8 mars ${YEAR}`, text: "Il attend sous son voile. On le découvre tous ensemble, le matin du 8 mars." }));
/** The frame at the end of the corridor, for the women of our lives. */
export const LAST: Picture = { id: "dernier", name: "Le dernier cadre", when: "Les femmes de nos vies", text: "Il est pour les femmes de nos vies : une mère, une sœur, une amie, une prof. Chaque femme du club peut y accrocher le portrait de l'une d'elles, avec quelques mots." };
export const pictureOf = (id: string): Picture | undefined => [...PICTURES, ...VEILED, LAST].find((p) => p.id === id);
/** Along the walls: the ten, then the two of the year, once they are unveiled. */
export const hanging = (unveiled: readonly (Picture | null)[]): Picture[] => [...PICTURES, ...VEILED.map((v, i) => unveiled[i] ?? v)];

export const NAME_MAX = 60;
export const MOMENT_MAX = 40;
export const TEXT_MAX = 300;
export const FIRST_NAME_MAX = 40;
export const WORDS_MAX = 160;
/** How many moments each may suggest for one year. */
export const IDEAS_EACH = 3;
/** « 2027-03-08 »: the veils lift by themselves; until then, one may still suggest and choose. */
export const isLifted = (day: string): boolean => day >= `${YEAR}-03-08`;
/** What the club is told, by its clock: the women are asked on 20 February, whoever chooses is reminded on 1 March; two days to catch up if the server was off. */
export function dueOn(day: string, hour: number): "ask" | "choose" | null {
  if (hour < 10 || hour > 20) return null;
  const within = (from: string, to: string) => day >= `${YEAR}-${from}` && day <= `${YEAR}-${to}`;
  return within("02-20", "02-22") ? "ask" : within("03-01", "03-03") ? "choose" : null;
}
export interface Moment {
  name: string;
  when: string;
  text: string;
}
/** To choose from, beside what the women of the club suggest. */
export const SUGGESTED: Moment[] = [
  { name: "Le manifeste des 343", when: "5 avril 1971", text: "343 femmes signent dans Le Nouvel Observateur qu'elles ont avorté, alors que c'est interdit. Elles risquent la prison, et elles donnent leur nom." },
  { name: "Le procès de Bobigny", when: "1972", text: "Marie-Claire, 17 ans, est jugée pour avoir avorté après un viol. Gisèle Halimi la défend et fait de l'audience le procès de la loi. Marie-Claire est relaxée." },
  { name: "Le jour où l'Islande s'est arrêtée", when: "24 octobre 1975", text: "Environ neuf Islandaises sur dix cessent le travail et les tâches de la maison pour une journée. Le pays s'arrête, et tout le monde voit ce qu'elles y font." },
  { name: "Wangari Maathai", when: "2004", text: "Elle a fait planter des millions d'arbres au Kenya, avec les femmes des villages. Elle est la première Africaine à recevoir le prix Nobel de la paix." },
  { name: "Malala Yousafzai", when: "2014", text: "On lui a tiré dessus parce qu'elle défendait l'école pour les filles. Deux ans plus tard, à 17 ans, elle reçoit le prix Nobel de la paix." },
  { name: "Une liberté dans la Constitution", when: "4 mars 2024", text: "Réuni à Versailles, le Parlement inscrit dans la Constitution la liberté garantie de recourir à l'avortement. La France est le premier pays à l'écrire noir sur blanc." },
];
