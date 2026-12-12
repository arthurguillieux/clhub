import { describe, expect, it } from "vitest";
import { FLEET, SIZE, canAct, defaultFleet, newNaval, parseNaval, placeShip, playNaval, randomFleet, rotateShip, shipAt, validFleet, viewNaval, type NavalState, type Ship } from "./naval";

/** Un petit générateur déterministe pour des flottes au hasard répétables. */
function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

function ready(host: Ship[], guest: Ship[]): NavalState {
  let s = newNaval();
  s = playNaval(s, { t: "ready", ships: host }, "host")!;
  return playNaval(s, { t: "ready", ships: guest }, "guest")!;
}

describe("la bataille navale", () => {
  it("la flotte de départ est valide, et le hasard donne toujours une flotte valide", () => {
    expect(validFleet(defaultFleet())).toBe(true);
    for (let i = 1; i <= 200; i++) expect(validFleet(randomFleet(seeded(i)))).toBe(true);
  });

  it("refuse une flotte fausse : mauvais navires, hors grille, chevauchement, tordue", () => {
    const f = defaultFleet();
    expect(validFleet(f.slice(1))).toBe(false);
    expect(validFleet([...f.slice(0, 4), { cells: [0, 1] }])).toBe(false); // chevauche le premier
    expect(validFleet([...f.slice(0, 4), { cells: [18, 19, 20] }])).toBe(false); // passe à la ligne
    expect(validFleet([...f.slice(0, 4), { cells: [90, 91] }])).toBe(true); // un navire de 2 ailleurs : valide
    expect(validFleet([...f.slice(0, 4), { cells: [90, 91, 92] }])).toBe(false); // 3 cases au lieu de 2
    expect(validFleet([...f.slice(0, 4), { cells: [91, 93] }])).toBe(false); // pas contigu
    expect(validFleet("flotte")).toBe(false);
    expect(shipAt(8, 3, true)).toBeNull();
    expect(shipAt(88, 3, false)).toBeNull();
  });

  it("déplace et fait pivoter un navire sans en chevaucher un autre", () => {
    const f = defaultFleet(); // navires sur les lignes 0, 2, 4, 6, 8
    const moved = placeShip(f, 0, 98)!; // le porte-avions de 5 se cale contre le bord
    expect(moved[0]!.cells).toEqual([95, 96, 97, 98, 99]);
    expect(placeShip(f, 0, 20)).toBeNull(); // sur le navire de la ligne 2
    const turned = rotateShip(f, 4)!; // le dernier, en bas : il pivote vers le haut
    expect(turned[4]!.cells).toEqual([80, 90]);
    expect(rotateShip(f, 0)).toBeNull(); // 5 cases vers le bas heurtent le suivant
    expect(validFleet(moved)).toBe(true);
  });

  it("chacun pose sa flotte, dans n'importe quel ordre, puis l'hôte tire en premier", () => {
    let s = newNaval();
    expect(canAct(s, "host") && canAct(s, "guest")).toBe(true);
    expect(playNaval(s, { t: "fire", cell: 3 }, "host")).toBeNull();
    expect(playNaval(s, { t: "ready", ships: [] }, "host")).toBeNull();
    s = playNaval(s, { t: "ready", ships: defaultFleet() }, "guest")!;
    expect(s.phase).toBe("placing");
    expect(canAct(s, "guest")).toBe(false);
    expect(playNaval(s, { t: "ready", ships: defaultFleet() }, "guest")).toBeNull();
    s = playNaval(s, { t: "ready", ships: randomFleet(seeded(7)) }, "host")!;
    expect(s.phase).toBe("firing");
    expect(canAct(s, "host")).toBe(true);
    expect(canAct(s, "guest")).toBe(false);
  });

  it("on tire à tour de rôle, une seule fois par case, et on gagne en coulant tout", () => {
    const hostFleet = defaultFleet();
    const guestFleet = defaultFleet();
    let s = ready(hostFleet, guestFleet);
    expect(playNaval(s, { t: "fire", cell: 0 }, "guest")).toBeNull(); // pas son tour
    expect(playNaval(s, { t: "fire", cell: 100 }, "host")).toBeNull();
    expect(playNaval(s, { t: "fire", cell: 1.5 }, "host")).toBeNull();
    const targets = guestFleet.flatMap((x) => x.cells);
    let guestShot = 99; // l'invité tire dans l'eau, case par case en partant du bas
    for (const [i, cell] of targets.entries()) {
      s = playNaval(s, { t: "fire", cell }, "host")!;
      if (i < targets.length - 1) {
        expect(s.phase).toBe("firing");
        expect(playNaval(s, { t: "fire", cell }, "host")).toBeNull(); // pas deux fois, ni son tour
        s = playNaval(s, { t: "fire", cell: guestShot-- }, "guest")!;
      }
    }
    expect(s).toMatchObject({ phase: "over", winner: "host" });
    expect(canAct(s, "host") || canAct(s, "guest")).toBe(false);
    expect(playNaval(s, { t: "fire", cell: 50 }, "guest")).toBeNull();
    expect(targets.length).toBe(FLEET.reduce((a, b) => a + b, 0));
  });

  it("la vue d'un joueur cache la flotte de l'autre, sauf les navires coulés, et tout à la fin", () => {
    const guestFleet = defaultFleet();
    let s = ready(randomFleet(seeded(3)), guestFleet);
    s = playNaval(s, { t: "fire", cell: 0 }, "host")!; // touche le navire de 5
    s = playNaval(s, { t: "fire", cell: 99 }, "guest")!;
    let v = viewNaval(s, "host");
    expect(v.myShots).toEqual([{ cell: 0, hit: true }]);
    expect(v.foeShips).toEqual([]); // rien n'est coulé : pas de position révélée
    expect(JSON.stringify(v)).not.toContain(JSON.stringify(guestFleet[1])); // les autres navires ne sont nulle part
    expect(v.foeLeft).toBe(5);
    for (const cell of [1, 2, 3, 4]) {
      s = playNaval(s, { t: "fire", cell }, "host")!;
      s = playNaval(s, { t: "fire", cell: 90 + (cell % 8) }, "guest") ?? s;
    }
    v = viewNaval(s, "host");
    expect(v.foeShips).toEqual([guestFleet[0]]);
    expect(v.foeLeft).toBe(4);
    expect(viewNaval(s, "guest").myFleet).toEqual(guestFleet);
    expect(viewNaval(s, "guest").theirShots.filter((x) => x.hit)).toHaveLength(5);
  });

  it("un état abîmé redevient une partie neuve", () => {
    expect(parseNaval(null)).toEqual(newNaval());
    expect(parseNaval({ phase: "firing", fleets: { host: [], guest: null }, shots: { host: [], guest: [] }, next: "host" })).toEqual(newNaval());
    const s = ready(defaultFleet(), defaultFleet());
    expect(parseNaval(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(SIZE).toBe(10);
  });
});
