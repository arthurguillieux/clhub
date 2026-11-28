import { SPOTS_TO_SEARCH } from "./station";
import defaults from "./textes_antarctica.json";
import type { ScenarioDef } from "./types";

/**
 * Sang-froid's things in the station, read from the texts file's « station » section so the narration can
 * move them: each hiding place is matched on its gesture's words (or its rank in the room). V1.5 (28/11):
 * no cards, public roles carried by real objects (the pistol, the first-aid kit, the security room's key,
 * the chief's medal), and the group's access badge — level 0 under the reception keyboard, level 1 once
 * LYSSA is typed at the security room, level 2 not placed yet (the narrative plan will tell).
 */
const OBJETS: NonNullable<ScenarioDef["sandbox"]>["objets"] = {
  badge_0: { name: "Badge d'accès", flag: "badge0" },
  badge_2: { name: "Badge de niveau 2", flag: "badge2" },
  postit_mdp: { name: "Post-it du mot de passe" },
  pistolet: { name: "Pistolet de détresse", items: ["pistolet"] },
  trousse: { name: "Trousse de secours", items: ["trousse"] },
  cle_pc_securite: { name: "Clé du PC sécurité", items: ["cle"] },
  code_generateurs: { name: "Code des générateurs", flag: "code" },
};
export const GENERATORS_CODE = "4-7-1-9";

type StationFile = {
  cachettes?: { piece: string; geste: string; contenu: string; objet: string | null; texte: string }[];
  mots_de_passe?: { terminal: string; mot_de_passe: string; accepter_aussi?: string[]; indice?: string; aides?: string[]; textes?: string[] }[];
};

function sandboxFromTexts(): NonNullable<ScenarioDef["sandbox"]> {
  const station = (defaults as { station?: StationFile }).station;
  const norm = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
  const room = (piece: string) => (piece === "pc_securite" ? "securite" : piece);
  const cachettes: NonNullable<ScenarioDef["sandbox"]>["cachettes"] = {};
  const rank: Record<string, number> = {};
  for (const c of station?.cachettes ?? []) {
    const space = room(c.piece);
    const inRoom = SPOTS_TO_SEARCH.filter((x) => x.prop.space === space);
    const spot = inRoom.find((x) => norm(x.gesture.on) === norm(c.geste)) ?? inRoom[rank[space] ?? 0];
    rank[space] = (rank[space] ?? 0) + 1;
    if (spot) cachettes[spot.key] = { contenu: c.contenu, objet: c.objet && OBJETS[c.objet] ? c.objet : null, texte: c.texte, faille: /\(faille\)/.test(c.contenu) };
  }
  const passwords: NonNullable<ScenarioDef["sandbox"]>["passwords"] = {};
  for (const m of station?.mots_de_passe ?? []) {
    const id = m.terminal === "archives" ? "beta" : m.terminal === "pc_securite" ? "securite" : m.terminal;
    // The security room's terminal raises the group's badge to level 1 (R-30).
    passwords[id] = { word: m.mot_de_passe, also: m.accepter_aussi, gives: id === "securite" ? "badge1" : undefined, hint: m.indice, aids: m.aides, texts: m.textes };
  }
  // The archives' terminal stays behind LYSSA as in V1.4, the log 2 waiting there, until the narrative plan says where it goes (Arthur, 28/11).
  const lyssa = passwords.securite;
  if (lyssa && !passwords.beta) passwords.beta = { word: lyssa.word, also: lyssa.also, hint: lyssa.hint, aids: lyssa.aids, texts: lyssa.texts };
  return { cachettes, objets: OBJETS, passwords, codes: { generateurs: GENERATORS_CODE } };
}

/**
 * « Antarctica : Sang-froid » — the A.P.E. evening of 6 February 2027 (Lassy). A relief team arrives at a
 * polar base; they are in fact asleep in the bus, inside a simulation run by two researchers, and play
 * in loops. V1.2 (22/11/2026): nine zones and a chain of accesses, one door a day chosen by the
 * village, a chief, three families of powers, new events.
 */
export const ANTARCTICA: ScenarioDef = {
  id: "antarctica",
  title: "Antarctica : Sang-froid",
  short: "Sang-froid",
  base: { id: "antarctica", name: "Station Antarctica", welcomeSound: "son-vent" },
  subtitle: "Une base polaire, une meute, et une simulation qui fuit",
  // Normalised (trimmed, upper case) before hashing; see scenarios/index.ts.
  passwordSha256: "ca4716a4ceb41934436aff8525edc0ab8e82344228df89d543fd1ee5c4dec34b",
  header: "A.P.E. // STATION ANTARCTICA — SURVEILLANCE INTERNE v2.3",
  worldDate: "22.02.1989",
  realDate: "06.02.2027",
  temperature: -45,
  defaults: {
    loops: 2,
    contagionNights: 3,
    packMax: 4,
    circuit: [true, false, true, true],
    eventsProposed: 2,
    hallLitLoop2: false,
    gaugeSeconds: 600,
    searchesPerVisit: 1,
    voteDoorSeconds: 60,
    voteDeadSeconds: 60,
    voteChiefSeconds: 120,
    confinementSeconds: 360,
    heirImmune: true,
  },
  // V1.5: Δ waits for a chief (R-26), Β opens with the badge by day (R-29); the rest of the Bêta wing waits
  // for the narrative plan (the preparation can change every lock). The airlock has two doors and a storeroom (R-33).
  doors: [
    { id: "sas_ext", letter: "", label: "Porte extérieure", hint: "libre" },
    { id: "sas", letter: "Θ", label: "Porte intérieure", hint: "libre" },
    { id: "remise", letter: "", label: "Remise", hint: "fermée pour l'instant", locked: true },
    { id: "dortoir", letter: "Δ", label: "Dortoir", hint: "un chef d'équipe", requires: "chief" },
    { id: "beta", letter: "Β", label: "Aile Bêta et archives", hint: "badge, de jour", requires: "badge0", dayOnly: true },
    { id: "gamma", letter: "Γ", label: "Infirmerie", hint: "badge de niveau 2", requires: "badge2" },
    { id: "generateurs", letter: "Ε", label: "Générateurs", hint: "code", requires: "code" },
    { id: "securite", letter: "Ζ", label: "PC sécurité et radio", hint: "courant rétabli", requires: "power" },
    { id: "labo", letter: "Η", label: "Laboratoire", hint: "badge de niveau 2", requires: "badge2" },
    { id: "alpha", letter: "Α", label: "Aile Alpha", hint: "ne s'ouvre jamais", locked: true },
  ],
  dayActions: [
    // Provisional (D-27, D-28): the narrative plan will rewrite the doors of the day.
    { id: "accueil", label: "Fouiller le hall", sentence: "Le comptoir, l'ordinateur de l'accueil.", zone: "hall", text: "I1-06" },
    { id: "sas", label: "Fouiller le sas", sentence: "Les casiers, le coffre de survie.", zone: "sas", text: "LIEU-01" },
    { id: "archives-panic", label: "Archives : réparer la panic room", sentence: "Le boîtier électrique, au fond des archives.", zone: "beta", requires: "badge0", text: "LIEU-03" },
    { id: "archives-fouille", label: "Archives : fouiller", sentence: "Les cartons, le classeur rouge, le terminal.", zone: "beta", requires: "badge0", text: "LIEU-04" },
    { id: "infirmerie", label: "L'infirmerie", sentence: "Trois lits, l'armoire à pharmacie.", zone: "gamma", requires: "badge2", finds: ["test"], text: "LIEU-05" },
    { id: "generateurs", label: "Les générateurs", sentence: "Remettre le courant dans toute la base.", zone: "generateurs", requires: "code", gives: ["power"], text: "LIEU-06" },
    { id: "securite", label: "Le PC sécurité", sentence: "La radio, les écrans de surveillance.", zone: "securite", requires: "power", finds: ["radio"], text: "LIEU-07" },
    { id: "labo", label: "Le laboratoire", sentence: "Ce que la base cache depuis le début.", zone: "labo", requires: "badge2", text: "LIEU-08" },
  ],
  dayPlan: {
    "1-1": ["accueil", "sas"],
    "1-2": ["archives-panic", "archives-fouille"],
    "1-3": ["archives-panic", "archives-fouille"],
    "1-4": ["infirmerie"],
    "2-1": ["generateurs"],
    "2-2": ["securite"],
    "2-3": ["labo"],
  },
  terminals: [
    {
      id: "accueil",
      label: "Terminal du hall",
      hint: "accueil",
      room: "hall",
      hot: { x: 460, y: 470 },
      boot: "NORDATA  BIOS v1.04  (C) 1986\nMÉMOIRE ........ 640K OK\nDISQUE C: ...... OK\nLIAISON SATELLITE  ...... ÉCHEC\n\nC:\\> DIR \\LOGS\\EQUIPE87\n\n",
      files: [{ id: "log1", name: "LOG_871128.VID", meta: "2 381 Ko   28.11.87", kind: "video", media: "video-log1", date: "28.11.1987", time: "23:14:07", subs: [] }],
    },
    {
      id: "beta",
      label: "Terminal des archives",
      hint: "aile Bêta",
      room: "beta",
      hot: { x: 860, y: 300 },
      boot: "NORDATA  BIOS v1.04  (C) 1986\nMÉMOIRE ........ 640K OK\nCAPTEURS HALL .. 3 / 3 ACTIFS\n\nC:\\> DIR \\CAPTURE\n\n",
      files: [
        { id: "log2", name: "LOG_8801.VID", meta: "1 907 Ko   01.88", kind: "video", media: "video-log2", date: "01.1988", time: "02:51:33", subs: [] },
        {
          id: "hallmic",
          name: "HALL_MIC_01.WAV",
          meta: "00:30   CE SOIR",
          kind: "recording",
          media: "audio-hall-secours",
          date: "22.02.1989",
          time: "--:--:--",
          subs: ["[ AUDIO · MICRO HALL 01 · 30 S ]"],
          fault: "hallmic",
        },
      ],
    },
    {
      id: "securite",
      label: "Terminal du PC sécurité",
      hint: "zone Ζ",
      room: "securite",
      hot: { x: 1290, y: 500 },
      boot: "NORDATA  BIOS v1.04  (C) 1986\nRÉSEAU INTERNE .. OK\nSURVEILLANCE .... 12 / 12\n\nC:\\> DIR \\SECURITE\\LOGS\n\n",
      files: [
        { id: "log3", name: "LOG_8805.VID", meta: "3 112 Ko   05.88", kind: "video", media: "video-log3", date: "05.1988", time: "04:12:09", subs: [] },
        { id: "log4", name: "LOG_8807.VID", meta: "2 846 Ko   07.88", kind: "video", media: "video-log4", date: "07.1988", time: "01:37:52", subs: [] },
      ],
    },
    {
      id: "labo",
      label: "Terminal du laboratoire",
      hint: "zone Η",
      room: "labo",
      hot: { x: 1100, y: 730 },
      boot: "NORDATA  BIOS v1.04  (C) 1986\nPROTOCOLE ALPHA . ACCÈS NIVEAU 3\nSOUCHE LYSSA-α . DOSSIER VERROUILLÉ\n\nC:\\> DIR \\ALPHA\n\n",
      files: [
        { id: "rapport", name: "RAPPORT_ALPHA.TXT", meta: "    12 Ko   ??.??.??", kind: "text", date: "??.??.??", time: "--:--:--", subs: [] },
        { id: "sujets", name: "SUJETS.DAT", meta: "ACCÈS RESTREINT", kind: "registry", date: "06.02.2027", time: "21:00:00", subs: [], fault: "sujets" },
        { id: "noms", name: "PERSONNEL.IMG", meta: "  412 Ko   ??.??.??", kind: "image", media: "image-noms", date: "06.02.2027", time: "20:58:02", subs: [], fault: "noms" },
        { id: "midwinter", name: "MIDWINTER.VID", meta: "4 096 Ko   21.06.88", kind: "video", media: "video-midwinter", date: "21.06.1988", time: "20:41:12", subs: [], fault: "midwinter" },
      ],
    },
  ],
  // V1.5: every role is public, carried by a real object (R-19 to R-25).
  items: [
    { id: "pistolet", name: "Pistolet de détresse", family: "public", effect: "pistol" },
    { id: "cle", name: "Clé du PC sécurité", family: "public", effect: "seer" },
    // The first-aid kit holds the two syringes: one holder, each used once per part.
    { id: "vie", name: "Seringue verte", family: "public", effect: "life" },
    { id: "mort", name: "Seringue noire", family: "public", effect: "death" },
    { id: "test", name: "Test sanguin", family: "room", effect: "test" },
    { id: "radio", name: "Radio", family: "room", effect: "radio" },
  ],
  media: [
    { id: "image-accueil", label: "Image d'accueil", kind: "image", file: "accueil.jpg", required: true },
    // Neutral names: what the terminal shows (name, date) is set in the preparation.
    { id: "video-log1", label: "Log 1 (hall)", kind: "video", file: "log-1.mp4", required: true },
    { id: "video-log2", label: "Log 2 (archives)", kind: "video", file: "log-2.mp4", required: true },
    { id: "video-log3", label: "Log 3 (PC sécurité)", kind: "video", file: "log-3.mp4", required: true },
    { id: "video-log4", label: "Log 4 (PC sécurité)", kind: "video", file: "log-4.mp4", required: true },
    { id: "video-midwinter", label: "Vidéo de Midwinter (laboratoire)", kind: "video", file: "midwinter.mp4", required: true },
    { id: "image-noms", label: "Document aux noms (laboratoire)", kind: "image", file: "document-noms.jpg", required: true },
    { id: "audio-hall-secours", label: "Enregistrement de secours (si pas de micro)", kind: "audio", file: "hall-secours.mp3" },
    { id: "son-bus-moteur", label: "Moteur du bus", kind: "audio", file: "bus-moteur.mp3", category: "Bus", loop: true },
    { id: "son-bus-redemarre", label: "Le bus redémarre", kind: "audio", file: "bus-redemarre.mp3", category: "Bus" },
    { id: "son-nuit", label: "La nuit tombe", kind: "audio", file: "nuit.mp3", category: "Nuit" },
    { id: "son-loups", label: "Hurlements", kind: "audio", file: "hurlements.mp3", category: "Nuit" },
    { id: "son-grognement", label: "Grognement", kind: "audio", file: "grognement.mp3", category: "Nuit" },
    { id: "son-jour", label: "Le jour se lève", kind: "audio", file: "jour.mp3", category: "Jour" },
    { id: "son-mort", label: "Annonce des morts", kind: "audio", file: "morts.mp3", category: "Jour" },
    { id: "son-vent", label: "Vent", kind: "audio", file: "vent.mp3", category: "Ambiances", loop: true },
    { id: "son-orage", label: "Orage", kind: "audio", file: "orage.mp3", category: "Ambiances", loop: true },
    { id: "son-generateurs", label: "Générateurs", kind: "audio", file: "generateurs.mp3", category: "Ambiances", loop: true },
    { id: "son-reboot", label: "Reboot", kind: "audio", file: "reboot.mp3", category: "Scénario" },
    { id: "son-alarme", label: "Alarme", kind: "audio", file: "alarme.mp3", category: "Scénario" },
  ],
  events: [
    { id: "blizzard", name: "Blizzard", rule: "Ce soir, on vote les yeux fermés.", effect: "blizzard", text: "EVT-01" },
    { id: "delestage", name: "Délestage", rule: "Seul celui qui tient la lampe parle.", effect: "dark", text: "EVT-02" },
    { id: "carburant", name: "Réserve de carburant", rule: "La journée dure le temps de la jauge.", effect: "gauge", text: "EVT-03" },
    { id: "quarantaine", name: "Quarantaine", rule: "Deux personnes ne parlent ni ne votent aujourd'hui. Cette nuit, elles sont protégées.", effect: "quarantine", text: "EVT-04" },
    { id: "garde", name: "Tour de garde", rule: "Seules les chambres paires votent ce soir.", effect: "parity", text: "EVT-05" },
    { id: "confinement", name: "Confinement", rule: "La base est coupée en deux.", effect: "confinement", text: "EVT-06" },
  ],
  faults: [
    { id: "hallmic", title: "L'enregistrement du hall", loops: [1], kind: "terminalFile", terminal: "beta", file: "hallmic", zone: "beta", missed: "Un fichier audio de la salle, daté d'il y a quelques minutes" },
    { id: "glitch", title: "Glitch d'en-tête", loops: [1, 2], kind: "glitch", missed: "L'en-tête affiche « SIMULATION ALPHA » et la date du jour" },
    { id: "suivi", title: "L'écran de suivi qui fuit", loops: [2], kind: "tracker", zone: "securite", missed: "Un écran de suivi des sujets, avec vos prénoms" },
    { id: "sujets", title: "Les dossiers sujets", loops: [2], kind: "terminalFile", terminal: "labo", file: "sujets", zone: "labo", missed: "Un registre des sujets : vos prénoms, et vos morts des sessions précédentes" },
    { id: "noms", title: "Le document aux noms", loops: [2], kind: "terminalFile", terminal: "labo", file: "noms", zone: "labo", missed: "Un document avec les noms des deux chercheurs" },
    { id: "midwinter", title: "La vidéo de Midwinter", loops: [2], kind: "terminalFile", terminal: "labo", file: "midwinter", zone: "labo", missed: "La vidéo de Midwinter, où l'on voit les deux chercheurs" },
  ],
  sandbox: sandboxFromTexts(),
  texts: {
    welcome: "ANTARCTICA : SANG-FROID",
    reboot: "SIMULATION ALPHA — SESSION",
    goodEnd: "SIMULATION INTERROMPUE",
    badEnd: "FIN DE SESSION — DONNÉES ENREGISTRÉES",
    // Proposed to Arthur (D-21), to move into the texts file once he validates the wording.
    seer: { title: "SUJET {n} · {nom}", healthy: "SAIN", infected: "CONTAMINÉ" },
    dayOnly: "AILE BÊTA. OUVERTURE DE JOUR UNIQUEMENT. ÉCONOMIE DE CARBURANT.",
    chiefBox: { ask: "IDENTIFICATION DU CHEF D'ÉQUIPE REQUISE", confirm: "CHEF D'ÉQUIPE : {nom}. CONFIRMER ?" },
  },
};
