/** What the old tree of the Lost Woods tells, near the sword (engine/oldtree.js): Toto's jokes, as they are told in every playground. */
export interface Joke {
  /** What sets it up, then, once one has waited for it, how it ends. */
  start: string;
  end: string;
}
export const JOKES: Joke[] = [
  { start: "La maîtresse : « Toto, conjugue marcher au présent. — Je marche… tu marches… — Plus vite ! »", end: "« Je cours, tu cours, il court ! »" },
  { start: "« Toto, si tu as cinquante gâteaux et que tu en manges quarante-huit, qu'est-ce que tu as ? »", end: "« Mal au ventre ! »" },
  { start: "« Toto, ta rédaction sur le chien est exactement la même que celle de ta sœur ! »", end: "« Normal, maîtresse : c'est le même chien. »" },
  { start: "« Toto, où est ton bulletin ? »", end: "« Je l'ai prêté à un copain. Il voulait faire peur à ses parents. »" },
  { start: "« Toto, cite-moi cinq animaux d'Afrique. »", end: "« Un lion et quatre girafes ! »" },
  { start: "« Maîtresse, on peut être puni pour quelque chose qu'on n'a pas fait ? — Bien sûr que non, Toto. »", end: "« Ouf ! Je n'ai pas fait mes devoirs. »" },
  { start: "« Alors Toto, tu as appris beaucoup de choses à l'école aujourd'hui ? »", end: "« Pas assez : il faut que j'y retourne demain. »" },
  { start: "« Toto, « je bâille », c'est du présent. Et au futur ? »", end: "« Je dors ! »" },
  { start: "« Toto, qu'est-ce qui vient après Mars ? » demande la maîtresse, devant la carte des planètes.", end: "« Avril ! »" },
  { start: "« Toto, encore en retard ! — C'est à cause du panneau, dans ma rue. — Quel panneau ? »", end: "« Attention école, ralentir. »" },
  { start: "« Toto, tu as copié sur ta voisine ! — Comment vous le savez ? — Elle a écrit : je ne sais pas… »", end: "« … et toi : moi non plus ! »" },
  { start: "« Toto, pourquoi as-tu mis ton nounours au congélateur ? »", end: "« Je voulais un ours polaire. »" },
  { start: "« Toto, pourquoi arroses-tu les fleurs avec un arrosoir vide ? »", end: "« Ben, elles sont en plastique ! »" },
  { start: "« Toto, il y a trois mouches sur la table. J'en écrase une. Combien en reste-t-il ? »", end: "« Une seule : la plate. Les autres se sont envolées. »" },
  { start: "« Toto, as-tu changé l'eau du poisson ? »", end: "« Non, il n'a pas fini de boire celle d'hier. »" },
  { start: "Toto téléphone à l'école : « Allô ? Toto est malade, il ne viendra pas. — Qui est à l'appareil ? »", end: "« C'est mon père ! »" },
  { start: "« Toto, pourquoi cours-tu autour de ton lit ? »", end: "« J'essaie de rattraper mon sommeil. »" },
  { start: "« Toto, « il pleuvait », c'est quel temps ? »", end: "« Un sale temps, maîtresse ! »" },
  { start: "« Toto, tu dors en classe ! — C'est votre voix, elle est trop douce. — Et les autres, alors, ils ne dorment pas ! »", end: "« C'est qu'ils ne vous écoutent pas. »" },
  { start: "« Toto, dis-moi une phrase avec le mot « chocolat ». — Mon goûter est très bon. — Et le chocolat, où est-il ? »", end: "« Dans mon ventre ! »" },
  { start: "Un jour, Toto m'a demandé si je n'en avais pas assez d'être planté là.", end: "J'ai dit : « Si. Mais j'ai mes racines ici. »" },
];
/** How long a line stays up: the time to read it out loud. */
export const readingMs = (text: string) => 1500 + text.length * 62;
