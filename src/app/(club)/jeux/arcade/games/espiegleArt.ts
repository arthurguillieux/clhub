/**
 * The drawings of Un service à l'Espiègle, drawn like a cartoon (plain colours, a dark outline) in the restaurant's
 * own colours: deep green, cream and copper, the boy of its sign, its dishes. Nothing here changes the game: it reads
 * its state and keeps its own effects, so the rules stay in modules/arcade/domain/defense.ts. Each one who serves has
 * their own look in flight AND on the customers: jokes = « Ha ! » bubbles, then they laugh; dishes = a plate and a
 * ring as wide as it pleases, then hearts; drinks = a glass they keep for as long as they are slowed.
 */
import { CELL, COLS, GUESTS, MOODS, H, PATH_CELLS, POINTS_FOR_DRAW, TREAT_RANGE, ROWS, START_LIVES, TOWERS, W, canBuild, isRush, costOf, pointAt, rangeOf, resists, towerAt, type Mood, type Defense, type GuestKind, type Power, type Tray, type Tower, type TowerKind } from "@/modules/arcade/domain/defense";

type Ctx = CanvasRenderingContext2D;
type Cell = { c: number; r: number };
type Pts = [number, number][];

/** Real pixels per game pixel: the lines stay crisp on a phone and on a big screen. */
export const DENSITY = 2.5;
const INK = "#12231a";
const TAU = Math.PI * 2;
const END = POINTS_FOR_DRAW[POINTS_FOR_DRAW.length - 1]!;

// ---------- small brushes ----------

function finish(g: Ctx, fill: string, line: number) {
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke();
}
function blob(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string, line = 1.4) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, TAU);
  finish(g, fill, line);
}
function box(g: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, line = 1.4) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  finish(g, fill, line);
}
function shape(g: Ctx, pts: Pts, fill: string, line = 1.4) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  finish(g, fill, line);
}
function stick(g: Ctx, x1: number, y1: number, x2: number, y2: number, width: number, color: string) {
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = INK;
  g.lineWidth = width + 2.2;
  g.stroke();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
const shadow = (g: Ctx, x: number, y: number, rx: number, ry: number) => blob(g, x, y, rx, ry, "rgba(0,16,6,0.38)", 0);
function star(g: Ctx, x: number, y: number, r: number, fill: string, line = 1) {
  const pts: Pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const d = k % 2 ? r * 0.48 : r;
    pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
  }
  shape(g, pts, fill, line);
}
function label(g: Ctx, text: string, x: number, y: number, size: number, fill: string) {
  g.font = `900 ${size}px "Trebuchet MS", system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.strokeStyle = INK;
  g.lineWidth = size * 0.28;
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

const CREAM = "#fcfaf2";
const COPPER = "#c9824a";
const COPPER_LIGHT = "#f0b27c";
const NAVY = "#24344f";

function heart(g: Ctx, x: number, y: number, r: number, fill: string, line = 1) {
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.8, y - r * 0.2, x - r * 0.9, y - r * 1.4, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.8, y - r * 0.2, x, y + r);
  finish(g, fill, line);
}
function leaf(g: Ctx, x: number, y: number, r: number, turn: number, fill: string, line = 0) {
  g.beginPath();
  g.ellipse(x + Math.cos(turn) * r, y + Math.sin(turn) * r, r, r * 0.45, turn, 0, TAU);
  finish(g, fill, line);
}
function arc(g: Ctx, x: number, y: number, r: number, from: number, to: number, width: number, color = INK) {
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.stroke();
}
/** A plain line, without the outline of `stick`. */
function dash(g: Ctx, x1: number, y1: number, x2: number, y2: number, width: number, color: string) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.stroke();
}

/** The little mischief of the sign: a boy sitting on a plank, legs hanging. (0, 0) is where he sits. */
function drawBoy(g: Ctx, fill: string, swing: number, line = 1.4) {
  const paint = (extra: number, color: string) => {
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineCap = "round";
    g.lineJoin = "round";
    const limb = (pts: Pts, w: number) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.lineWidth = w + extra;
      g.stroke();
    };
    limb([[-3, -11], [-6, -5], [-5.5, 0]], 2.6);
    limb([[3.4, -11], [5.4, -5], [2, 0]], 2.6);
    limb([[-2, 0], [-3.5, 6], [-5 - swing, 13]], 3.6);
    limb([[-1, -0.5], [7.5, 0], [6.5 + swing * 1.4, 10]], 3.8);
    limb([[-0.6, -10], [0.4, -2]], 7.6);
    for (const [x, y, r] of [[-1, -17.5, 4.4], [-4, -20, 2], [-1.4, -21.6, 2.2], [1.6, -20.4, 2]] as const) {
      g.beginPath();
      g.arc(x, y, r + extra / 2, 0, TAU);
      g.fill();
    }
  };
  if (line) paint(line * 2, INK);
  paint(0, fill);
}

/** One of the house's plates: salmon gravlax, then duckling and beetroot, then pain perdu. */
function drawDish(g: Ctx, x: number, y: number, r: number, level: number) {
  g.save();
  g.translate(x, y);
  g.scale(r / 8, r / 8);
  blob(g, 0, 0, 8, 6.6, "#ffffff", 1.2);
  blob(g, 0, 0, 5.8, 4.6, "#eef0ea", 0);
  if (level <= 1) {
    for (const [dx, dy] of [[-2.6, 0.8], [0, -0.6], [2.6, 0.6]] as const) {
      blob(g, dx, dy, 2.5, 1.7, "#ff8a66", 0.5);
      dash(g, dx - 1.2, dy - 0.4, dx + 1.2, dy - 0.7, 0.5, "#ffd9c9");
    }
    leaf(g, -0.5, -2.2, 1.5, -0.6, "#4fa83d");
    leaf(g, 0.5, -2, 1.5, -2.2, "#6cc24a");
  } else if (level === 2) {
    blob(g, -1.6, 0.8, 3.6, 2.2, "#a8306e", 0);
    for (const dx of [-0.4, 1.6, 3.6]) {
      blob(g, dx, -0.6, 1.7, 2.3, "#8a4a2c", 0.5);
      blob(g, dx, -0.5, 1, 1.5, "#e58a86", 0);
    }
    leaf(g, -3.6, -0.6, 1.3, -1.2, "#6cc24a");
  } else {
    blob(g, 0, 0.6, 5, 3.4, "#e08a1e", 0);
    box(g, -3.8, -1.6, 7.6, 3.2, 1, "#f2b34a", 0.6);
    blob(g, -1.8, -2, 1.5, 1.3, "#ffffff", 0.4);
    blob(g, 1.6, -2, 1.5, 1.3, "#ffffff", 0.4);
    blob(g, 0, -1, 0.7, 0.6, "#8a4a1c", 0);
  }
  g.restore();
}
/** A stemmed glass with a leaf of mint. */
function drawGlass(g: Ctx, x: number, y: number, r: number, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(r / 6, r / 6);
  stick(g, 0, 1, 0, 6, 1, "#eafff2");
  stick(g, -2.4, 6.4, 2.4, 6.4, 0.8, "#eafff2");
  shape(g, [[-5, -6], [5, -6], [2.4, 1.6], [-2.4, 1.6]], "#eafff2", 1.2);
  shape(g, [[-4, -3.6], [4, -3.6], [2, 1], [-2, 1]], TOWERS.drink.color, 0);
  blob(g, 1.4, -1.6, 0.8, 0.8, "#fff3c4", 0);
  leaf(g, -3, -6, 2, -1, "#58c272", 0.6);
  g.restore();
}

/** A joke: a speech bubble, its tail towards whoever tells it. */
function drawBubble(g: Ctx, x: number, y: number, r: number, back: 1 | -1) {
  shape(g, [[x + back * r * 0.3, y + r * 0.4], [x + back * r * 1.5, y + r * 1.1], [x + back * r * 0.9, y]], "#ffffff", 1.2);
  blob(g, x, y, r * 1.3, r * 0.95, "#ffffff", 1.2);
  g.font = `900 ${r * 1.15}px "Trebuchet MS", system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = INK;
  g.fillText("Ha!", x, y + 0.4);
}
/** « Not this one »: the colour of the tower that leaves a customer cold, crossed out. */
function drawRefusal(g: Ctx, x: number, y: number, r: number, mood: Mood) {
  blob(g, x, y, r, r, TOWERS[MOODS[mood]].color, 1.2);
  dash(g, x - r * 0.6, y + r * 0.6, x + r * 0.6, y - r * 0.6, r * 0.42, INK);
}

// ---------- the room (drawn once) ----------

let room: HTMLCanvasElement | null = null;
function roomLayer(): HTMLCanvasElement | null {
  if (room) return room;
  const c = document.createElement("canvas");
  c.width = W * DENSITY;
  c.height = H * DENSITY;
  const g = c.getContext("2d");
  if (!g) return null;
  g.scale(DENSITY, DENSITY);

  // The house's deep green, one tile per square (it also shows where someone can stand), a sprig on each.
  for (let r = 0; r < ROWS; r++)
    for (let k = 0; k < COLS; k++) {
      const x = k * CELL;
      const y = r * CELL;
      g.fillStyle = (k + r) % 2 ? "#0c4a2a" : "#115a35";
      g.fillRect(x, y, CELL, CELL);
      g.fillStyle = "rgba(255,255,255,0.06)";
      g.fillRect(x, y, CELL, 1.2);
      g.fillRect(x, y, 1.2, CELL);
      g.fillStyle = "rgba(0,20,8,0.28)";
      g.fillRect(x, y + CELL - 1.2, CELL, 1.2);
      g.fillRect(x + CELL - 1.2, y, 1.2, CELL);
      if (PATH_CELLS.has(`${k},${r}`)) continue;
      const turn = ((k * 7 + r * 3) % 4) * (Math.PI / 2);
      for (const d of [-0.9, 0, 0.9]) leaf(g, x + 20, y + 20, 5, turn - Math.PI / 4 + d, "rgba(214,240,205,0.11)");
    }

  // The aisle: oak boards between two copper rails.
  const aisle = (width: number, color: string, dy = 0, boards: number[] = []) => {
    g.beginPath();
    POINTS_FOR_DRAW.forEach((p, i) => (i ? g.lineTo(p.x, p.y + dy) : g.moveTo(p.x, p.y + dy)));
    g.lineTo(END.x, H);
    g.lineJoin = "round";
    g.setLineDash(boards);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
    g.setLineDash([]);
  };
  aisle(38, "rgba(0,16,6,0.45)", 3);
  aisle(37, INK);
  aisle(34.5, COPPER);
  aisle(32.5, COPPER_LIGHT);
  aisle(30, "#8a6238");
  aisle(28, "#d9b27c");
  g.lineCap = "butt";
  aisle(28, "#cfa56d", 0, [13, 13]);
  aisle(28, "rgba(110,70,30,0.5)", 0, [0.9, 12.1]);

  // The door the customers come through.
  const dy = POINTS_FOR_DRAW[0]!.y;
  box(g, -8, dy - 23, 15, 46, 4, "#024520", 1.6);
  box(g, -8, dy - 17, 11, 34, 3, "#ffe9b8", 1.2);
  blob(g, 3, dy - 23, 4.5, 4.5, COPPER_LIGHT);
  blob(g, 3, dy + 23, 4.5, 4.5, COPPER_LIGHT);

  // Ivy along the top shelf, two copper lamps, and the sign.
  box(g, -4, -5, W + 8, 8, 0, "#3b2a1c", 1.3);
  for (let i = 0; i < 34; i++) {
    const x = i * 11 + (i % 3) * 2;
    if (x > 118 && x < 240) continue;
    const drop = (Math.sin(i * 1.7) * 0.5 + 0.5) * 8;
    leaf(g, x, 3, 4, 1.2 + Math.sin(i) * 0.7, i % 2 ? "#4f9a4c" : "#77bd62", 0.7);
    leaf(g, x + 3, 4 + drop, 3.2, 1.9 + Math.cos(i) * 0.6, i % 2 ? "#69b058" : "#3f8744", 0.7);
  }
  for (const x of [62, 298]) {
    stick(g, x, 0, x, 8, 1, "#2a1c12");
    blob(g, x, 17, 14, 8, "rgba(255,214,130,0.25)", 0);
    g.beginPath();
    g.arc(x, 15, 8, Math.PI, 0);
    g.closePath();
    finish(g, COPPER, 1.3);
    blob(g, x, 15.6, 3, 2.2, "#fff0b8", 0.8);
  }
  box(g, 124, -6, 112, 33, 5, "#013619", 1.8);
  g.save();
  g.translate(141, 15.5);
  g.scale(0.62, 0.62);
  drawBoy(g, CREAM, 0, 0);
  g.restore();
  dash(g, 132, 16, 229, 16, 1.6, CREAM);
  g.font = `600 15px "Century Gothic", "Trebuchet MS", system-ui, sans-serif`;
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillStyle = CREAM;
  g.fillText("L'Espiègle", 152, 11.5);

  // Warm light in the middle, darker corners.
  const light = g.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.5, 330);
  light.addColorStop(0, "rgba(255,226,170,0.16)");
  light.addColorStop(0.55, "rgba(255,220,150,0)");
  light.addColorStop(1, "rgba(0,18,8,0.42)");
  g.fillStyle = light;
  g.fillRect(0, 0, W, H);
  room = c;
  return c;
}

/** The slate by the way out, with the house's stars: one goes dark for each bad review. */
function drawReviews(g: Ctx, lives: number, shake: number, t: number) {
  g.save();
  g.translate(END.x + Math.sin(t * 70) * shake * 3, END.y);
  shadow(g, 0, 18, 20, 4);
  stick(g, -13, 8, -15, 17, 2, COPPER);
  stick(g, 13, 8, 15, 17, 2, COPPER);
  box(g, -19, -15, 38, 26, 4, COPPER, 1.6);
  box(g, -16.5, -12.5, 33, 21, 2.5, "#13251b", 1);
  for (let i = 0; i < START_LIVES; i++) star(g, -13 + (i % 5) * 6.5, i < 5 ? -7 : 2.6, 3.3, i < lives ? "#ffd34d" : "#31463a", i < lives ? 0.7 : 0);
  g.restore();
}

// ---------- those who serve ----------

/** Either cook: white jacket, navy apron; curly hair for one, tied back for the other. */
function drawCook(g: Ctx, hair: "curly" | "tied", gaze: number, busy: number) {
  box(g, -8, -5, 16, 15, 5, "#ffffff");
  dash(g, -5, -4, -4, 2, 1.8, NAVY);
  dash(g, 5, -4, 4, 2, 1.8, NAVY);
  box(g, -6, 0.5, 12, 10, 2, NAVY, 1);
  if (hair === "tied") blob(g, -gaze * 2.4, -20, 3.2, 3, "#3a271f");
  else for (const x of [-6, 6]) blob(g, x, -13, 3, 3, "#74503a", 1);
  blob(g, 0, -11.5, 6.6, 6.5, "#ffdcc2");
  if (hair === "curly") for (const [x, y, r] of [[-5.4, -15.6, 3], [5.2, -15.8, 2.9], [-2.4, -18.2, 3.3], [2.2, -18.4, 3.2], [0, -16.4, 2.6]] as const) blob(g, x, y, r, r, x === 0 ? "#85604a" : "#74503a", x === 0 ? 0 : 0.8);
  else {
    g.beginPath();
    g.arc(0, -11.5, 6.8, Math.PI * 1.03, Math.PI * 1.97);
    g.quadraticCurveTo(0, -17.4, -6.6, -12);
    finish(g, "#3a271f", 1);
  }
  for (const x of [-2.4, 2.4]) blob(g, x + gaze, -11.2, 0.95, busy > 0.3 ? 0.5 : 1.2, INK, 0);
  for (const x of [-4.4, 4.4]) blob(g, x + gaze, -8.9, 1.2, 0.8, "#ffab94", 0);
  arc(g, gaze, -9.6, 2.3, 0.25, Math.PI - 0.25, 1.1);
}

/** Whoever serves from a square, around (0, 0). `angle` is towards whom, `kick` (1 → 0) the moment just after. */
export function drawTower(g: Ctx, kind: TowerKind, level: number, angle: number, kick: number, t: number) {
  // Its colour first, the same at every level: the square it stands on, then the front of the counter (or the plank).
  const own = TOWERS[kind].color;
  const alpha = g.globalAlpha;
  g.globalAlpha = alpha * 0.5;
  box(g, -18.5, -18.5, 37, 37, 7, own, 0);
  g.globalAlpha = alpha;
  g.beginPath();
  g.roundRect(-18.5, -18.5, 37, 37, 7);
  g.strokeStyle = own;
  g.lineWidth = 1.8;
  g.stroke();
  shadow(g, 1, 13, 16, 5);
  // The level shows on the top only: wood, then copper, then gold.
  const top = level >= 3 ? ["#e0a52e", "#ffe08a"] : level === 2 ? ["#b5693a", "#f0ac78"] : ["#7d573a", "#b98a5e"];
  const gaze = Math.cos(angle) * 1.3;
  const side = gaze < 0 ? -1 : 1;
  if (kind === "joke") {
    // The boy of the sign, on his plank: he leans into the joke and kicks his legs.
    const swing = Math.sin(t * 3) * 1.2 + kick * 3;
    stick(g, -13, 2, -13, 13, 2.6, own);
    stick(g, 13, 2, 13, 13, 2.6, own);
    g.save();
    g.scale(side, 1);
    g.save();
    g.rotate(kick * 0.16);
    drawBoy(g, CREAM, swing);
    if (level >= 2) {
      // the fool's cap
      shape(g, [[-6, -19.5], [-9, -27], [-2.4, -23.6], [2.4, -29], [2.6, -20]], level >= 3 ? "#ffd34d" : "#e2574c", 1.1);
      blob(g, -9, -27, 1.6, 1.6, "#fff3c4", 0.8);
      blob(g, 2.4, -29, 1.6, 1.6, "#fff3c4", 0.8);
    }
    arc(g, 0.6, -16.8, 2.2, 0.2, 2, 1);
    g.restore();
    box(g, -16, 0, 32, 4.2, 1.8, own, 1.3);
    // his legs hang in front of the plank
    stick(g, -2, 1.4, -4 - swing, 12, 3, CREAM);
    stick(g, 6.4, 1.4, 6.4 + swing * 1.2, 10, 3, CREAM);
    g.restore();
    // always a joke on his lips, except just after he let one go
    if (kick < 0.35) drawBubble(g, side * 11.5, -12, 6.4, side > 0 ? -1 : 1);
  } else {
    const hand = { x: side * (12 + kick * 2), y: -6.6 - kick * 6 };
    g.save();
    g.translate(0, -2 - kick * 3);
    drawCook(g, kind === "dish" ? "curly" : "tied", gaze, kick);
    stick(g, side * 7, -2, hand.x, hand.y, 3, "#ffffff");
    blob(g, hand.x, hand.y, 1.9, 1.9, "#ffdcc2", 1);
    if (kind === "drink") {
      // a big glass held up: what she sends is what she holds
      if (kick < 0.35) drawGlass(g, hand.x, hand.y - 7, 7.6, side * 0.12 + Math.sin(t * 3) * 0.08);
    } else if (kick < 0.35) drawDish(g, hand.x, hand.y - 3, 8.4, level);
    g.restore();
    box(g, -15, 4, 30, 10, 2.5, own);
    box(g, -16.5, 1.6, 33, 4.4, 2, top[1]!, 1.3);
    if (kind === "dish") {
      drawDish(g, -side * 8, 1, 5.2, level);
      for (let i = 0; i < 2; i++) {
        // it smells good
        const u = (t * 0.7 + i / 2) % 1;
        g.globalAlpha *= (1 - u) * 0.8;
        arc(g, -side * 8 + (i - 0.5) * 5, -5 - u * 8, 2.2, i ? 1.5 : -1.5, i ? 4.5 : 1.5, 1.2, "#fff6e0");
        g.globalAlpha = 1;
      }
    } else {
      box(g, -side * 11 - 1.8, -7, 3.6, 9, 1.2, "#3f8f5c", 1); // a bottle
      box(g, -side * 11 - 0.9, -10, 1.8, 3.4, 0.6, "#3f8f5c", 0.9);
    }
  }
  for (let i = 0; i < level; i++) star(g, (i - (level - 1) / 2) * 8, 14, 4, "#ffd34d");
}

// ---------- the customers ----------

const SKIN = ["#ffd7b0", "#e8ac7c", "#b87648", "#7d4b2e", "#ffe3c9"];
const HAIR = ["#3b2417", "#8a4b22", "#e9b44c", "#1f1a2b", "#c4512d", "#b9b4c9"];
const SHIRT = ["#ef8354", "#4fb3bf", "#f2c94c", "#6a8df0", "#e27ba3", "#b78be0"];
const SIZE: Record<GuestKind, number> = { walker: 1, runner: 0.86, tank: 1.3, grump: 1.05 };

interface Look {
  kind: GuestKind;
  mood: Mood | null;
  id: number;
  walk: number;
  left: boolean;
  /** 0: as grumpy as they came in; 1: won over. */
  joy: number;
  /** A glass in hand, and all the time in the world. */
  sipping: boolean;
  /** Just served: a little jump. */
  hit: boolean;
  laughing: boolean;
  yum: number;
  t: number;
}

/** Brows, eyes and mouth, from the sulk to the grin. */
function drawFace(g: Ctx, o: Look, hy: number) {
  const { joy } = o;
  const glad = o.laughing || o.yum > 0 || joy > 0.66;
  if (o.mood === "blase") {
    box(g, -1.4, hy - 2.4, 5, 3.8, 1.6, "#15151f", 0.8); // sunglasses, indoors
    box(g, 4, hy - 2.4, 4, 3.8, 1.6, "#15151f", 0.8);
    dash(g, -0.2, hy - 1.4, 1, hy - 1.4, 0.7, "#8fa3c8");
  } else if (o.laughing) {
    arc(g, 1.4, hy + 0.4, 1.7, Math.PI * 1.1, Math.PI * 1.9, 1.2);
    arc(g, 5.4, hy + 0.4, 1.5, Math.PI * 1.1, Math.PI * 1.9, 1.2);
  } else {
    blob(g, 1.4, hy - 0.2, 2, 2.5, "#ffffff", 0.8);
    blob(g, 5.2, hy - 0.2, 1.7, 2.4, "#ffffff", 0.8);
    blob(g, 2.1, hy, 1, 1.3, INK, 0);
    blob(g, 5.7, hy, 1, 1.3, INK, 0);
    if (!glad) {
      const frown = 1.6 * (1 - joy);
      dash(g, -1, hy - 3.6 - frown * 0.4, 2.8, hy - 2.8 + frown * 0.6, 1.3, INK);
      dash(g, 4.2, hy - 2.8 + frown * 0.6, 7.2, hy - 3.6 - frown * 0.4, 1.3, INK);
    }
  }
  if (glad) {
    g.beginPath();
    g.arc(3.4, hy + 2.8, 2.7, 0, Math.PI);
    g.closePath();
    finish(g, "#8a2436", 0.9);
    blob(g, 3.4, hy + 4.6, 1.3, 0.8, "#ff8f96", 0);
  } else if (joy > 0.33) dash(g, 1.8, hy + 3.8, 5, hy + 3.8, 1.2, INK);
  else arc(g, 3.4, hy + 5.4, 2.2, Math.PI * 1.15, Math.PI * 1.85, 1.2);
  if (joy > 0.4) {
    g.globalAlpha = Math.min(1, joy);
    blob(g, -1.4, hy + 2.6, 1.6, 1, "#ff9c86", 0);
    g.globalAlpha = 1;
  }
}

function drawGuest(g: Ctx, o: Look) {
  const { kind, mood, id } = o;
  const skin = SKIN[id % SKIN.length]!;
  const hair = HAIR[(id * 5 + 2) % HAIR.length]!;
  const size = SIZE[kind];
  const swing = Math.sin(o.walk);
  shadow(g, 0, 0, 9 * size, 3.2 * size);
  g.save();
  g.scale(o.left ? -size : size, size);
  const legs = mood === "blase" ? "#20202c" : "#39405c";
  stick(g, -2.6, -6, -2.6 + swing * 3.4, -1, 2.8, legs);
  stick(g, 2.6, -6, 2.6 - swing * 3.4, -1, 2.8, legs);
  g.save();
  g.translate(0, -Math.abs(Math.cos(o.walk)) * 2 - (o.hit ? 1.6 : 0));
  if (kind === "runner") g.rotate(0.2); // leaning into the run

  const shirt = mood === "blase" ? "#2b2b3a" : mood === "picky" ? "#8d9b3f" : mood === "hurried" ? "#8fa5bd" : kind === "grump" ? "#7b7f8c" : kind === "tank" ? "#5b2a3c" : kind === "runner" ? "#f4b63d" : SHIRT[id % SHIRT.length]!;
  stick(g, -6, -12, -8 - swing, -7, 2.4, shirt); // back arm
  if (kind === "tank") {
    blob(g, 0, -11, 10, 8.6, shirt);
    blob(g, 2, -9.8, 6.4, 6.6, "#fff4e2", 1); // the shirt over the belly
    blob(g, 3, -8, 0.8, 0.8, INK, 0);
    blob(g, 3, -5.4, 0.8, 0.8, INK, 0);
  } else {
    box(g, -6.4, -16, 12.8, 11.6, 5, shirt);
    if (mood === "blase") box(g, -4, -17.4, 9, 3.4, 1.6, shirt, 1.1); // a polo neck
    else if (mood === "hurried") {
      shape(g, [[0, -16], [6, -16], [3.2, -11]], "#ffffff", 0.9);
      stick(g, 3, -14.6, -1.5 - Math.abs(swing) * 2, -8.6, 1.8, "#e2403e"); // the tie flies behind
    } else if (mood === "picky") shape(g, [[-1, -16], [6, -16], [3.4, -8.5]], "#ffffff", 1); // the napkin is already on
  }

  // the head
  const hy = kind === "tank" ? -24 : -22;
  blob(g, 0, hy, 7.6, 7.2, skin);
  if (kind !== "tank") {
    g.fillStyle = hair;
    g.beginPath();
    g.arc(0, hy, 7.3, Math.PI * 0.92, Math.PI * 1.9);
    g.quadraticCurveTo(0, hy - 2.5, -7, hy + 1);
    g.fill();
    if (id % 2 && kind === "walker") blob(g, -6.6, hy + 2.4, 2.6, 5, hair, 0); // longer behind
  }
  drawFace(g, o, hy);

  if (kind === "tank") {
    shape(g, [[3.6, hy + 1.4], [9, hy + 0.4], [7, hy + 3], [0, hy + 3], [-1.6, hy + 0.8]], hair, 0.9); // moustache
    if (mood !== "blase") {
      box(g, -4.4, hy - 15, 8.8, 9, 1.4, "#2a1a24", 1.1); // the critic's hat
      box(g, -4.4, hy - 9.6, 8.8, 2, 0, "#d8b04a", 0);
      box(g, -7, hy - 7.6, 14, 2.8, 1.4, "#2a1a24", 1.1);
    }
  }
  if (mood === "blase") {
    g.beginPath(); // a beret
    g.ellipse(-1, hy - 6.4, 8.4, 3.6, -0.16, 0, TAU);
    finish(g, "#15151f", 1.2);
    stick(g, -1, hy - 9.6, -0.4, hy - 11.6, 0.9, "#15151f");
  } else if (kind === "runner") {
    g.beginPath(); // a cap
    g.arc(0, hy - 1.4, 7.5, Math.PI, 0);
    g.closePath();
    finish(g, "#4fb3bf", 1.3);
    box(g, 5, hy - 3, 6.4, 2.4, 1.2, "#ef8354", 1.1);
  }

  // the front arm, and what it holds
  const ay = -17 + swing * 1.5;
  const holds = o.sipping || mood === "picky" || mood === "hurried" || kind === "tank";
  if (holds) stick(g, 6, -12, 10, ay + 3, 2.4, shirt);
  else if (mood === "blase") stick(g, 6, -12, 0, -9, 2.4, shirt); // arms crossed
  else if (o.laughing) stick(g, 6, -12, 2, -8, 2.4, shirt); // holding their sides
  else stick(g, 6, -12, 8 + swing, -7, 2.4, shirt);
  if (mood === "picky") {
    // a magnifying glass, to look for the hair in the soup
    stick(g, 10, ay + 4, 11.4, ay - 2, 1.6, "#6b3f22");
    blob(g, 12.6, ay - 7.4, 5.6, 5.6, "#d6f1f5", 1.8);
    arc(g, 12.6, ay - 7.4, 3.6, Math.PI, Math.PI * 1.45, 1.2, "#ffffff");
  } else if (mood === "hurried") {
    // an alarm clock
    blob(g, 8.6, ay - 8.6, 2, 1.7, "#e2403e", 0.9);
    blob(g, 15, ay - 8.6, 2, 1.7, "#e2403e", 0.9);
    blob(g, 11.8, ay - 4, 5.4, 5.4, "#e2403e", 1.2);
    blob(g, 11.8, ay - 4, 3.7, 3.7, "#ffffff", 0);
    dash(g, 11.8, ay - 4, 11.8, ay - 6.8, 1, INK);
    dash(g, 11.8, ay - 4, 11.8 + Math.cos(o.t * 6) * 2.4, ay - 4 + Math.sin(o.t * 6) * 2.4, 0.9, INK);
  } else if (o.sipping) drawGlass(g, 11, ay - 2.4, 4.6, 0.15);
  else if (kind === "tank") {
    box(g, 8, ay - 5, 8, 9.6, 1, "#fff8e4", 1.1); // the notebook, the pencil
    for (let i = 0; i < 3; i++) dash(g, 9.6, ay - 2.6 + i * 2.2, 14, ay - 2.6 + i * 2.2, 0.7, "#9a8f78");
    stick(g, 15, ay - 1, 18, ay - 7, 1.2, "#f2c230");
  }
  if (holds) blob(g, 10, ay + 3, 1.9, 1.9, skin, 1);
  g.restore();
  g.restore();

  // The slowed show it whatever they hold: a glass overhead for as long as it lasts.
  const above = (kind === "tank" ? -42 : -34) * size;
  if (kind === "grump") {
    // a little rain cloud of their own
    const x = Math.sin(o.t * 2) * 1.5;
    for (let i = 0; i < 3; i++) {
      const u = (o.t * 1.8 + i / 3) % 1;
      dash(g, x - 6 + i * 6, above + u * 9, x - 7 + i * 6, above + 3 + u * 9, 1.2, `rgba(150,190,235,${1 - u})`);
    }
    for (const r of [1.3, 0]) for (const [dx, dy, s] of [[-6, -3, 4.4], [0, -5.6, 5.6], [6, -3, 4.4], [0, -2, 5]] as const) blob(g, x + dx, above + dy, s + r, s * 0.85 + r, r ? INK : "#8d94a8", 0);
  } else if (o.sipping && (mood || kind === "tank")) drawGlass(g, mood ? 6 : 0, above - 6, 4.6, Math.sin(o.t * 4) * 0.2);
  if (mood) drawRefusal(g, o.sipping ? -6 : 0, above - 3, 4.4, mood);
  if (o.yum > 0) {
    g.globalAlpha = Math.min(1, o.yum * 2.5);
    heart(g, (o.left ? 9 : -9) * size, above + 4 - (1 - o.yum) * 6, 3.6, "#ff6f7d");
    g.globalAlpha = 1;
  } else if (o.laughing && kind !== "grump") for (const [dx, a] of [[-9, -2.5], [0, -1.57], [9, -0.64]] as const) dash(g, dx + Math.cos(a), above + 5 + Math.sin(a), dx + Math.cos(a) * 5, above + 5 + Math.sin(a) * 5, 1.5, "#ffe27a");
}

/** A customer standing still, for the list of who comes next. */
export const drawPortrait = (g: Ctx, kind: GuestKind, mood: Mood | null) => drawGuest(g, { kind, mood, id: 4, walk: 0.6, left: false, joy: 0, sipping: false, hit: false, laughing: false, yum: 0, t: 0 });

/** The two powers: a tray of bites, and the bell of the pass, around (0, 0). */
export function drawPower(g: Ctx, power: Power) {
  shadow(g, 0, 13, 14, 4);
  if (power === "treat") {
    drawGlass(g, -6, -7, 6.4);
    drawGlass(g, 6, -7, 6.4);
    blob(g, 0, 5, 16, 5.4, COPPER);
    blob(g, 0, 3.8, 14, 4.2, COPPER_LIGHT, 0);
    for (const [x, c] of [[-8, "#ff8a66"], [0, "#f2b34a"], [8, "#a8306e"]] as const) {
      blob(g, x, 3.4, 3.2, 2.2, "#f6e3bd", 0.9);
      blob(g, x, 2, 2.2, 1.5, c, 0.7);
    }
  } else {
    box(g, -14, 7, 28, 5, 2.5, "#7d573a");
    g.beginPath();
    g.arc(0, 6.4, 11, Math.PI, 0);
    g.closePath();
    finish(g, "#ffd34d", 1.5);
    arc(g, 0, 6.4, 7.6, Math.PI * 1.1, Math.PI * 1.4, 2, "#fff3b8");
    blob(g, 0, -5.6, 2.6, 2, COPPER_LIGHT, 1.2);
    for (const a of [-2.5, -2, -1.14, -0.64]) dash(g, Math.cos(a) * 14, 4 + Math.sin(a) * 14, Math.cos(a) * 18, 4 + Math.sin(a) * 18, 1.8, "#ff8a4a");
  }
}

/** « La tournée »: a round cloth on the floor, bites and a glass on it, as wide as it really reaches. */
function drawTray(g: Ctx, p: Tray) {
  g.globalAlpha = Math.min(1, p.ttl) * 0.9;
  blob(g, p.x, p.y + 4, TREAT_RANGE * 0.96, TREAT_RANGE * 0.7, "rgba(252,250,242,0.35)", 0);
  blob(g, p.x, p.y + 4, TREAT_RANGE * 0.8, TREAT_RANGE * 0.56, CREAM, 1.2);
  blob(g, p.x, p.y + 4, TREAT_RANGE * 0.68, TREAT_RANGE * 0.46, "#e4efe0", 0);
  for (const [x, y, c] of [[-22, 4, "#ff8a66"], [-9, -9, "#f2b34a"], [12, -8, "#a8306e"], [23, 5, "#ff8a66"], [9, 17, "#f2b34a"], [-10, 17, "#a8306e"]] as const) {
    blob(g, p.x + x, p.y + y, 4.6, 3.2, "#f6e3bd", 0.9);
    blob(g, p.x + x, p.y + y - 1.6, 3.2, 2.1, c, 0.7);
  }
  drawGlass(g, p.x - 1, p.y + 1, 5.6);
  g.globalAlpha = 1;
}

// ---------- effects ----------

interface Bit {
  kind: "crumb" | "bubble" | "heart" | "puff" | "star" | "text" | "happy" | "ring";
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  text?: string;
}
/** What spreads on the floor, under the customers. */
const ON_FLOOR = new Set<Bit["kind"]>(["ring"]);
interface Flying {
  kind: TowerKind;
  level: number;
  /** The guest it was thrown at: it follows them, so it lands on them and not behind. */
  at: number | null;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  life: number;
}
interface Seen {
  x: number;
  y: number;
  kind: GuestKind;
  mood: Mood | null;
  /** Seconds before a shrug may show again over this customer. */
  shrug: number;
  hp: number;
  left: boolean;
  hit: number;
  laugh: number;
  yum: number;
}
export interface Stage {
  t: number;
  bits: Bit[];
  flying: Flying[];
  aim: WeakMap<Tower, { angle: number; kick: number; born: number; level: number }>;
  /** The guests as last seen: one that vanishes was won over, or left grumpy. */
  seen: Map<number, Seen>;
  shots: WeakSet<object>;
  trays: WeakSet<object>;
  freeze: number;
  shake: number;
  wave: number;
  banner: number;
  lives: number;
}
export const newStage = (): Stage => ({ t: 0, bits: [], flying: [], aim: new WeakMap(), seen: new Map(), shots: new WeakSet(), trays: new WeakSet(), freeze: 0, shake: 0, wave: 0, banner: 0, lives: START_LIVES });

const MAX_BITS = 220;
const BANNER = 1.3;
const FLIGHT: Record<TowerKind, number> = { joke: 0.2, dish: 0.26, drink: 0.24 };

function add(st: Stage, b: Pick<Bit, "kind" | "x" | "y" | "life" | "size" | "color"> & Partial<Bit>) {
  if (st.bits.length < MAX_BITS) st.bits.push({ vx: 0, vy: 0, age: 0, ...b });
}
function burst(st: Stage, kind: Bit["kind"], x: number, y: number, n: number, speed: number, life: number, size: number, colors: string[]) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    const v = speed * (0.4 + Math.random() * 0.6);
    add(st, { kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.3, life: life * (0.7 + Math.random() * 0.5), size: size * (0.7 + Math.random() * 0.6), color: colors[i % colors.length]! });
  }
}
const say = (st: Stage, text: string, x: number, y: number, color: string, size: number) => add(st, { kind: "text", text, x: Math.min(W - 26, Math.max(20, x)), y: Math.max(30, y), vy: -26, life: 0.95, size, color });

const SHRUGS: Record<Mood, string> = { blase: "Mouais.", picky: "Trop salé !", hurried: "Pas le temps !" };
/** It left them cold: it shows, so the player knows to try something else. */
function shrug(st: Stage, w: Seen) {
  if (w.shrug > 0 || !w.mood) return;
  w.shrug = 1.2;
  say(st, SHRUGS[w.mood], w.x, w.y - 34, "#dfe6da", 10);
}

/** It arrives: each leaves its own mark on whoever was there. */
function land(st: Stage, f: Flying) {
  const near = [...st.seen.values()].map((w) => ({ w, d: Math.hypot(w.x - f.x2, w.y - f.y2) })).sort((a, b) => a.d - b.d);
  if (f.kind === "dish") {
    const reach = TOWERS.dish.splash ?? 0;
    add(st, { kind: "ring", x: f.x2, y: f.y2, life: 0.45, size: reach, color: TOWERS.dish.color });
    burst(st, "crumb", f.x2, f.y2 - 10, 7, 90, 0.4, 2.4, ["#ff8a66", "#6cc24a", "#f2b34a"]);
    for (const n of near) {
      if (n.d > reach) continue;
      if (resists(n.w, "dish")) shrug(st, n.w);
      else n.w.yum = 0.8;
    }
    return;
  }
  const first = near[0] && near[0].d < 24 ? near[0].w : null;
  if (f.kind === "drink") burst(st, "bubble", f.x2, f.y2 - 14, 5, 45, 0.6, 2.4, ["#eafff2", TOWERS.drink.color]);
  if (first && resists(first, f.kind)) shrug(st, first);
  else if (first && f.kind === "joke") first.laugh = 0.5;
}

/** What some of them say once won over. */
const THANKS = ["Un régal !", "Miam !", "Bravo !", "On reviendra !", "Délicieux !"];

/** Moves the effects on by `dt` (0 while paused) and starts those the game's latest changes call for. */
export function play(st: Stage, s: Defense, dt: number) {
  st.t += dt;
  st.shake = Math.max(0, st.shake - dt * 2.5);
  st.banner = Math.max(0, st.banner - dt);
  if (s.wave !== st.wave) {
    st.wave = s.wave;
    st.banner = BANNER;
  }

  for (const p of s.trays) {
    if (st.trays.has(p)) continue;
    st.trays.add(p);
    add(st, { kind: "ring", x: p.x, y: p.y, life: 0.45, size: TREAT_RANGE, color: "#ffe2b0" });
    burst(st, "heart", p.x, p.y - 8, 8, 110, 0.7, 3.4, ["#ff6f7d", "#ffb04a"]);
    say(st, "Tournée générale !", Math.min(W - 70, Math.max(70, p.x)), p.y - 26, "#ffe2b0", 14);
  }
  if (s.freeze > st.freeze) {
    for (let i = 0; i < 3; i++) add(st, { kind: "ring", x: W / 2, y: H / 2, life: 0.6 + i * 0.25, size: 290, color: "#ffd34d" });
    say(st, "Chaud devant !", W / 2, H / 2, "#ffb04a", 27);
  }
  st.freeze = s.freeze;

  for (const t of s.towers) {
    const a = st.aim.get(t);
    const x = t.c * CELL + CELL / 2;
    const y = t.r * CELL + CELL / 2;
    if (!a) {
      st.aim.set(t, { angle: t.c < COLS / 2 ? 0 : Math.PI, kick: 0, born: st.t, level: t.level });
      burst(st, "puff", x, y + 10, 7, 45, 0.45, 5, ["#ffffff", "#e8dff5"]);
      continue;
    }
    a.kick = Math.max(0, a.kick - dt * 5);
    if (a.level !== t.level) {
      a.level = t.level;
      a.born = st.t;
      burst(st, "star", x, y, 9, 85, 0.7, 5, ["#ffd34d", "#fff3b8"]);
    }
  }

  // The guests, before the shots: a landing dish looks for those standing there now.
  const here = new Set<number>();
  for (const u of s.guests) {
    here.add(u.id);
    const p = pointAt(u.dist);
    const was = st.seen.get(u.id);
    const cool = (v: number | undefined) => Math.max(0, (v ?? 0) - dt);
    if (was && u.hp > was.hp) say(st, "Pff…", p.x + 6, p.y - 30, "#b4bfd4", 10);
    st.seen.set(u.id, {
      ...p,
      kind: u.kind,
      mood: u.mood,
      shrug: cool(was?.shrug),
      hp: u.hp,
      left: was ? (Math.abs(p.x - was.x) > 0.05 ? p.x < was.x : was.left) : false,
      hit: was && u.hp < was.hp ? 0.14 : cool(was?.hit),
      laugh: cool(was?.laugh),
      yum: cool(was?.yum),
    });
  }
  const panned = s.lives < st.lives;
  st.lives = s.lives;
  for (const [id, w] of st.seen) {
    if (here.has(id)) continue;
    st.seen.delete(id);
    if (panned && Math.hypot(w.x - END.x, w.y - END.y) < 12) {
      st.shake = 1;
      const lost = GUESTS[w.kind].cost;
      say(st, `−${lost} étoile${lost > 1 ? "s" : ""}`, w.x - 14, w.y - 26, "#ff9a8a", 13);
      burst(st, "crumb", w.x, w.y - 8, 8, 80, 0.5, 2.6, ["#ffd34d", "#8d7a3a"]);
    } else {
      // Won over: a smile that rises, hearts, and the tip.
      const big = w.kind === "tank";
      add(st, { kind: "happy", x: w.x, y: w.y - 14, vy: -30, life: 0.8, size: big ? 10 : 7.4, color: SKIN[id % SKIN.length]! });
      burst(st, "heart", w.x, w.y - 12, big ? 7 : 3, 75, 0.7, 3.2, ["#ff6f7d", "#ffa08a"]);
      say(st, `+${GUESTS[w.kind].reward}`, w.x + 12, w.y - 20, "#ffd34d", big ? 15 : 12);
      if (big || id % 6 === 0) say(st, THANKS[id % THANKS.length]!, w.x, w.y - 38, "#fcfaf2", 12);
    }
  }

  for (const sh of s.shots) {
    if (st.shots.has(sh)) continue;
    st.shots.add(sh);
    const t = towerAt(s, Math.floor(sh.x1 / CELL), Math.floor(sh.y1 / CELL));
    if (!t) continue;
    const angle = Math.atan2(sh.y2 - 10 - sh.y1, sh.x2 - sh.x1);
    const a = st.aim.get(t);
    if (a) {
      a.angle = angle;
      a.kick = 1;
    }
    const out = 10;
    let at: number | null = null;
    let close = 14;
    for (const [id, w] of st.seen) {
      const d = Math.hypot(w.x - sh.x2, w.y - sh.y2);
      if (d < close) {
        close = d;
        at = id;
      }
    }
    st.flying.push({ kind: t.kind, level: t.level, at, x1: sh.x1 + Math.cos(angle) * out, y1: sh.y1 - 12 + Math.sin(angle) * out, x2: sh.x2, y2: sh.y2, age: 0, life: FLIGHT[t.kind] });
  }
  st.flying = st.flying.filter((f) => {
    f.age += dt;
    const w = f.at === null ? null : st.seen.get(f.at);
    if (w) {
      f.x2 = w.x;
      f.y2 = w.y;
    }
    if (f.age < f.life) return true;
    land(st, f);
    return false;
  });

  for (const b of st.bits) {
    b.age += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.kind === "crumb" || b.kind === "star") b.vy += 260 * dt;
    if (b.kind === "puff") {
      b.vx *= 1 - 3 * dt;
      b.vy *= 1 - 3 * dt;
    }
  }
  st.bits = st.bits.filter((b) => b.age < b.life);
}

function drawBit(g: Ctx, b: Bit) {
  const k = b.age / b.life;
  g.globalAlpha = Math.min(1, (1 - k) * 2);
  switch (b.kind) {
    case "text":
      label(g, b.text ?? "", b.x, b.y, b.size * (k < 0.15 ? 0.6 + k * 2.7 : 1), b.color);
      break;
    case "star":
      star(g, b.x, b.y, b.size, b.color, 0.9);
      break;
    case "puff":
      blob(g, b.x, b.y, b.size * (0.6 + k * 0.8), b.size * (0.6 + k * 0.8), b.color, 0);
      break;
    case "bubble":
      blob(g, b.x, b.y - k * 8, b.size, b.size, "rgba(255,255,255,0.25)", 0);
      arc(g, b.x, b.y - k * 8, b.size, 0, TAU, 1, b.color);
      break;
    case "heart":
      heart(g, b.x, b.y, b.size, b.color, 0.9);
      break;
    case "happy":
      blob(g, b.x, b.y, b.size, b.size * 0.95, b.color);
      for (const x of [-0.36, 0.36]) arc(g, b.x + b.size * x, b.y - b.size * 0.1, b.size * 0.2, Math.PI, 0, 1.3);
      g.beginPath();
      g.arc(b.x, b.y + b.size * 0.15, b.size * 0.48, 0, Math.PI);
      g.closePath();
      finish(g, "#8a2436", 0.9);
      break;
    case "ring": {
      // As wide as the dish really pleases.
      const r = b.size * (1 - (1 - k) ** 3);
      g.globalAlpha = (1 - k) * (b.size > 100 ? 0.1 : 0.4); // « Chaud devant ! » goes through the whole room: hardly a veil
      blob(g, b.x, b.y, r, r, b.color, 0);
      g.globalAlpha = 1 - k;
      g.strokeStyle = "#fff6e6";
      g.lineWidth = 4 * (1 - k) + 1;
      g.stroke();
      break;
    }
    default:
      blob(g, b.x, b.y, b.size * (1 - k * 0.4), b.size * (1 - k * 0.4), b.color, 0.5);
  }
  g.globalAlpha = 1;
}

function drawFlying(g: Ctx, f: Flying) {
  const k = f.age / f.life;
  const lift = f.kind === "dish" ? 22 : f.kind === "drink" ? 14 : 6;
  const at = (u: number) => ({ x: f.x1 + (f.x2 - f.x1) * u, y: f.y1 + (f.y2 - 14 - f.y1) * u - lift * Math.sin(Math.PI * u) });
  const p = at(k);
  if (f.kind === "joke") {
    // A speech bubble, bigger as the jokes get better.
    const r = 5.6 + f.level * 1.1;
    const back = f.x2 < f.x1 ? 1 : -1;
    drawBubble(g, p.x, p.y, r, back);
    return;
  }
  for (let i = 1; i <= 5; i++) {
    const u = k - i * 0.1;
    if (u < 0) break;
    const q = at(u);
    g.globalAlpha = 0.5 - i * 0.08;
    blob(g, q.x, q.y, 4.4 - i * 0.5, 4.4 - i * 0.5, TOWERS[f.kind].color, 0);
  }
  g.globalAlpha = 1;
  if (f.kind === "dish") {
    shadow(g, f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k + 6, 6, 2.4);
    drawDish(g, p.x, p.y, 9 * (1 + Math.sin(Math.PI * k) * 0.3), f.level); // nearer to us at the top of its flight
  } else drawGlass(g, p.x, p.y, 6.6, Math.sin(k * 9) * 0.35);
}

function ring(g: Ctx, x: number, y: number, range: number, color: string, t: number) {
  g.beginPath();
  g.arc(x, y, range, 0, TAU);
  g.globalAlpha = 0.14;
  g.fillStyle = color;
  g.fill();
  g.globalAlpha = 0.9;
  g.strokeStyle = color;
  g.lineWidth = 1.8;
  g.setLineDash([7, 5]);
  g.lineDashOffset = -t * 14;
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
}

// ---------- the whole picture ----------

export function drawScene(g: Ctx, s: Defense, st: Stage, sel: Cell | null, pick: TowerKind, hover: Cell | null, pour: { x: number; y: number } | null) {
  g.setTransform(DENSITY, 0, 0, DENSITY, 0, 0);
  g.lineJoin = "round";
  const bg = roomLayer();
  if (bg) g.drawImage(bg, 0, 0, W, H);
  for (const p of s.trays) drawTray(g, p);
  for (const b of st.bits) if (ON_FLOOR.has(b.kind)) drawBit(g, b);

  const chosen = sel ? towerAt(s, sel.c, sel.r) : null;
  if (chosen) {
    const x = chosen.c * CELL;
    const y = chosen.r * CELL;
    ring(g, x + CELL / 2, y + CELL / 2, rangeOf(chosen), TOWERS[chosen.kind].color, st.t);
    g.beginPath();
    g.roundRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 7);
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 2;
    g.stroke();
  }
  // Under the mouse: the tower as it would stand there, its range in red when there isn't enough money.
  if (pour) ring(g, pour.x, pour.y, TREAT_RANGE, "#ffb45c", st.t);
  else if (hover && s.status === "playing" && canBuild(s, hover.c, hover.r)) {
    const rich = s.money >= costOf(s, pick);
    const x = hover.c * CELL + CELL / 2;
    const y = hover.r * CELL + CELL / 2;
    if (!chosen) ring(g, x, y, TOWERS[pick].range, rich ? TOWERS[pick].color : "#ff5a6e", st.t);
    g.save();
    g.globalAlpha = rich ? 0.6 : 0.3;
    g.translate(x, y);
    drawTower(g, pick, 1, x < W / 2 ? 0 : Math.PI, 0, st.t);
    g.restore();
  }

  // What stands lower on the screen is nearer: it is drawn over the rest.
  const actors: { y: number; paint: () => void }[] = [{ y: END.y + 14, paint: () => drawReviews(g, s.lives, st.shake, st.t) }];
  for (const t of s.towers) {
    const x = t.c * CELL + CELL / 2;
    const y = t.r * CELL + CELL / 2;
    const a = st.aim.get(t);
    const age = st.t - (a?.born ?? 0);
    const pop = age < 0.3 ? 1 + Math.sin((age / 0.3) * Math.PI) * 0.22 : 1;
    actors.push({
      y: y + 12,
      paint: () => {
        g.save();
        g.translate(x, y);
        g.scale(pop, pop);
        drawTower(g, t.kind, t.level, a?.angle ?? 0, a?.kick ?? 0, st.t + t.c);
        g.restore();
      },
    });
  }
  for (const u of s.guests) {
    const p = pointAt(u.dist);
    const w = st.seen.get(u.id);
    const y = p.y + 9 + ((u.id % 3) - 1) * 2.5; // not all in one line
    actors.push({
      y,
      paint: () => {
        g.save();
        g.translate(p.x, y);
        drawGuest(g, { kind: u.kind, mood: u.mood, id: u.id, walk: u.dist * (u.kind === "tank" ? 0.2 : 0.26) + u.id, left: w?.left ?? false, joy: 1 - Math.max(0, u.hp / u.maxHp), sipping: u.slow > 0, hit: (w?.hit ?? 0) > 0, laughing: (w?.laugh ?? 0) > 0, yum: w?.yum ?? 0, t: st.t });
        g.restore();
      },
    });
  }
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.paint());

  // Their good mood at their feet, filling up: overhead is for hats and hearts.
  for (const u of s.guests) {
    if (u.hp >= u.maxHp) continue;
    const p = pointAt(u.dist);
    const k = 1 - Math.max(0, u.hp / u.maxHp);
    const w = u.kind === "tank" ? 28 : 20;
    const y = p.y + 12 + ((u.id % 3) - 1) * 2.5;
    box(g, p.x - w / 2, y, w, 4.6, 2.3, "#33443a", 1.2);
    if (k > 0.05) box(g, p.x - w / 2 + 0.7, y + 0.7, (w - 1.4) * k, 3.2, 1.6, k > 0.66 ? "#7fe05a" : k > 0.33 ? "#ffd34d" : "#ff9a5a", 0);
  }
  for (const f of st.flying) drawFlying(g, f);
  for (const b of st.bits) if (!ON_FLOOR.has(b.kind)) drawBit(g, b);

  // « Tablée 3 » crosses the room.
  if (st.banner > 0 && s.wave > 0) {
    const k = 1 - st.banner / BANNER;
    const x = W / 2 + (k < 0.2 ? (1 - k / 0.2) ** 2 * -W : k > 0.82 ? ((k - 0.82) / 0.18) ** 2 * W : 0);
    const rush = isRush(s.wave);
    g.save();
    g.translate(x, 18); // at the top, off the aisle: it hides nobody
    g.rotate(-0.03);
    g.scale(0.72, 0.72);
    shape(g, [[-112, -17], [-84, -17], [-84, 21], [-112, 21], [-100, 2]], "#8a4f26", 2);
    shape(g, [[112, -17], [84, -17], [84, 21], [112, 21], [100, 2]], "#8a4f26", 2);
    box(g, -92, -23, 184, 40, 6, "#c9824a", 2.2);
    label(g, rush ? "Le coup de feu !" : `Tablée ${s.wave}`, 0, -2, rush ? 19 : 24, "#fff3c4");
    g.restore();
  }
}
