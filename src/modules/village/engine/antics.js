import { dance, say } from "./actors";
import { now, pick } from "./bricks";
import { playHome } from "./sound";
import { homeHere } from "./stairs";
import { world } from "./state";
import { feed } from "./tanks";

/**
 * What one does for fun with the furniture, at home as at the others'. Nobody does it by themselves (engine/life.js is for
 * that): one asks for it, by a button when near, or by touching the piece for the first of its list.
 * `n`, the button; `pose` (engine/life.js); `seat`, `v`, `at`, `turn`: where exactly (placesAt); `stay`: until one moves on.
 */
const COFFEE = { n: "Me faire un café", pose: "hands", sound: "cafe", lines: ["Un petit noir, et ça repart.", "Qui veut un café ?", "Ça sent bon !", "Sans sucre, merci."] };
const LIE = { n: "M'allonger", pose: "lie", seat: 1.08, v: 0.42, sides: true, stay: true, lines: ["Zzz…", "Cinq minutes, pas plus.", "Il est moelleux, ce lit !", "Je ne dors pas, je repose mes yeux."] };
const JUMP = { n: "Sauter sur le lit", pose: "jump", seat: 0.92, v: 0.2, sides: true, stay: true, sound: "boing", lines: ["Youhou !", "Boing !", "Encore plus haut !"] };
export const ANTICS = {
  lit: [LIE, JUMP],
  baignoire: [{ n: "Prendre un bain", pose: "bath", seat: 0.46, v: 0.04, at: [-0.12], turn: Math.PI / 2, stay: true, sound: "eau", lines: ["Elle est bonne !", "Où est le canard ?", "Plouf.", "Je ne sors plus d'ici."] }],
  douche: [{ n: "Prendre une douche", pose: "shower", seat: 0.52, v: 0.05, at: [-0.5], stay: true, sound: "eau", lines: ["🎵 La la laaa 🎵", "🎵 Sous la douuuche 🎵", "Qui a pris toute l'eau chaude ?"] }],
  wc: [{ n: "M'asseoir", pose: "sit", seat: 0.51, v: 0.04, stay: true, lines: ["Occupé !", "Il n'y a plus de papier ?", "On peut avoir la paix ?"] }],
  armoire: [{ n: "Me cacher dans l'armoire", pose: "hide", seat: 0.42, v: 0, at: [0], stay: true, lines: ["Chut, je ne suis pas là.", "Personne ne me trouvera…", "Ça sent la lavande."] }],
  frigo: [{ n: "Fouiller dans le frigo", pose: "hands", lines: ["Il reste du gâteau ?", "Je regarde, c'est tout.", "Qui a fini le fromage ?", "Miam."] }],
  fourneau: [{ n: "Goûter la sauce", pose: "hands", lines: ["Ça manque de sel.", "Un délice !", "Aïe, c'est chaud !"] }],
  piano: [{ n: "Jouer un air", pose: "hands", sound: "piano", lines: ["🎵 🎶 🎵", "Je n'ai plus joué depuis longtemps…", "Bravo moi !"] }],
  panier: [{ n: "Me rouler en boule dans le panier", pose: "curl", seat: 0.72, v: 0.12, at: [0.72], stay: true, lines: ["Ouaf.", "C'est confortable, en fait.", "Qui est un bon chien ?"] }],
  gamelle: [{ n: "Goûter les croquettes", pose: "bend", lines: ["Croquant.", "Ça manque de sauce.", "Je ne recommande pas."] }],
  miroir: [{ n: "M'admirer dans le miroir", pose: "look", lines: ["Quelle allure !", "Pas mal, hein ?", "J'ai un truc entre les dents ?"] }],
  ...Object.fromEntries(
    ["bocal", "aqua", "grandaqua"].map((k) => [k, [{ n: "Nourrir les poissons", pose: "hands", feeds: true, lines: ["À table !", "Juste une pincée.", "Doucement, il y en aura pour tout le monde."] }]]),
  ),
  chat: [{ n: "Caresser le chat", pose: "bend", lines: ["Ronron…", "Qui c'est, le plus beau ?", "Il m'a griffé !"] }],
  tv: [{ n: "Zapper", pose: "look", lines: ["Rien à la télé…", "Encore une rediffusion !", "Oh, un dindon !", "Chut, c'est la fin du film."] }],
  machine: [{ n: "Regarder tourner le linge", pose: "bend", lines: ["Ça tourne… ça tourne…", "Tiens, une chaussette toute seule.", "J'ai le tournis."] }],
  sechelinge: [{ n: "Regarder tourner le linge", pose: "bend", lines: ["Ça tourne… ça tourne…", "C'est tout chaud !"] }],
  lavevaisselle: [{ n: "Vider le lave-vaisselle", pose: "bend", lines: ["Toujours les mêmes qui s'y collent.", "Où vont les fourchettes ?", "Fini !"] }],
  horloge: [{ n: "Regarder l'heure", pose: "look", lines: () => ["Déjà " + new Date().toLocaleTimeString("fr-FR", { hour: "numeric", minute: "2-digit" }).replace(":", " h ") + " !"] }],
  berceau: [{ n: "Chanter une berceuse", pose: "bend", lines: ["🎵 Dodo, l'enfant do… 🎵", "Chuuut…"] }],
  photo: [{ n: "Prendre la pose", pose: "dance", ms: 3500, lines: ["Ouistiti !", "Mon meilleur profil."] }],
  juke: [{ n: "Danser", pose: "dance", stay: true, lines: ["🎵 🎶", "Montez le son !"] }],
  facettes: [{ n: "Danser", pose: "dance", stay: true, lines: ["Disco !", "🎵 🎶"] }],
  trone: [{ n: "M'asseoir sur le trône", pose: "sit", seat: 0.56, stay: true, lines: ["Qu'on m'apporte un café !", "À genoux. Non, je plaisante.", "Je pourrais m'y habituer."] }],
  cadeaux: [{ n: "Secouer un cadeau", pose: "bend", lines: ["Ça fait gling gling…", "C'est pour moi ?", "Oups."] }],
  cafegrains: [COFFEE],
  cafedosettes: [COFFEE],
  cafefiltre: [COFFEE],
  cafeitalienne: [COFFEE],
  percolateur: [COFFEE],
  bouilloire: [{ n: "Me faire un thé", pose: "hands", sound: "cafe", lines: ["Un nuage de lait ?", "Trois minutes, pas une de plus."] }],
  grillepain: [{ n: "Griller une tartine", pose: "hands", sound: "boing", lines: ["Clac ! C'est prêt.", "Un peu brûlée, comme j'aime.", "Beurre ou confiture ?"] }],
  microondes: [{ n: "Réchauffer un plat", pose: "hands", lines: ["Ding !", "Froid dedans, brûlant dehors."] }],
  robotpatissier: [{ n: "Lécher la cuillère", pose: "hands", lines: ["Miam, la pâte !", "Personne ne m'a vu.", "Il manque du chocolat."] }],
};
/** In a bed where someone sleeps, one only sits on the edge. */
const EDGE = [{ n: "M'asseoir au bord du lit", pose: "sit", seat: 0.52, v: 1.2, stay: true, lines: ["Chut… ça dort.", "Dors bien…"] }];

const same = (a, b) => a.k == b.k && a.x == b.x && a.y == b.y;
/** What there is to do with this piece; `slept`: the beds where someone is asleep. */
export const anticsOf = (o, slept = world.stage?.slept) => (o.k == "lit" && slept?.some((l) => same(l, o)) ? EDGE : (ANTICS[o.k] ?? []));

/** What they say of it, and what the others at home think of it. */
export function quip(q, how, o) {
  const lines = typeof how.lines == "function" ? how.lines() : how.lines;
  say(q, pick(lines), 3200);
  if (q == world.me && how.sound) playHome(how.sound);
  const soon = (who, f) => who && who != q && setTimeout(() => world.cast.includes(who) && f(who), 900);
  if (how.feeds) feed(o);
  if (o.k == "panier") soon(world.cast.find((z) => z.dog && !z.cat), (z) => say(z, "Ouaf ?!"));
  if (how.pose == "jump") soon(world.cast.find((z) => z.kid && !z.job), (z) => (say(z, "Moi aussi !"), dance(z, 6000)));
}
/** One goes on with it: a word now and then. */
export function goOn(q, j, t) {
  if (!j.how.lines) return;
  if (j.again && t < j.again) return;
  if (!j.again || j.how.stay) quip(q, j.how, j.o);
  j.again = now() + 9000 + Math.random() * 7000;
}
/** Someone else has just begun, on their own page: what they do is said by where they are and how they stand. */
export function overheard(q, { x, y, how }) {
  if (world.scene.t != "home") return;
  const near = homeHere().items
    .map((o) => ({ o, how: anticsOf(o).find((w) => w.pose == how), d: Math.hypot(o.x + 0.5 - x, o.y + 0.5 - y) }))
    .filter((c) => c.how && c.d < 3)
    .sort((a, b) => a.d - b.d)[0];
  if (near) quip(q, near.how, near.o);
}
