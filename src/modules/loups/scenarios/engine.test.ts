import { publicRecent } from "./public";
import { describe, expect, it } from "vitest";
import { ANTARCTICA } from "./antarctica";
import { LOADING_MS, doorsOf, lockOf, windFor, protocolOf, actionAvailable, alive, contagionActive, dawnDeaths, doorProposals, missedClues, nightSteps, pack, proposals, recap, registry, replay, suggestedWinner, timeLeft, type Action, type Setup } from "./engine";
import { checkPassword } from "./index";

const NAMES = ["Ana", "Ben", "Cléo", "Dan", "Eli", "Fanny", "Gus", "Hugo", "Inès", "Jade"];
const setup = (more: Partial<Setup["params"]> = {}): Setup => ({
  players: NAMES.map((name, i) => ({ id: `p${i + 1}`, name })),
  params: { ...ANTARCTICA.defaults, ...more },
  events: ANTARCTICA.events,
  extraFaults: [],
});
const run = (actions: Action[], s = setup()) =>
  replay(
    ANTARCTICA,
    s,
    actions.map((action, i) => ({ action, at: i * 1000 })),
  );
const start: Action[] = [{ t: "start" }, { t: "arrive" }, { t: "patientZero", player: "p1" }];
const night = (infect: string | null, victim: string | null, chosen = "blizzard"): Action[] => [
  { t: "night" },
  ...(infect ? [{ t: "infect", player: infect } as Action] : []),
  { t: "victim", player: victim },
  { t: "vote", kind: "dead", options: ["blizzard", "delestage"] },
  { t: "voteResult", choice: chosen },
  { t: "dawn" },
];

describe("the sandbox (V1.4)", () => {
  const search = (key: string): Action => ({ t: "gesture", key, on: true });
  it("finds badge 0 under the reception computer's keyboard, the post-it under the mouse, the log book in the drawer", () => {
    const s = run([{ t: "light", on: true }, { t: "prop", id: "ordi" }, search("ordi.clavier")]);
    expect(s).toMatchObject({ at: "hall", prop: "ordi", inventory: ["badge_0"] });
    expect(s.flags.badge0).toBe(true);
    expect(s.opened["ordi.clavier"]).toMatchObject({ objet: "badge_0", texte: "FOU-01" });
    expect(s.log.at(-1)?.text).toBe("Fouille (FOU-01) : Le badge de niveau 0.");
    expect(run([search("ordi.souris")]).inventory).toEqual(["postit_mdp"]);
    expect(run([search("comptoir.fouiller")])).toMatchObject({ inventory: [], opened: { "comptoir.fouiller": { texte: "FOU-03", objet: null } } });
    // Opened once: putting it back and opening it again finds nothing more.
    expect(run([search("ordi.clavier"), { t: "gesture", key: "ordi.clavier", on: false }, search("ordi.clavier")]).inventory).toEqual(["badge_0"]);
  });

  it("opens one hiding place per visit in the game, swaps two in secret, and noted as décor from the BASE face", () => {
    const day1: Action[] = [...start, { t: "night" }, { t: "victim", player: null }, { t: "dawn" }, { t: "light", on: true }, { t: "dayAction", id: "accueil" }];
    const one = run([...day1, search("comptoir.fouiller"), search("ordi.clavier")]);
    expect(one.at).toBe("hall");
    expect(one.inventory).toEqual([]); // the drawer had the log book; the keyboard waits for another visit
    expect(one.log.at(-1)?.text).toContain("une seule cachette par visite");
    // The meneur swaps, before the gesture: the drawer now holds the badge.
    const swapped = run([...day1, { t: "swap", a: "comptoir.fouiller", b: "ordi.clavier" }, search("comptoir.fouiller")]);
    expect(swapped.inventory).toEqual(["badge_0"]);
    expect(swapped.log.some((l) => l.text.startsWith("(Secret) Contenus échangés"))).toBe(true);
    // From the BASE face during the game: décor, nothing found, noted as such.
    const decor = run([...day1, { ...search("ordi.clavier"), decor: true } as unknown as Action]);
    expect(decor.inventory).toEqual([]);
    expect(decor.log.at(-1)?.text).toMatch(/\(décor\)$/);
    // Before the game, the sandbox has no limit.
    expect(run([search("comptoir.fouiller"), search("ordi.clavier")]).inventory).toEqual(["badge_0"]);
  });

  it("signs a co-organizer's gestures in the journal, and keeps the room from knowing who", () => {
    const s = run([{ t: "light", on: true, by: "m-remi", who: "Rémi" } as unknown as Action]);
    expect(s.log.at(-1)?.text).toMatch(/^Rémi · /);
    const recent = publicRecent([{ seq: 1, action: { t: "light", on: true, by: "m-remi", who: "Rémi" } as unknown as Action }]);
    expect(recent[0]?.action).toEqual({ t: "light", on: true });
  });

  it("closes the terminal left open when the group changes room", () => {
    const s = run([{ t: "terminal", id: "accueil" }, { t: "go", space: "dortoir" }]);
    expect(s).toMatchObject({ at: "dortoir", terminal: null, playing: null });
    expect(run([{ t: "terminal", id: "accueil" }, { t: "go", space: "hall" }]).terminal).toBe("accueil"); // same room
  });

  it("unlocks the archives' terminal with LYSSA (or LYSSA-ALPHA), and Bêta with badge 0 only", () => {
    expect(run([{ t: "password", prop: "beta", text: "hiver" }]).pwTries).toBe(1);
    expect(run([{ t: "password", prop: "beta", text: " lyssa " }]).unlocked).toEqual(["beta"]);
    expect(run([{ t: "password", prop: "beta", text: "lyssa-alpha" }]).unlocked).toEqual(["beta"]);
    expect(run([{ t: "password", prop: "accueil", text: "lyssa" }]).unlocked).toEqual([]); // no lock there
    expect(run([{ t: "unlock", door: "beta" }]).doors.beta).toBe(false);
    expect(run([search("ordi.clavier"), { t: "unlock", door: "beta" }]).doors.beta).toBe(true);
    expect(run([{ t: "unlock", door: "alpha" }]).doors.alpha).toBe(false);
    expect(run([search("ordi.clavier"), { t: "go", space: "dortoir" }, { t: "reset" }])).toMatchObject({ at: "hall", inventory: [], gestures: [], opened: {} });
  });
});

describe("the drawn intrusion", () => {
  it("shows Marga's drawing until it's taken away, or Stop", () => {
    const drawn = run([{ t: "drawing", strokes: [[10, 10, 50, 50]] }]);
    expect(drawn.drawing?.strokes).toEqual([[10, 10, 50, 50]]);
    expect(drawn.log.at(-1)?.text).toBe("Intrusion dessinée de Marga Berlioz.");
    expect(run([{ t: "drawing", strokes: [[10, 10, 50, 50]] }, { t: "drawing", strokes: null }]).drawing).toBeNull();
    expect(run([{ t: "drawing", strokes: [[10, 10, 50, 50]] }, { t: "stop" }]).drawing).toBeNull();
  });
});

describe("the morning's dead", () => {
  it("stay secret from the room until the meneur reveals them", () => {
    const dawn = run([...start, ...night(null, "p3")]);
    expect(dawn.phase).toBe("day");
    expect(dawn.announced).toEqual(["p3"]);
    expect(dawn.revealed).toBe(false);
    const shown = run([...start, ...night(null, "p3"), { t: "reveal" }]);
    expect(shown.revealed).toBe(true);
    expect(shown.log.at(-1)?.text).toBe("Révélé à la salle : Cléo.");
  });
});

describe("the station before the game", () => {
  it("is piloted on its own, then loads the scenario, and the game starts in the base the scenario expects", () => {
    const base: Action[] = [{ t: "screen", mode: "plan" }, { t: "light", on: true }, { t: "door", door: "beta", open: true }, { t: "blizzard", on: true }, { t: "sound", slot: "son-vent" }];
    const piloted = run(base);
    expect(piloted).toMatchObject({ phase: "welcome", screen: "plan", light: true, blizzard: true, ambiances: [], wind: 1 });
    expect(piloted.doors.beta).toBe(true);
    expect(protocolOf(piloted, 0)).toBe("none");

    const loaded = replay(ANTARCTICA, setup(), [...base, { t: "load" } as Action].map((action, i) => ({ action, at: i * 1000 })));
    expect(protocolOf(loaded, 5000)).toBe("loading");
    expect(protocolOf(loaded, 5000 + LOADING_MS)).toBe("ready");
    expect(run([...base, { t: "load" }, { t: "unload" }]).loadingAt).toBeNull();

    const started = run([...base, { t: "room", player: "p1", room: 2 }, { t: "load" }, { t: "start" }]);
    expect(started).toMatchObject({ phase: "bus", light: false, blizzard: false, ambiances: [], wind: 0, at: "dehors" });
    expect(started.doors.beta).toBe(false);
    expect(started.players.find((p) => p.id === "p1")?.room).toBe(2);
    expect(started.log.at(-1)?.text).toBe("Prologue du bus.");
    expect(protocolOf(started, 0)).toBe("running");
  });

  it("restarts the station: everything as at the start, the players and the journal kept", () => {
    const s = run([{ t: "room", player: "p1", room: 3 }, { t: "light", on: true }, { t: "door", door: "beta", open: true }, { t: "sound", slot: "son-vent" }, { t: "reset" }]);
    expect(s).toMatchObject({ phase: "welcome", screen: "accueil", light: false, ambiances: [] });
    expect(s.doors.beta).toBe(false);
    expect(s.players.find((p) => p.id === "p1")?.room).toBe(3);
    expect(s.log.at(-1)?.text).toContain("Station redémarrée");
    // In the game, nothing: the loop's reboot is the scenario's.
    expect(run([...start, { t: "light", on: true }, { t: "reset" }]).light).toBe(true);
  });

  it("shows the plan to the room as soon as the base is touched, and goes back to the welcome image on demand", () => {
    expect(run([{ t: "sound", slot: "son-vent" }]).screen).toBe("accueil");
    expect(run([{ t: "door", door: "sas", open: true }]).screen).toBe("plan");
    expect(run([{ t: "light", on: true }, { t: "screen", mode: "accueil" }]).screen).toBe("accueil");
    // Loading the scenario sends nothing to the room (V1.4): the base, touched, still shows its plan.
    expect(run([{ t: "load" }]).screen).toBe("accueil");
    expect(run([{ t: "load" }, { t: "light", on: true }]).screen).toBe("plan");
    expect(run([{ t: "load" }, { t: "screen", mode: "loading" }]).screen).toBe("loading");
  });
});

describe("the evening's course", () => {
  it("goes from the welcome screen to the bus, the arrival, and the first night, where patient zero is chosen (N-02)", () => {
    const s = run([{ t: "start" }, { t: "arrive" }, { t: "night" }]);
    expect(s).toMatchObject({ phase: "night", round: 1, loop: 1 });
    expect(nightSteps(s, setup().params)[0]).toBe("pz");
    const chosen = run([{ t: "start" }, { t: "arrive" }, { t: "night" }, { t: "patientZero", player: "p2" }]);
    expect(chosen.patientZero).toBe("p2");
    expect(chosen.tonight.done).toContain("pz");
  });

  it("kills the victim at dawn, contaminates, and names the day's event", () => {
    const s = run([...start, ...night("p2", "p3")]);
    expect(s.phase).toBe("day");
    expect(s.players.find((p) => p.id === "p3")?.status).toBe("dead");
    expect(s.players.find((p) => p.id === "p2")).toMatchObject({ infected: true, infectedAt: "Boucle 1 · Nuit 1", infectedBy: "Ana" });
    expect(s.event).toBe("blizzard");
    expect(s.blizzard).toBe(true);
    expect(s.announced).toEqual(["p3"]);
    expect(s.log.at(-2)?.text).toBe("Contamination : Ben. Victime : Cléo. Les morts choisissent : Blizzard (contre Délestage).");
  });

  it("saves whoever is in the panic room, and the life syringe's patient", () => {
    const repaired: Action[] = [{ t: "switch", index: 0, up: true }, { t: "switch", index: 2, up: true }, { t: "switch", index: 3, up: true }, { t: "power" }];
    const s = run([...start, ...repaired, { t: "night" }, { t: "panic", player: "p3" }, { t: "victim", player: "p3" }]);
    expect(s.panicReady).toBe(true);
    expect(dawnDeaths(s)).toEqual([]);
    const syringe = run([...start, { t: "giveItem", item: "vie", player: "p4" }, { t: "night" }, { t: "victim", player: "p5" }, { t: "useItem", item: "vie", target: "p5" }]);
    expect(dawnDeaths(syringe)).toEqual([]);
    expect(syringe.items.vie?.used).toBe(true);
  });

  it("refuses a wrong circuit", () => {
    expect(run([...start, { t: "switch", index: 1, up: true }, { t: "power" }]).panicReady).toBe(false);
  });
});

describe("contagion", () => {
  it("lasts the first N nights, under the pack's ceiling", () => {
    const params = setup().params;
    let s = run([...start, ...night("p2", "p9"), { t: "exile", player: null }, ...night("p3", "p10")]);
    expect(pack(s).map((p) => p.name)).toEqual(["Ana", "Ben", "Cléo"]);
    expect(contagionActive({ ...s, round: 3 }, params)).toBe(true);
    expect(contagionActive({ ...s, round: 4 }, params)).toBe(false);
    s = run([...start, ...night("p2", null), ...night("p3", null), ...night("p4", null)], setup({ contagionNights: 5 }));
    expect(pack(s)).toHaveLength(4);
    expect(contagionActive({ ...s, round: 4 }, { ...params, contagionNights: 5 })).toBe(false); // the ceiling of 4
    expect(nightSteps({ ...s, round: 4 }, { ...params, contagionNights: 5 })).not.toContain("infect");
  });
});

describe("the end of a loop", () => {
  it("suggests the village once no one is contaminated, the pack once it's as many as the healthy", () => {
    expect(suggestedWinner(run([...start, ...night(null, "p3"), { t: "exile", player: "p1" }]))).toBe("village");
    const many = run([...start, ...night("p2", "p6"), { t: "exile", player: "p7" }, ...night("p3", "p8"), { t: "exile", player: "p9" }, ...night(null, "p10")]);
    expect(alive(many).length).toBe(5);
    expect(suggestedWinner(many)).toBe("meute");
  });

  it("reboots into the next loop: everyone back, rooms of the dead sealed with their names", () => {
    const s = run([...start, ...night("p2", "p3"), { t: "exile", player: "p1" }, { t: "endLoop", winner: "village" }, { t: "reboot" }]);
    expect(s).toMatchObject({ phase: "bus", loop: 2, patientZero: null, light: false });
    expect(s.sealed).toEqual({ 1: "Ana", 3: "Cléo" });
    expect(alive(s)).toHaveLength(10);
    expect(pack(s)).toHaveLength(0);
    expect(run([...start, ...night(null, "p3"), { t: "endLoop", winner: "meute" }, { t: "reboot" }], setup({ hallLitLoop2: true })).light).toBe(true);
  });

  it("ends badly after the last loop, and lists the faults the players missed", () => {
    const actions: Action[] = [...start, { t: "fault", id: "hallmic" }, ...night(null, "p3"), { t: "fault", id: "glitch" }, { t: "endLoop", winner: "meute" }, { t: "reboot" }, { t: "arrive" }, { t: "patientZero", player: "p2" }, ...night(null, "p4"), { t: "endLoop", winner: "meute" }, { t: "reboot" }];
    const s = run(actions);
    expect(s.phase).toBe("bad");
    expect(missedClues(ANTARCTICA, setup(), s)).toEqual([
      { at: "Boucle 1 · Arrivée", text: "Un fichier audio de la salle, daté d'il y a quelques minutes" },
      { at: "Boucle 1 · Jour 1", text: "L'en-tête affiche « SIMULATION ALPHA » et la date du jour" },
    ]);
  });

  it("ends well whenever the village votes against the meneur", () => {
    expect(run([...start, ...night(null, "p3"), { t: "goodEnd" }]).phase).toBe("good");
  });
});

describe("the journal", () => {
  it("is the truth: undoing is replaying one action less", () => {
    const actions: Action[] = [...start, ...night("p2", "p3")];
    expect(run(actions.slice(0, -1)).phase).toBe("night");
    expect(run(actions.slice(0, -1)).players.find((p) => p.id === "p3")?.status).toBe("alive");
  });

  it("a fault on a terminal opens it and plays its file", () => {
    expect(run([...start, { t: "fault", id: "hallmic" }])).toMatchObject({ terminal: "beta", playing: "hallmic" });
  });

  it("proposes as many events as set, and the recap says who contaminated whom", () => {
    const s = run([...start, ...night("p2", "p3")]);
    expect(proposals(s, setup())).toHaveLength(2);
    expect(recap(s).find((r) => r.name === "Ben")).toMatchObject({ infected: true, by: "Ana" });
  });
});

describe("the password", () => {
  it("opens Antarctica with APE26, whatever the case and the spaces", () => {
    expect(checkPassword(ANTARCTICA, " ape26 ")).toBe(true);
    expect(checkPassword(ANTARCTICA, "APE27")).toBe(false);
  });
});

describe("V1.5: the seer (the key of the security room)", () => {
  it("comes up every night while the key's holder lives, and shows one room's occupant healthy or contaminated", () => {
    const given: Action[] = [...start, { t: "giveItem", item: "cle", player: "p5" }];
    expect(nightSteps(run([...given, { t: "night" }]), setup().params)).toEqual(["pz", "seer", "infect", "victim"]);
    const night2: Action[] = [...given, ...night(null, "p9"), { t: "exile", player: null }, { t: "night" }];
    expect(nightSteps(run(night2), setup().params)).toEqual(["seer", "infect", "victim", "dead"]);
    // Room 1 is patient zero's (Ana): contaminated; room 2 is Ben's: healthy.
    let s = run([...night2, { t: "seerRoom", room: 1 }]);
    expect(s.seerRoom).toBe(1);
    expect(s.tonight.done).toContain("seer");
    expect(s.log.at(-1)?.text).toBe("Voyante : chambre 1 révélée à l'écran (Ana, contaminé).");
    expect(run([...night2, { t: "seerRoom", room: 2 }]).log.at(-1)?.text).toContain("(Ben, sain)");
    // Any room, a dead player's too (Arthur, 28/11: the camp of the dead is no secret any more).
    expect(run([...night2, { t: "seerRoom", room: 9 }]).seerRoom).toBe(9);
    s = run([...night2, { t: "seerRoom", room: 2 }, { t: "seerRoom", room: null }]);
    expect(s.seerRoom).toBeNull();
    expect(run([...night2, { t: "seerRoom", room: 2 }, { t: "stop" }]).seerRoom).toBeNull();
    // The holder dead: no seer; the key passed on: the seer is back.
    const dead = run([...given, ...night(null, "p5"), { t: "exile", player: null }, { t: "night" }]);
    expect(nightSteps(dead, setup().params)).not.toContain("seer");
    const passed = run([...given, ...night(null, "p5"), { t: "giveItem", item: "cle", player: "p6" }, { t: "exile", player: null }, { t: "night" }]);
    expect(nightSteps(passed, setup().params)).toContain("seer");
    expect(run([...given, ...night(null, "p3"), { t: "exile", player: "p7" }, { t: "endLoop", winner: "meute" }, { t: "reboot" }]).items.cle?.holder).toBeNull();
  });
});

describe("V1.1: the life syringe follows the witch's rule", () => {
  const given: Action[] = [...start, { t: "giveItem", item: "vie", player: "p4" }, { t: "night" }, { t: "infect", player: "p5" }, { t: "victim", player: "p5" }];
  it("saves tonight's victim only, and the contamination stays", () => {
    expect(run([...given, { t: "useItem", item: "vie", target: "p6" }]).items.vie?.used).toBe(false);
    const saved = run([...given, { t: "useItem", item: "vie", target: "p5" }, { t: "dawn" }]);
    expect(saved.players.find((p) => p.id === "p5")).toMatchObject({ status: "alive", infected: true });
  });

  it("has no victim to save when the victim sleeps in the panic room", () => {
    const repaired: Action[] = [{ t: "switch", index: 0, up: true }, { t: "switch", index: 2, up: true }, { t: "switch", index: 3, up: true }, { t: "power" }];
    const s = run([...start, ...repaired, { t: "giveItem", item: "vie", player: "p4" }, { t: "night" }, { t: "panic", player: "p5" }, { t: "victim", player: "p5" }, { t: "useItem", item: "vie", target: "p5" }]);
    expect(s.items.vie?.used).toBe(false);
  });
});

describe("V1.1: SUJETS.DAT", () => {
  it("lists every subject with this loop's status and the loops before, never a side", () => {
    const s = run([...start, ...night("p2", "p3"), { t: "exile", player: "p4" }, { t: "endLoop", winner: "meute" }, { t: "reboot" }, { t: "arrive" }, { t: "patientZero", player: "p5" }, ...night(null, "p6")]);
    const lines = registry(s);
    expect(lines[0]).toBe("PROTOCOLE ALPHA — REGISTRE DES SUJETS — SESSION 02");
    expect(lines.find((l) => l.includes("CLÉO"))).toMatch(/STATUT : ACTIF$/);
    expect(lines.join("\n")).toMatch(/SESSION 01 : DÉCÉDÉ \(SESSION 01, NUIT 1\)/);
    expect(lines.join("\n")).toMatch(/SESSION 01 : EXCLU  \(SESSION 01, JOUR 1\)/);
    expect(lines.find((l) => l.includes("FANNY"))).toMatch(/DÉCÉDÉ \(SESSION 02, NUIT 1\)/);
    expect(lines.join("\n")).not.toMatch(/CONTAMIN|SAIN/);
  });
});

describe("full control for the meneur", () => {
  it("a fault switched off never goes off, and comes back once switched on", () => {
    expect(run([...start, { t: "faultToggle", id: "glitch", on: false }, { t: "fault", id: "glitch" }]).faults).toEqual([]);
    expect(run([...start, { t: "faultToggle", id: null, on: false }, { t: "fault", id: "hallmic" }]).terminal).toBeNull();
    expect(run([...start, { t: "faultToggle", id: null, on: false }, { t: "faultToggle", id: "glitch", on: true }, { t: "fault", id: "glitch" }]).faults).toHaveLength(1);
  });

  it("Stop silences everything that plays, the base stays as it is", () => {
    const s = run([...start, { t: "light", on: true }, { t: "sound", slot: "son-vent" }, { t: "intrusion", text: "Bonsoir." }, { t: "blizzard", on: true }, { t: "gauge", seconds: 120 }, { t: "fault", id: "hallmic" }, { t: "stop" }]);
    expect(s).toMatchObject({ playing: null, terminal: null, faultsOn: [], ambiances: [], intrusion: null, blizzard: false, gauge: null, light: true });
  });

  it("a fault switches on and off like a sound: it stays on screen until taken away, and closes its terminal", () => {
    const on = run([...start, { t: "fault", id: "suivi" }, { t: "fault", id: "hallmic" }]);
    expect(on).toMatchObject({ faultsOn: ["suivi", "hallmic"], terminal: "beta", playing: "hallmic" });
    // Touched again: taken away; its terminal closes, the other fault stays.
    const off = run([...start, { t: "fault", id: "suivi" }, { t: "fault", id: "hallmic" }, { t: "fault", id: "hallmic", on: false }]);
    expect(off).toMatchObject({ faultsOn: ["suivi"], terminal: null, playing: null });
    // The bad ending still knows it went off.
    expect(off.faults.map((f) => f.id)).toEqual(["suivi", "hallmic"]);
    // Switching it on twice does nothing more; switching it off for the evening takes it off the screen.
    expect(run([...start, { t: "fault", id: "suivi" }, { t: "fault", id: "suivi" }]).faults).toHaveLength(1);
    expect(run([...start, { t: "fault", id: "suivi" }, { t: "faultToggle", id: "suivi", on: false }]).faultsOn).toEqual([]);
  });

  it("the neutral screen closes what's open; jump goes anywhere; rooms swap", () => {
    expect(run([...start, { t: "terminal", id: "accueil" }, { t: "neutral", mode: "plan" }])).toMatchObject({ neutral: "plan", terminal: null });
    expect(run([...start, { t: "jump", phase: "day" }])).toMatchObject({ phase: "day", round: 1 });
    const s = run([...start, { t: "room", player: "p1", room: 3 }]);
    expect(s.players.find((p) => p.id === "p1")?.room).toBe(3);
    expect(s.players.find((p) => p.id === "p3")?.room).toBe(1);
  });

  it("a locked door opens only when forced", () => {
    expect(run([...start, { t: "door", door: "alpha", open: true }]).doors.alpha).toBe(false);
    expect(run([...start, { t: "door", door: "alpha", open: true, force: true }]).doors.alpha).toBe(true);
  });

  it("timers pause, resume and take a minute more or less", () => {
    const at = (actions: Action[], times: number[]) =>
      replay(
        ANTARCTICA,
        setup(),
        actions.map((action, i) => ({ action, at: times[i] ?? 0 })),
      );
    const timer: Action[] = [{ t: "timer", which: "main", cmd: "start", seconds: 60, label: "Débat" }, { t: "timer", which: "main", cmd: "pause" }];
    const paused = at(timer, [0, 20_000]);
    expect(timeLeft(paused.timer!, 99_000)).toBe(40);
    const resumed = at([...timer, { t: "timer", which: "main", cmd: "resume" }, { t: "timer", which: "main", cmd: "plus" }], [0, 20_000, 50_000, 50_000]);
    expect(timeLeft(resumed.timer!, 60_000)).toBe(90);
    expect(at([...timer, { t: "timer", which: "main", cmd: "stop" }], [0, 1, 2]).timer).toBeNull();
  });
});

// ───────── V1.2 ─────────

const lit: Action[] = [{ t: "start" }, { t: "arrive" }, { t: "light", on: true }, { t: "door", door: "dortoir", open: true }, { t: "chief", player: "p10" }, { t: "patientZero", player: "p1" }];
const door = (id: string): Action[] => [{ t: "vote", kind: "door", options: [id, "fouiller"] }, { t: "voteResult", choice: id }];
const quiet = (victim: string | null = null): Action[] => [{ t: "night" }, { t: "victim", player: victim }, { t: "dawn" }];

describe("V1.2: the access chain and the two doors", () => {
  it("proposes the plan's doors once their access is found, skips what's done, and searches when only one is left", () => {
    let s = run([...lit, ...quiet()]);
    expect(doorProposals(ANTARCTICA, s)).toEqual(["accueil", "sas"]);
    expect(actionAvailable(ANTARCTICA, s, "archives-fouille")).toBe(false); // no badge 0 yet
    s = run([...lit, ...quiet(), ...door("accueil"), { t: "gesture", key: "ordi.clavier", on: true }]);
    expect(s.flags.badge0).toBe(true);
    expect(s.actionsDone).toEqual(["accueil"]);
    s = run([...lit, ...quiet(), ...door("accueil"), { t: "gesture", key: "ordi.clavier", on: true }, { t: "exile", player: null }, ...quiet()]);
    expect(doorProposals(ANTARCTICA, s)).toEqual(["archives-panic", "archives-fouille"]);
    // Only the airlock left of what's open: the other door is « Fouiller ce qu'on connaît déjà ».
    const one = run([...lit, ...quiet(), { t: "dayAction", id: "accueil" }, { t: "gesture", key: "ordi.clavier", on: true }, { t: "dayAction", id: "archives-panic" }, { t: "dayAction", id: "archives-fouille" }, { t: "dayAction", id: "infirmerie" }, { t: "flag", flag: "code", on: false }]);
    expect(doorProposals(ANTARCTICA, { ...one, round: 4 })).toEqual(["sas", "fouiller"]);
  });

  it("the first entry into the archives opens their terminal behind LYSSA; the red folder and the boxes wait for the narrative", () => {
    const s = run([...lit, ...quiet(), ...door("archives-fouille"), { t: "gesture", key: "classeur.fouiller", on: true }]);
    expect(s).toMatchObject({ terminal: "beta", playing: null, at: "archives" });
    expect(run([...lit, ...quiet(), ...door("archives-fouille"), { t: "play", file: "log2" }]).playing).toBeNull();
    expect(run([...lit, ...quiet(), ...door("archives-fouille"), { t: "password", prop: "beta", text: "LYSSA" }, { t: "play", file: "log2" }]).playing).toBe("log2");
    expect(s.doors.beta).toBe(true);
    // v0.4: « Un badge (niveau à reprendre) », « Des cassettes » — read, nothing in hand until badges 1/2 are placed.
    expect(s.opened["classeur.fouiller"]).toMatchObject({ texte: "FOU-07", objet: null });
    expect(run([...lit, ...quiet(), ...door("archives-fouille"), { t: "gesture", key: "carton.fouiller", on: true }]).opened["carton.fouiller"]).toMatchObject({ texte: "FOU-08", objet: null });
  });

  it("imposes the laboratory on loop 2 day 3, and Marga forces it without the badge", () => {
    const loop2: Action[] = [...lit, ...quiet(), { t: "endLoop", winner: "meute" }, { t: "reboot" }, { t: "arrive" }, { t: "patientZero", player: "p2" }];
    const s = run([...loop2, ...quiet(), { t: "exile", player: null }, ...quiet(), { t: "exile", player: null }, ...quiet()]);
    expect(s).toMatchObject({ loop: 2, round: 3 });
    expect(doorProposals(ANTARCTICA, s)).toEqual(["labo"]);
    expect(doorProposals(ANTARCTICA, { ...s, round: 4 })).toEqual([]);
    const forced = run([...loop2, ...quiet(), { t: "labForce" }]);
    expect(forced.doors.labo).toBe(true);
    expect(forced.log.at(-1)?.text).toBe("Marga Berlioz force la porte du laboratoire.");
  });
});

describe("V1.2: the chief", () => {
  it("resists the pack's first kill in a loop, the second one works; and can't be contaminated (R-27)", () => {
    let s = run([...lit, ...quiet("p10")]);
    expect(s.players.find((p) => p.id === "p10")?.status).toBe("alive");
    expect(s.chiefResisted).toBe(true);
    expect(s.log.at(-1)?.text).toContain("Le chef d'équipe Jade résiste à l'attaque : il perd sa résistance.");
    s = run([...lit, ...quiet("p10"), { t: "exile", player: null }, ...quiet("p10")]);
    expect(s.players.find((p) => p.id === "p10")?.status).toBe("dead");
    expect(s.chief).toBeNull(); // the title waits for a successor
    // Contamination never works on the chief, and costs nothing: the resistance stays for a kill.
    s = run([...lit, { t: "night" }, { t: "infect", player: "p10" }, { t: "victim", player: null }, { t: "dawn" }]);
    expect(s.players.find((p) => p.id === "p10")).toMatchObject({ status: "alive", infected: false });
    expect(s.chiefResisted).toBe(false);
    expect(s.log.at(-1)?.text).toContain("Jade est chef d'équipe : il ne peut pas être contaminé.");
    // Both the same night: not contaminated, and the kill is resisted.
    s = run([...lit, { t: "night" }, { t: "infect", player: "p10" }, { t: "victim", player: "p10" }, { t: "dawn" }]);
    expect(s.players.find((p) => p.id === "p10")).toMatchObject({ status: "alive", infected: false });
    expect(s.chiefResisted).toBe(true);
    // Patient zero can't be the chief either.
    expect(run([{ t: "start" }, { t: "arrive" }, { t: "chief", player: "p10" }, { t: "night" }, { t: "patientZero", player: "p10" }]).patientZero).toBeNull();
  });

  it("an heir of the medal, healthy, is immune too — unless the setting says otherwise", () => {
    const heir: Action[] = [...lit, ...quiet("p10"), { t: "exile", player: null }, ...quiet("p10"), { t: "exile", player: null }, { t: "chief", player: "p3", heir: true }, { t: "night" }, { t: "infect", player: "p3" }, { t: "victim", player: null }, { t: "dawn" }];
    expect(run(heir).players.find((p) => p.id === "p3")?.infected).toBe(false);
    expect(run(heir, setup({ heirImmune: false })).players.find((p) => p.id === "p3")?.infected).toBe(true);
  });

  it("exiled while healthy, locks every power of the village until the end of the loop; contaminated, nothing happens", () => {
    const given: Action[] = [...lit, { t: "dayAction", id: "sas" }, { t: "giveItem", item: "pistolet", player: "p3" }, { t: "giveItem", item: "seringues", player: "p4" }];
    const exiled: Action[] = [...given, ...quiet(), { t: "exile", player: "p10" }];
    expect(run(exiled).locked).toBe(true);
    expect(run([...exiled, { t: "shoot", target: "p1" }]).items.pistolet?.used).toBe(false);
    expect(nightSteps(run([...exiled, { t: "night" }]), setup().params)).not.toContain("items");
    expect(run([...exiled, { t: "endLoop", winner: "meute" }, { t: "reboot" }]).locked).toBe(false);
    expect(run([...given, { t: "setInfected", player: "p10", infected: true }, ...quiet(), { t: "exile", player: "p10" }]).locked).toBe(false);
  });

  it("is to confirm at the start of loop 2", () => {
    const s = run([...lit, ...quiet(), { t: "endLoop", winner: "meute" }, { t: "reboot" }]);
    expect(s).toMatchObject({ chief: null, chiefB1: "p10", chiefToConfirm: true });
    expect(run([...lit, ...quiet(), { t: "endLoop", winner: "meute" }, { t: "reboot" }, { t: "chiefConfirm" }]).chief).toBe("p10");
  });

  it("is elected by the vote by moving", () => {
    const s = run([{ t: "start" }, { t: "arrive" }, { t: "vote", kind: "chief", options: ["p2", "p3"] }, { t: "voteResult", choice: "p3" }]);
    expect(s).toMatchObject({ chief: "p3", chiefB1: "p3", vote: null, timer: null });
  });
});

describe("V1.2: the powers", () => {
  const armed: Action[] = [...lit, { t: "dayAction", id: "sas" }, { t: "giveItem", item: "pistolet", player: "p3" }, ...quiet()];
  it("the pistol: a contaminated target dies, the shooter is trusted and loses the gun", () => {
    const s = run([...armed, { t: "shoot", target: "p1" }]);
    expect(s.players.find((p) => p.id === "p1")?.status).toBe("dead");
    expect(s.players.find((p) => p.id === "p3")?.status).toBe("alive");
    expect(s.trusted).toEqual(["p3"]);
    expect(s.items.pistolet).toEqual({ holder: null, used: true });
  });

  it("the pistol: a healthy target dies with the shooter; by day only, one cartridge", () => {
    const s = run([...armed, { t: "shoot", target: "p5" }]);
    expect(s.players.filter((p) => p.status === "dead").map((p) => p.id)).toEqual(["p3", "p5"]);
    expect(s.lastShot).toEqual({ shooter: "p3", target: "p5", infected: false });
    expect(s.locked).toBe(false); // a shot isn't an exile
    expect(run([...armed, { t: "night" }, { t: "shoot", target: "p1" }]).items.pistolet?.used).toBe(false);
    expect(run([...armed, { t: "shoot", target: "p1" }, { t: "giveItem", item: "pistolet", player: "p4" }, { t: "shoot", target: "p5" }]).players.find((p) => p.id === "p5")?.status).toBe("alive");
  });

  it("the blood test: once a loop, and negative for whoever was contaminated last night", () => {
    const tested: Action[] = [...lit, { t: "dayAction", id: "infirmerie" }];
    expect(run([...tested, ...quiet(), { t: "bloodTest", target: "p1" }]).lastTest).toEqual({ target: "p1", positive: true });
    const fresh = run([...tested, { t: "night" }, { t: "infect", player: "p2" }, { t: "victim", player: null }, { t: "dawn" }, { t: "bloodTest", target: "p2" }]);
    expect(fresh.lastTest).toEqual({ target: "p2", positive: false });
    expect(run([...tested, ...quiet(), { t: "bloodTest", target: "p5" }, { t: "bloodTest", target: "p1" }]).lastTest?.target).toBe("p5");
    expect(run([...lit, ...quiet(), { t: "bloodTest", target: "p1" }]).lastTest).toBeNull(); // not found yet
  });

  it("the radio: the contaminated still alive, once a loop", () => {
    const s = run([...lit, { t: "dayAction", id: "securite" }, { t: "night" }, { t: "infect", player: "p2" }, { t: "victim", player: null }, { t: "dawn" }, { t: "radio" }]);
    expect(s.lastRadio).toBe(2);
    expect(s.roomUsed.radio).toBe(true);
  });

  it("the quarantine protects its two players the next night", () => {
    const s = run([...lit, ...quiet(), { t: "quarantine", players: ["p4", "p5"] }, { t: "exile", player: null }, { t: "night" }, { t: "infect", player: "p5" }, { t: "victim", player: "p4" }, { t: "dawn" }]);
    expect(s.players.find((p) => p.id === "p4")?.status).toBe("alive");
    expect(s.players.find((p) => p.id === "p5")?.infected).toBe(false);
    expect(s.quarantine).toEqual([]);
  });

  it("the syringes go together, to one holder", () => {
    const s = run([...lit, { t: "giveItem", item: "seringues", player: "p6" }]);
    expect(s.items.vie?.holder).toBe("p6");
    expect(s.items.mort?.holder).toBe("p6");
  });
});

describe("V1.2: the dead's moment and the events", () => {
  it("comes only when someone other than tonight's victim is dead, with two events not played yet", () => {
    expect(nightSteps(run([...lit, ...quiet(), { t: "exile", player: null }, { t: "night" }]), setup().params)).not.toContain("dead");
    const s = run([...lit, ...quiet("p5"), { t: "exile", player: null }, { t: "night" }]);
    expect(nightSteps(s, setup().params)).toContain("dead");
    expect(proposals(s, setup())).toHaveLength(2);
  });

  it("plays each event once in the evening", () => {
    const s = run([...lit, ...night(null, "p5", "blizzard"), { t: "exile", player: null }, { t: "night" }]);
    expect(s.eventsPlayed).toEqual(["blizzard"]);
    for (let n = 0; n < 6; n++) expect(proposals({ ...s, round: n + 2 }, setup())).not.toContain("blizzard");
    expect(run([...lit, ...night(null, "p5", "delestage")]).dark).toBe(true);
  });

  it("the confinement runs its six minutes, and the fire door opens again", () => {
    const s = run([...lit, ...quiet(), { t: "confinement", on: true }]);
    expect(s.confinement).toBe(true);
    expect(s.timer).toMatchObject({ label: "Confinement", total: 360 });
    expect(run([...lit, ...quiet(), { t: "confinement", on: true }, { t: "confinement", on: false }])).toMatchObject({ confinement: false, timer: null });
  });
});

describe("V1.2: the reboot", () => {
  it("puts the objects back in their hiding places, resets the uses, clears the holders, and asks to confirm the chief (R-40)", () => {
    const s = run([
      ...lit,
      { t: "gesture", key: "ordi.clavier", on: true },
      { t: "dayAction", id: "infirmerie" },
      { t: "gesture", key: "trousse.fouiller", on: true },
      { t: "dayAction", id: "infirmerie" },
      { t: "gesture", key: "armoire.fouiller", on: true },
      { t: "giveItem", item: "trousse", player: "p4" },
      { t: "night" },
      { t: "victim", player: "p5" },
      { t: "useItem", item: "vie", target: "p5" },
      { t: "dawn" },
      { t: "endLoop", winner: "meute" },
      { t: "reboot" },
    ]);
    expect(s).toMatchObject({ found: [], inventory: [], opened: {}, gestures: [] });
    expect(s.flags.badge0).toBe(false); // to find again under the keyboard
    expect(s.flags.code).toBe(true); // a code is remembered
    expect(s.items.vie).toEqual({ holder: null, used: false });
    expect(s.roomUsed).toEqual({ test: false, radio: false });
    expect(s.chiefToConfirm).toBe(true);
  });
});

describe("V1.3", () => {
  it("a chief in the panic room keeps the resistance: the room protected them first", () => {
    const repaired: Action[] = [{ t: "switch", index: 0, up: true }, { t: "switch", index: 2, up: true }, { t: "switch", index: 3, up: true }, { t: "power" }];
    const s = run([...lit, ...repaired, ...quiet(), { t: "panic", player: "p10" }, { t: "exile", player: null }, { t: "night" }, { t: "victim", player: "p10" }, { t: "dawn" }]);
    expect(s.players.find((p) => p.id === "p10")?.status).toBe("alive");
    expect(s.chiefResisted).toBe(false);
  });

  it("« Lever le délestage » brings the light back", () => {
    const dark = run([...lit, ...night(null, "p5", "delestage")]);
    expect(dark.dark).toBe(true);
    const lifted = run([...lit, ...night(null, "p5", "delestage"), { t: "dark", on: false }]);
    expect(lifted.dark).toBe(false);
    expect(lifted.log.at(-1)?.text).toBe("Délestage levé : l'éclairage revient.");
  });

  it("the quarantine, the blood test and the radio stay all day, through Stop and the neutral screen, until the night is over", () => {
    const day: Action[] = [...lit, { t: "dayAction", id: "infirmerie" }, { t: "dayAction", id: "securite" }, ...quiet(), { t: "quarantine", players: ["p4", "p5"] }, { t: "bloodTest", target: "p1" }, { t: "radio" }];
    const s = run([...day, { t: "stop" }, { t: "neutral", mode: "plan" }, { t: "neutral", mode: null }]);
    expect(s).toMatchObject({ quarantine: ["p4", "p5"], lastTest: { target: "p1", positive: true }, lastRadio: 1 });
    const next = run([...day, { t: "exile", player: null }, ...quiet()]);
    expect(next).toMatchObject({ quarantine: [], lastTest: null, lastRadio: null });
    expect(run([...day, { t: "exile", player: null }, { t: "night" }]).quarantine).toEqual(["p4", "p5"]); // they're protected tonight
  });
});

describe("V1.5", () => {
  const badge: Action = { t: "gesture", key: "ordi.clavier", on: true };

  it("Β opens by day only, with badge 0; the arrival counts as night until the first day", () => {
    const arrival: Action[] = [{ t: "start" }, { t: "arrive" }, badge];
    const s = run([...arrival, { t: "unlock", door: "beta" }]);
    expect(s.doors.beta).toBe(false);
    expect(s.log.at(-1)?.text).toBe("Porte Β Aile Bêta et archives : ouverture de jour uniquement.");
    expect(run([...arrival, { t: "night" }, { t: "unlock", door: "beta" }]).doors.beta).toBe(false);
    expect(run([...arrival, ...quiet(), { t: "unlock", door: "beta" }]).doors.beta).toBe(true);
    expect(run([{ t: "start" }, { t: "arrive" }, ...quiet(), { t: "unlock", door: "beta" }]).log.at(-1)?.text).toContain("il manque");
  });

  it("Δ opens with a chief only, and closes its box on the screen (I1-10)", () => {
    const arrival: Action[] = [{ t: "start" }, { t: "arrive" }, { t: "deltaBox", show: true }];
    expect(run(arrival).deltaBox).toBe(true);
    const refused = run([...arrival, { t: "unlock", door: "dortoir" }]);
    expect(refused.doors.dortoir).toBe(false);
    expect(refused.deltaBox).toBe(true);
    const elected = run([...arrival, { t: "vote", kind: "chief", options: ["p2", "p3"] }, { t: "voteResult", choice: "p3" }, { t: "unlock", door: "dortoir" }]);
    expect(elected).toMatchObject({ chief: "p3", chiefElected: "p3", deltaBox: false });
    expect(elected.doors.dortoir).toBe(true);
  });

  it("the locks can be set in the preparation, interim until the narrative places the badges", () => {
    const free = { ...setup(), locks: { beta: "free" as const, alpha: "badge2" as const } };
    const doors = doorsOf(ANTARCTICA, free);
    expect(lockOf(doors.find((d) => d.id === "beta")!)).toBe("free");
    expect(lockOf(doors.find((d) => d.id === "alpha")!)).toBe("badge2");
    expect(lockOf(doorsOf(ANTARCTICA, setup()).find((d) => d.id === "beta")!)).toBe("badge0day");
    expect(run([{ t: "start" }, { t: "arrive" }, { t: "unlock", door: "beta" }], free).doors.beta).toBe(true);
  });

  it("the security room's password raises badge 0 to level 1, at once or as soon as the badge is found", () => {
    expect(run([badge, { t: "password", prop: "securite", text: "LYSSA" }]).flags.badge1).toBe(true);
    expect(run([{ t: "password", prop: "securite", text: "lyssa alpha" }]).flags.badge1).toBe(false);
    expect(run([{ t: "password", prop: "securite", text: "lyssa alpha" }, badge]).flags.badge1).toBe(true);
  });

  it("one thing per player: the medal, the pistol, the key, the kit", () => {
    let s = run([...lit, { t: "giveItem", item: "pistolet", player: "p3" }, { t: "giveItem", item: "cle", player: "p3" }]);
    expect(s.items.pistolet?.holder).toBe("p3");
    expect(s.items.cle?.holder).toBeNull();
    expect(s.log.at(-1)?.text).toContain("un seul objet par joueur");
    s = run([...lit, { t: "giveItem", item: "trousse", player: "p10" }]); // p10 wears the medal
    expect(s.items.vie?.holder).toBeNull();
    // Badges don't count: the group's, not a player's.
    s = run([...lit, badge, { t: "giveItem", item: "cle", player: "p4" }]);
    expect(s.items.cle?.holder).toBe("p4");
  });

  it("the wind follows the airlock: outside at max, the airlock half, the hall silent", () => {
    expect(windFor({ at: "dehors", doors: {} })).toBe(1);
    expect(windFor({ at: "sas", doors: {} })).toBe(0.5);
    expect(windFor({ at: "sas", doors: { sas_ext: true } })).toBe(1);
    expect(windFor({ at: "hall", doors: {} })).toBe(0);
    expect(windFor({ at: "hall", doors: { sas: true } })).toBe(0.5);
    expect(windFor({ at: "hall", doors: { sas: true, sas_ext: true } })).toBe(1);
    expect(run([{ t: "start" }, { t: "go", space: "sas" }]).wind).toBe(0.5);
    expect(run([{ t: "start" }, { t: "go", space: "sas" }, { t: "door", door: "sas_ext", open: true }]).wind).toBe(1);
    // By hand, the meneur has the last word until the group moves.
    expect(run([{ t: "start" }, { t: "go", space: "sas" }, { t: "wind", level: 0 }]).wind).toBe(0);
  });

  it("the base's message stays on screen until taken away, or Stop", () => {
    const shown = run([{ t: "message", text: "SUJET 4. RESTEZ DANS VOTRE CHAMBRE." }]);
    expect(shown.message).toBe("SUJET 4. RESTEZ DANS VOTRE CHAMBRE.");
    expect(run([{ t: "message", text: "X" }, { t: "message", text: null }]).message).toBeNull();
    expect(run([{ t: "message", text: "X" }, { t: "deltaBox", show: true }, { t: "stop" }])).toMatchObject({ message: null, deltaBox: false });
  });
});

describe("V1.5: one gesture for the night (Arthur, 28/11)", () => {
  it("the night puts the base in the dark, the day lights it again; the load shedding keeps only the lamp", () => {
    const lit: Action[] = [{ t: "start" }, { t: "arrive" }, { t: "light", on: true }];
    expect(run([...lit, { t: "night" }]).light).toBe(false);
    expect(run([...lit, { t: "night" }, { t: "victim", player: null }, { t: "dawn" }]).light).toBe(true);
  });
});
