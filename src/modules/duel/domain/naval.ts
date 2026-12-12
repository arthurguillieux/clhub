/**
 * Bataille navale : grille de 10 × 10, une flotte de cinq navires par joueur (5, 4, 3, 3, 2), les navires peuvent se
 * toucher mais pas se chevaucher. Chacun place sa flotte en secret (en même temps que l'autre), puis on tire à tour
 * de rôle, l'hôte en premier. Celui qui a coulé toute la flotte adverse gagne.
 * Les cases sont numérotées de 0 à 99, ligne par ligne.
 */
export const SIZE = 10;
export const CELLS = SIZE * SIZE;
export const FLEET = [5, 4, 3, 3, 2] as const;

export type Side = "host" | "guest";
export interface Ship {
  cells: number[];
}

export interface NavalState {
  phase: "placing" | "firing" | "over";
  fleets: { host: Ship[] | null; guest: Ship[] | null };
  /** Les cases où chaque joueur a tiré (sur la grille de l'autre), dans l'ordre. */
  shots: { host: number[]; guest: number[] };
  next: Side;
  winner: Side | null;
}

export const other = (s: Side): Side => (s === "host" ? "guest" : "host");
const rowOf = (c: number) => Math.floor(c / SIZE);
const colOf = (c: number) => c % SIZE;
const isCell = (c: unknown): c is number => typeof c === "number" && Number.isInteger(c) && c >= 0 && c < CELLS;

export const horizontal = (ship: Ship) => ship.cells.length > 1 && ship.cells[1]! - ship.cells[0]! === 1;

/** Un navire de `len` cases dont la première est `start`, horizontal ou vertical ; null s'il sort de la grille. */
export function shipAt(start: number, len: number, flat: boolean): Ship | null {
  if (!isCell(start)) return null;
  const r = rowOf(start);
  const c = colOf(start);
  if (flat ? c + len > SIZE : r + len > SIZE) return null;
  return { cells: Array.from({ length: len }, (_, i) => (flat ? start + i : start + i * SIZE)) };
}

function wellFormed(ship: unknown): ship is Ship {
  const cells = (ship as Ship | null)?.cells;
  if (!Array.isArray(cells) || cells.length < 2 || !cells.every(isCell)) return false;
  const flat = cells[1]! - cells[0]! === 1;
  const rebuilt = shipAt(cells[0]!, cells.length, flat);
  return !!rebuilt && rebuilt.cells.every((c, i) => c === cells[i]);
}

/** Une flotte est bonne si elle a les bons navires, bien droits, dans la grille, sans chevauchement. */
export function validFleet(fleet: unknown): fleet is Ship[] {
  if (!Array.isArray(fleet) || fleet.length !== FLEET.length || !fleet.every(wellFormed)) return false;
  const lens = fleet.map((s) => s.cells.length).sort((a, b) => b - a);
  if (!FLEET.every((l, i) => l === lens[i])) return false;
  const all = fleet.flatMap((s) => s.cells);
  return new Set(all).size === all.length;
}

const overlaps = (ship: Ship, others: Ship[]) => others.some((o) => o.cells.some((c) => ship.cells.includes(c)));

/** La flotte de départ proposée : cinq navires bien rangés, l'un sous l'autre. */
export function defaultFleet(): Ship[] {
  return FLEET.map((len, i) => shipAt(i * 2 * SIZE, len, true)!);
}

/** Une flotte au hasard (`rand` donne un nombre entre 0 et 1). */
export function randomFleet(rand: () => number = Math.random): Ship[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const fleet: Ship[] = [];
    let ok = true;
    for (const len of FLEET) {
      let placed: Ship | null = null;
      for (let tries = 0; tries < 80 && !placed; tries++) {
        const cand = shipAt(Math.floor(rand() * CELLS), len, rand() < 0.5);
        if (cand && !overlaps(cand, fleet)) placed = cand;
      }
      if (!placed) {
        ok = false;
        break;
      }
      fleet.push(placed);
    }
    if (ok) return fleet;
  }
  return defaultFleet(); // un « hasard » qui ne varie pas : on ne boucle pas, on range la flotte
}

/** Pose le navire `i` avec sa première case sur `cell` (ou le plus près possible si ça sortirait de la grille) ; null si ça en chevauche un autre. */
export function placeShip(fleet: Ship[], i: number, cell: number): Ship[] | null {
  const ship = fleet[i];
  if (!ship || !isCell(cell)) return null;
  const flat = horizontal(ship);
  const len = ship.cells.length;
  const r = flat ? rowOf(cell) : Math.min(rowOf(cell), SIZE - len);
  const c = flat ? Math.min(colOf(cell), SIZE - len) : colOf(cell);
  const moved = shipAt(r * SIZE + c, len, flat);
  if (!moved || overlaps(moved, fleet.filter((_, j) => j !== i))) return null;
  return fleet.map((s, j) => (j === i ? moved : s));
}

/** Fait pivoter le navire `i` autour de sa première case (en le ramenant dans la grille s'il le faut) ; null si ça ne tient pas. */
export function rotateShip(fleet: Ship[], i: number): Ship[] | null {
  const ship = fleet[i];
  if (!ship) return null;
  const flat = !horizontal(ship);
  const len = ship.cells.length;
  const r = flat ? rowOf(ship.cells[0]!) : Math.min(rowOf(ship.cells[0]!), SIZE - len);
  const c = flat ? Math.min(colOf(ship.cells[0]!), SIZE - len) : colOf(ship.cells[0]!);
  const turned = shipAt(r * SIZE + c, len, flat);
  if (!turned || overlaps(turned, fleet.filter((_, j) => j !== i))) return null;
  return fleet.map((s, j) => (j === i ? turned : s));
}

export const newNaval = (): NavalState => ({ phase: "placing", fleets: { host: null, guest: null }, shots: { host: [], guest: [] }, next: "host", winner: null });

/** Un état abîmé ou inconnu redevient une partie neuve plutôt que de casser l'écran. */
export function parseNaval(raw: unknown): NavalState {
  const s = raw as Partial<NavalState> | null;
  const f = s?.fleets;
  const okFleet = (x: unknown) => x === null || validFleet(x);
  const shotsOk = (x: unknown) => Array.isArray(x) && x.every(isCell) && new Set(x).size === x.length;
  if (
    !s ||
    (s.phase !== "placing" && s.phase !== "firing" && s.phase !== "over") ||
    !f ||
    !okFleet(f.host) ||
    !okFleet(f.guest) ||
    !shotsOk(s.shots?.host) ||
    !shotsOk(s.shots?.guest) ||
    (s.next !== "host" && s.next !== "guest")
  )
    return newNaval();
  return { phase: s.phase, fleets: { host: f.host ?? null, guest: f.guest ?? null }, shots: { host: [...s.shots!.host], guest: [...s.shots!.guest] }, next: s.next, winner: s.winner === "host" || s.winner === "guest" ? s.winner : null };
}

export const sunk = (ship: Ship, shots: number[]) => ship.cells.every((c) => shots.includes(c));

export type NavalMove = { t: "ready"; ships: Ship[] } | { t: "fire"; cell: number };

/** Celui qui peut jouer : au placement, tous ceux qui n'ont pas encore posé leur flotte ; ensuite, celui dont c'est le tour. */
export function canAct(s: NavalState, side: Side): boolean {
  if (s.phase === "placing") return s.fleets[side] === null;
  return s.phase === "firing" && s.next === side;
}

/** Un coup : « ready » (ma flotte est posée) ou « fire » (je tire sur une case). Null s'il n'est pas permis. */
export function playNaval(s: NavalState, move: unknown, side: Side): NavalState | null {
  if (!canAct(s, side) || typeof move !== "object" || move === null) return null;
  const m = move as { t?: unknown; ships?: unknown; cell?: unknown };
  if (s.phase === "placing" && m.t === "ready") {
    if (!validFleet(m.ships)) return null;
    const fleets = { ...s.fleets, [side]: m.ships.map((x) => ({ cells: [...x.cells] })) };
    const both = fleets.host !== null && fleets.guest !== null;
    return { ...s, fleets, phase: both ? "firing" : "placing", next: "host" };
  }
  if (s.phase === "firing" && m.t === "fire" && isCell(m.cell)) {
    const mine = s.shots[side];
    if (mine.includes(m.cell)) return null;
    const shots = { ...s.shots, [side]: [...mine, m.cell] };
    const foe = s.fleets[other(side)]!;
    const done = foe.every((ship) => sunk(ship, shots[side]));
    return { ...s, shots, phase: done ? "over" : "firing", winner: done ? side : null, next: done ? s.next : other(side) };
  }
  return null;
}

/** Ce que voit un joueur : sa flotte et tous les tirs, mais de la flotte adverse seulement les navires déjà coulés (tous une fois la partie finie). */
export interface NavalView {
  phase: NavalState["phase"];
  next: Side;
  myFleet: Ship[] | null;
  iAmReady: boolean;
  foeReady: boolean;
  /** Mes tirs sur l'adversaire. */
  myShots: { cell: number; hit: boolean }[];
  /** Ses tirs sur moi. */
  theirShots: { cell: number; hit: boolean }[];
  /** Les navires adverses que je vois : les coulés, ou tous à la fin. */
  foeShips: Ship[];
  foeLeft: number;
  myLeft: number;
}

export function viewNaval(s: NavalState, side: Side): NavalView {
  const foeSide = other(side);
  const mine = s.fleets[side];
  const foe = s.fleets[foeSide];
  const cellsOf = (fleet: Ship[] | null) => new Set((fleet ?? []).flatMap((x) => x.cells));
  const foeCells = cellsOf(foe);
  const myCells = cellsOf(mine);
  return {
    phase: s.phase,
    next: s.next,
    myFleet: mine,
    iAmReady: mine !== null,
    foeReady: foe !== null,
    myShots: s.shots[side].map((cell) => ({ cell, hit: foeCells.has(cell) })),
    theirShots: s.shots[foeSide].map((cell) => ({ cell, hit: myCells.has(cell) })),
    foeShips: s.phase === "over" ? (foe ?? []) : (foe ?? []).filter((x) => sunk(x, s.shots[side])),
    foeLeft: s.phase === "placing" ? FLEET.length : (foe ?? []).filter((x) => !sunk(x, s.shots[side])).length,
    myLeft: s.phase === "placing" ? FLEET.length : (mine ?? []).filter((x) => !sunk(x, s.shots[foeSide])).length,
  };
}
