/**
 * The drawings of La Défense du Buffet: a reception room drawn like a cartoon (plain colours, a dark outline).
 * Nothing here changes the game: it reads its state and keeps its own effects, so the rules stay in
 * modules/arcade/domain/defense.ts. Each tower has its own look in flight AND on the guests it hits:
 * water = a blue jet and drips, pies = a pink ring as wide as the splash and cream on the faces,
 * ice = a frosty trail, then a block of ice at the feet and a snowflake for as long as the guest is slowed.
 */
import { CELL, COLS, GUESTS, H, PATH_CELLS, POINTS_FOR_DRAW, PUNCH_RANGE, ROWS, START_LIVES, TOWERS, W, WAVES, canBuild, costOf, pointAt, rangeOf, resists, towerAt, type Coat, type Defense, type GuestKind, type Power, type Puddle, type Tower, type TowerKind } from "@/modules/arcade/domain/defense";

type Ctx = CanvasRenderingContext2D;
type Cell = { c: number; r: number };
type Pts = [number, number][];

/** Real pixels per game pixel: the lines stay crisp on a phone and on a big screen. */
export const DENSITY = 2.5;
const INK = "#2a1533";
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
const shadow = (g: Ctx, x: number, y: number, rx: number, ry: number) => blob(g, x, y, rx, ry, "rgba(20,6,32,0.38)", 0);
function star(g: Ctx, x: number, y: number, r: number, fill: string, line = 1) {
  const pts: Pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const d = k % 2 ? r * 0.48 : r;
    pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
  }
  shape(g, pts, fill, line);
}
function snowflake(g: Ctx, x: number, y: number, r: number, turn: number, color: string, width: number) {
  g.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + turn;
    g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.lineCap = "round";
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke();
}
function iceCube(g: Ctx, x: number, y: number, r: number, turn: number) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  box(g, -r, -r, r * 2, r * 2, r * 0.45, "#c8f4ff", 1.1);
  box(g, -r * 0.6, -r * 0.65, r * 0.7, r * 0.5, r * 0.15, "#ffffff", 0);
  g.restore();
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

  // A tiled floor, one tile per square: it also shows where a tower goes.
  for (let r = 0; r < ROWS; r++)
    for (let k = 0; k < COLS; k++) {
      const x = k * CELL;
      const y = r * CELL;
      g.fillStyle = (k + r) % 2 ? "#4b3a78" : "#58468a";
      g.fillRect(x, y, CELL, CELL);
      g.fillStyle = "rgba(255,255,255,0.08)";
      g.fillRect(x, y, CELL, 1.5);
      g.fillRect(x, y, 1.5, CELL);
      g.fillStyle = "rgba(20,5,40,0.22)";
      g.fillRect(x, y + CELL - 1.5, CELL, 1.5);
      g.fillRect(x + CELL - 1.5, y, 1.5, CELL);
      if (!PATH_CELLS.has(`${k},${r}`)) shape(g, [[x + 20, y + 14], [x + 26, y + 20], [x + 20, y + 26], [x + 14, y + 20]], "rgba(230,210,255,0.14)", 0);
    }

  // The red carpet: shadow, gold braid, then the pile.
  const road = (width: number, color: string, dy = 0, dash: number[] = []) => {
    g.beginPath();
    POINTS_FOR_DRAW.forEach((p, i) => (i ? g.lineTo(p.x, p.y + dy) : g.moveTo(p.x, p.y + dy)));
    g.lineTo(END.x, H);
    g.lineJoin = "round";
    g.setLineDash(dash);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
    g.setLineDash([]);
  };
  road(38, "rgba(15,8,35,0.4)", 3);
  road(37, INK);
  road(34.5, "#e9a93a");
  road(34.5, "#ffdf85", 0, [2, 4]);
  road(28, "#8f1f3f");
  road(26, "#b92c4a");
  road(17, "#c63a54");

  // The door the guests come through.
  const dy = POINTS_FOR_DRAW[0]!.y;
  box(g, -8, dy - 23, 15, 46, 4, "#8a4b2a", 1.6);
  box(g, -8, dy - 17, 11, 34, 3, "#ffe7a0", 1.2);
  blob(g, 3, dy - 23, 4.5, 4.5, "#f4b942");
  blob(g, 3, dy + 23, 4.5, 4.5, "#f4b942");

  // Bunting across the top of the room.
  const flags = ["#ffcf4a", "#ff6f91", "#7ee8fa", "#a7f070"];
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(i * 90, 2);
    g.quadraticCurveTo(i * 90 + 45, 20, (i + 1) * 90, 2);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.stroke();
    for (let k = 1; k < 5; k++) {
      const u = k / 5;
      const x = (i + u) * 90;
      const y = 2 + 36 * u * (1 - u);
      shape(g, [[x - 5, y], [x + 5, y], [x, y + 10]], flags[(i + k) % 4]!, 1.1);
    }
  }

  // Warm light in the middle, darker corners.
  const light = g.createRadialGradient(W / 2, H * 0.45, 60, W / 2, H * 0.5, 330);
  light.addColorStop(0, "rgba(255,226,170,0.16)");
  light.addColorStop(0.55, "rgba(255,220,150,0)");
  light.addColorStop(1, "rgba(24,8,50,0.45)");
  g.fillStyle = light;
  g.fillRect(0, 0, W, H);
  room = c;
  return c;
}

/** The buffet, with one cake per life left: what the guests steal is seen missing. */
function drawBuffet(g: Ctx, lives: number, shake: number, t: number) {
  g.save();
  g.translate(END.x + Math.sin(t * 70) * shake * 3, END.y);
  shadow(g, 0, 17, 20, 4);
  box(g, -18, -6, 36, 23, 3, "#fff6e6", 1.6);
  g.fillStyle = "#ff8fab";
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.arc(-14 + i * 7, 5, 3.5, 0, Math.PI);
    g.fill();
  }
  box(g, -19, -14, 38, 19, 4, "#ffffff", 1.6);
  const icing = ["#ff6f91", "#ffcf4a", "#9b6bff", "#7be0c3", "#ff9f5a"];
  for (let i = 0; i < Math.min(START_LIVES, lives); i++) {
    const x = -14 + (i % 5) * 7;
    const y = i < 5 ? -10 : -1;
    box(g, x - 2.6, y - 1, 5.2, 4, 1, "#c9803f", 0.9);
    blob(g, x, y - 2, 3.1, 2.4, icing[(i * 3) % 5]!, 0.9);
    blob(g, x, y - 4.6, 1.1, 1.1, "#e02b48", 0);
  }
  g.restore();
}

// ---------- the towers ----------

/** One tower around (0, 0). `angle` is where it aims, `kick` (1 → 0) its recoil just after a shot. */
export function drawTower(g: Ctx, kind: TowerKind, level: number, angle: number, kick: number, t: number) {
  shadow(g, 1, 13, 16, 5);
  // the stand: wood, then silver, then gold
  const stand = level >= 3 ? ["#e9a93a", "#ffe08a"] : level === 2 ? ["#9fb0c8", "#dce6f5"] : ["#a8673a", "#cf8d55"];
  box(g, -14, 5, 28, 9, 4, stand[0]!);
  blob(g, 0, 5, 14, 6, stand[1]!);

  const flip = Math.abs(angle) > Math.PI / 2;
  g.save();
  if (kind === "squirt") {
    g.translate(0, -3);
    g.rotate(angle);
    if (flip) g.scale(1, -1);
    g.translate(-kick * 3, 0);
    shape(g, [[-9, 1], [-3, 1], [-5, 10], [-11, 10]], "#ff8a3d"); // the grip
    const size = 5.5 + level;
    blob(g, -3, -8, size + 1.5, size, "#dff8ff"); // the tank, water sloshing in it
    g.save();
    g.beginPath();
    g.ellipse(-3, -8, size + 0.8, size - 0.7, 0, 0, TAU);
    g.clip();
    g.fillStyle = "#4aa8ff";
    g.fillRect(-16, -9 + Math.sin(t * 5) * 0.9, 28, 16);
    g.restore();
    blob(g, -5.5, -10.5, 1.8, 1.2, "#ffffff", 0);
    box(g, -12, -5, 22, 9, 4, "#35b8f0"); // the body
    box(g, -10, -3.6, 16, 2.2, 1, "#a6e6ff", 0);
    box(g, 9, -3.6, 7, 6, 1.5, "#ff8a3d"); // the nozzle
    if (level >= 2) box(g, 15, -2.4, 4, 3.6, 1, "#ffe08a", 1.1);
  } else if (kind === "pie") {
    g.translate(0, -2);
    g.save();
    g.rotate(angle);
    if (flip) g.scale(1, -1);
    g.translate(-kick * 5, 0);
    const w = 11 + level * 1.5;
    box(g, -12, -w / 2, 25, w, 6, "#ff6fa5"); // the barrel, striped like a sweet
    g.save();
    g.beginPath();
    g.roundRect(-11.2, -w / 2 + 0.8, 23.4, w - 1.6, 5);
    g.clip();
    g.fillStyle = "#fff0f6";
    for (let i = 0; i < 3; i++) g.fillRect(-7 + i * 7.5, -12, 3.2, 24);
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(-12, -w / 2 + 1.5, 26, 2.6);
    g.restore();
    box(g, 11, -w / 2 - 1.5, 5, w + 3, 2, level >= 3 ? "#ffe08a" : "#b03a75");
    if (kick < 0.35) blob(g, 16.5, 0, 2.6, w / 2 - 1, "#fffaf0", 1.1); // the next pie waits in the mouth
    g.restore();
    blob(g, -1, 8, 6.2, 6.2, "#7a4526"); // the wheel
    blob(g, -1, 8, 3.2, 3.2, "#e2a566", 1);
    blob(g, -1, 8, 1, 1, INK, 0);
  } else {
    // A penguin keeps the ice bucket; he hops when he throws.
    const gaze = Math.cos(angle) * 1.2;
    g.save();
    g.translate(0, -8 - kick * 5);
    if (level >= 2) shape(g, [[6, 3], [13, 6 + Math.sin(t * 6)], [12, 10 + Math.sin(t * 6)], [5, 7]], "#ff5a6e", 1.1); // a scarf
    blob(g, 0, 0, 8.6, 10, "#2c3e66");
    blob(g, 0, 2, 6, 7.2, "#ffffff", 0);
    for (const x of [-2.8, 2.8]) {
      blob(g, x, -3, 2.1, 2.5, "#ffffff", 0.8);
      blob(g, x + gaze, -2.8, 1, 1.2, INK, 0);
    }
    shape(g, [[-2.4, -0.4], [2.4, -0.4], [gaze, 3]], "#ffa63d", 1);
    if (level >= 2) box(g, -7, 4, 14, 3.4, 1.6, "#ff5a6e", 1.1);
    if (level >= 3) shape(g, [[-5, -8], [-5.5, -14], [-2.2, -11], [0, -15.5], [2.2, -11], [5.5, -14], [5, -8]], "#ffd34d", 1.1); // a crown
    g.restore();
    shape(g, [[-12, -2], [12, -2], [9.5, 11], [-9.5, 11]], "#9cc4e4"); // the bucket
    shape(g, [[-9, 0], [-5, 0], [-5, 9.5], [-7.5, 9.5]], "#dff1ff", 0);
    iceCube(g, -7, -2, 3.6, 0.3);
    iceCube(g, 0, -1.5, 3.6, -0.2);
    iceCube(g, 7, -2, 3.6, 0.5);
  }
  g.restore();
  for (let i = 0; i < level; i++) star(g, (i - (level - 1) / 2) * 8, 14, 4, "#ffd34d");
}

// ---------- the guests ----------

const SKIN = ["#ffd7b0", "#e8ac7c", "#b87648", "#7d4b2e", "#ffe3c9"];
const HAIR = ["#3b2417", "#8a4b22", "#e9b44c", "#1f1a2b", "#c4512d", "#b9b4c9"];
const SHIRT = ["#ff8a3d", "#3fb6a8", "#f2c230", "#5d8df5", "#e65f9c", "#7cc04b"];
const SIZE: Record<GuestKind, number> = { walker: 1, runner: 0.86, tank: 1.3, waiter: 1.05 };

interface Look {
  kind: GuestKind;
  coat: Coat | null;
  id: number;
  walk: number;
  left: boolean;
  cold: boolean;
  hurt: boolean;
  wet: boolean;
  cream: number;
  t: number;
}

function drawGuest(g: Ctx, o: Look) {
  const { kind, coat, id, cold, hurt } = o;
  const skin = cold ? "#a9d8f5" : SKIN[id % SKIN.length]!;
  const hair = HAIR[(id * 5 + 2) % HAIR.length]!;
  const size = SIZE[kind];
  const swing = Math.sin(o.walk);
  shadow(g, 0, 0, 9 * size, 3.2 * size);
  g.save();
  if (cold) g.translate(Math.sin(o.t * 45) * 0.7, 0); // he shivers
  g.scale(o.left ? -size : size, size);
  stick(g, -2.6, -6, -2.6 + swing * 3.4, -1, 2.8, "#3d3560");
  stick(g, 2.6, -6, 2.6 - swing * 3.4, -1, 2.8, "#3d3560");
  g.save();
  g.translate(0, -Math.abs(Math.cos(o.walk)) * 2);
  if (kind === "runner") g.rotate(0.2); // leaning into the run
  if (hurt) g.scale(1.1, 0.92);

  const shirt = coat === "raincoat" ? "#ffd21f" : coat === "puffer" ? "#ff6a4d" : kind === "waiter" ? "#ffffff" : kind === "tank" ? "#4a3f7a" : kind === "runner" ? "#a45cf0" : SHIRT[id % SHIRT.length]!;
  stick(g, -6, -12, -8 - swing, -7, 2.4, shirt); // back arm
  const wide = kind === "tank" ? 1.3 : 1;
  if (coat === "puffer") {
    // quilted, roll upon roll
    for (const [y, w] of [[-6.5, 8.6], [-10.5, 8.9], [-14.5, 7.4]] as const) blob(g, 0, y, w * wide, 3.2, shirt, 1.2);
  } else if (coat === "raincoat") {
    shape(g, [[-5 * wide, -17], [5 * wide, -17], [8.6 * wide, -4.5], [-8.6 * wide, -4.5]], shirt);
    for (const y of [-13, -8.5]) blob(g, 2.5, y, 1, 1, INK, 0);
  } else if (kind === "waiter") {
    box(g, -6.4, -16, 12.8, 11.6, 5, "#ffffff");
    shape(g, [[-6, -15], [-1, -15], [2, -5], [-6, -5]], "#2e2a44", 0.9); // the waistcoat
    shape(g, [[0, -17], [3.6, -15.4], [0, -13.8]], "#39c987", 0.9);
    shape(g, [[7, -17], [3.6, -15.4], [7, -13.8]], "#39c987", 0.9);
  } else if (kind === "tank") {
    blob(g, 0, -11, 10, 8.6, shirt);
    blob(g, 2, -9.8, 6.4, 6.6, "#fff4e2", 1); // the shirt over the belly
    blob(g, 3, -9, 0.8, 0.8, INK, 0);
    blob(g, 3, -6, 0.8, 0.8, INK, 0);
  } else {
    box(g, -6.4, -16, 12.8, 11.6, 5, shirt);
    shape(g, [[-1, -16], [6, -16], [3.4, -8.5]], "#ffffff", 1); // the napkin round the neck
  }

  // the head: hungry eyes, tongue out
  const hy = kind === "tank" ? -24 : -22;
  if (coat === "raincoat") blob(g, -0.8, hy - 0.8, 9.8, 9.4, "#ffd21f"); // the hood, round the face
  blob(g, coat === "raincoat" ? 1 : 0, hy, 7.6, 7.2, skin);
  if (kind !== "tank" && coat !== "raincoat") {
    g.fillStyle = hair;
    g.beginPath();
    g.arc(0, hy, 7.3, Math.PI * 0.92, Math.PI * 1.9);
    g.quadraticCurveTo(0, hy - 2.5, -7, hy + 1);
    g.fill();
  }
  blob(g, 1.4, hy - 0.2, 2, 2.5, "#ffffff", 0.8);
  blob(g, 5.2, hy - 0.2, 1.7, 2.4, "#ffffff", 0.8);
  blob(g, 2.1, hy, 1, hurt ? 0.4 : 1.3, INK, 0);
  blob(g, 5.7, hy, 1, hurt ? 0.4 : 1.3, INK, 0);
  blob(g, 3.6, hy + 4, 2.4, 1.6, "#7a1f35", 0.8);
  blob(g, 4.2, hy + 5, 1.5, 1.3, "#ff7f96", 0);

  if (kind === "tank") {
    shape(g, [[3.6, hy + 2.2], [9, hy + 1.2], [7, hy + 4], [0, hy + 4], [-1.6, hy + 1.6]], hair, 0.9); // moustache
    if (!coat || coat === "umbrella") {
      box(g, -4.4, hy - 15, 8.8, 9, 1.4, "#231c3d", 1.1); // top hat
      box(g, -4.4, hy - 9.6, 8.8, 2, 0, "#e0405e", 0);
      box(g, -7, hy - 7.6, 14, 2.8, 1.4, "#231c3d", 1.1);
      shape(g, [[0, -17.6], [4, -15.8], [0, -14]], "#e0405e", 0.9); // bow tie
      shape(g, [[8, -17.6], [4, -15.8], [8, -14]], "#e0405e", 0.9);
    }
  }
  if (coat === "puffer") {
    g.beginPath(); // a woolly hat with its bobble
    g.arc(0, hy - 1.8, 7.8, Math.PI, 0);
    g.closePath();
    finish(g, "#4d7cff", 1.3);
    box(g, -8.4, hy - 4, 16.8, 3.6, 1.8, "#ffffff", 1.1);
    blob(g, 0, hy - 10.6, 2.9, 2.9, "#ffffff", 1.1);
  } else if (kind === "tank" || kind === "waiter" || coat) {
    // no party hat
  } else if (kind === "runner") {
    g.beginPath(); // a cap
    g.arc(0, hy - 1.4, 7.5, Math.PI, 0);
    g.closePath();
    finish(g, "#ffd34d", 1.3);
    box(g, 5, hy - 3, 6.4, 2.4, 1.2, "#ff6f61", 1.1);
  } else if (id % 3) {
    shape(g, [[-4.6, hy - 5.6], [3.6, hy - 6.4], [-1.6, hy - 16]], SHIRT[(id + 3) % SHIRT.length]!, 1.2); // a party hat
    blob(g, -1.6, hy - 16, 1.9, 1.9, "#ffffff", 1);
  }

  // the front arm, fork (or spoon) held high
  const ay = -17 + swing * 1.5;
  stick(g, 6, -12, 10, ay + 3, 2.4, shirt);
  if (kind === "waiter") {
    // a tray of things that put the others back on their feet
    box(g, 2, ay - 1, 17, 2.4, 1.2, "#dfe6f2", 1.1);
    blob(g, 6, ay - 3.4, 2.8, 2.6, "#39c987", 1);
    blob(g, 12, ay - 3.4, 2.8, 2.6, "#39c987", 1);
    box(g, 11.3, ay - 5, 1.4, 3.4, 0, "#ffffff", 0);
    box(g, 10.3, ay - 4, 3.4, 1.4, 0, "#ffffff", 0);
  } else if (coat === "umbrella") {
    const top = hy - 17;
    stick(g, 10, ay + 4, 3, top + 4, 1.2, "#c9803f");
    g.beginPath();
    g.arc(2, top + 7, 15, Math.PI, 0);
    for (let i = 0; i < 3; i++) g.quadraticCurveTo(12 - i * 10, top + 3, 7 - i * 10, top + 7);
    g.closePath();
    finish(g, "#3fa9ff", 1.5);
    shape(g, [[2, top - 8], [7, top + 5], [-3, top + 5]], "#ffffff", 0);
    blob(g, 2, top - 9, 1.5, 1.5, "#ffd34d", 0.9);
  } else stick(g, 10, ay + 4, 11, ay - 6, 1.2, "#e8eef8");
  if (kind === "waiter" || coat === "umbrella") {
    // hands full: no cutlery
  } else if (kind === "runner") blob(g, 11.2, ay - 8, 2, 2.8, "#e8eef8", 1);
  else shape(g, [[8.8, ay - 11], [10, ay - 8], [11.2, ay - 11.4], [12.2, ay - 8], [13.6, ay - 11], [13, ay - 5.4], [9.4, ay - 5.4]], "#e8eef8", 0.9);
  blob(g, 10, ay + 3, 1.9, 1.9, skin, 1);

  // A pie in the face: cream sliding down for a moment.
  if (o.cream > 0) {
    g.globalAlpha = Math.min(1, o.cream * 2.5);
    const slide = (1 - Math.min(1, o.cream)) * 3;
    blob(g, 3, hy + 1 + slide, 6.2, 5.2, "#fffaf0", 1.1);
    blob(g, -1.5, hy + 5 + slide, 2, 3, "#fffaf0", 0);
    blob(g, 6, hy + 6 + slide, 1.8, 3, "#fffaf0", 0);
    blob(g, 4, hy + slide, 1.9, 1.9, "#ff5c93", 0.8);
    g.globalAlpha = 1;
  }
  g.restore();

  // Soaked: drops running off.
  if (o.wet)
    for (let i = 0; i < 3; i++) {
      const u = (o.t * 2.6 + i / 3) % 1;
      blob(g, -8 + i * 8, -20 + u * 17, 1.5, 2.3, "#6cc8ff", 0.6);
    }
  // Frozen: ice round the feet and a snowflake overhead, for exactly as long as the slowness lasts.
  if (cold) {
    g.globalAlpha = 0.85;
    shape(g, [[-10, 2], [-11, -4], [-6, -8], [-2, -5], [3, -9], [7, -5], [11, -5], [10, 2]], "#b5ecff", 1.2);
    shape(g, [[-7, -1], [-6, -5.5], [-3.5, -3.5]], "#ffffff", 0);
    shape(g, [[2, -1], [3, -6.5], [5.5, -3.5]], "#ffffff", 0);
    g.globalAlpha = 1;
  }
  g.restore();
  if (cold) {
    const y = (coat === "umbrella" ? -56 : -47) * size;
    snowflake(g, 0, y, 5.5, o.t * 1.5, INK, 3.6);
    snowflake(g, 0, y, 5.5, o.t * 1.5, "#d6f8ff", 1.8);
  }
}

/** A guest standing still, for the list of who comes next. */
export const drawPortrait = (g: Ctx, kind: GuestKind, coat: Coat | null) => drawGuest(g, { kind, coat, id: 4, walk: 0.6, left: false, cold: false, hurt: false, wet: false, cream: 0, t: 0 });

/** The two powers: the punch bowl and the bell, around (0, 0). */
export function drawPower(g: Ctx, power: Power) {
  shadow(g, 0, 13, 14, 4);
  if (power === "punch") {
    g.beginPath();
    g.arc(0, -2, 14, 0, Math.PI);
    g.closePath();
    finish(g, "#d9f1ff", 1.5);
    g.beginPath();
    g.arc(0, 0, 11, 0.1, Math.PI - 0.1);
    g.closePath();
    finish(g, "#ff5c7a", 0);
    blob(g, 0, -2, 14, 4.4, "#ff7a90", 1.5);
    blob(g, -5, -2.6, 3.6, 1.8, "#ffb03d", 0.9);
    blob(g, 4, -1.4, 3.4, 1.7, "#b9e34d", 0.9);
    stick(g, 6, -4, 13, -14, 1.8, "#cfd8e6");
  } else {
    blob(g, 0, 10, 3.2, 3.2, "#c9803f");
    g.beginPath();
    g.moveTo(-13, 8);
    g.quadraticCurveTo(-8, 3, -8, -4);
    g.arc(0, -4, 8, Math.PI, 0);
    g.quadraticCurveTo(8, 3, 13, 8);
    g.closePath();
    finish(g, "#ffd34d", 1.5);
    blob(g, -3.6, -3, 1.6, 5, "#fff3b8", 0);
    blob(g, 0, -13.5, 2.4, 2.4, "#ffd34d", 1.2);
  }
}

function drawPuddle(g: Ctx, p: Puddle) {
  g.globalAlpha = Math.min(1, p.ttl) * 0.75;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    blob(g, p.x + Math.cos(a) * PUNCH_RANGE * 0.74, p.y + 4 + Math.sin(a) * PUNCH_RANGE * 0.5, PUNCH_RANGE * (i % 2 ? 0.26 : 0.2), PUNCH_RANGE * 0.2, "#ff9a3d", 0);
  }
  blob(g, p.x, p.y + 4, PUNCH_RANGE * 0.8, PUNCH_RANGE * 0.55, "#ff9a3d", 0);
  blob(g, p.x - 8, p.y - 4, PUNCH_RANGE * 0.4, PUNCH_RANGE * 0.16, "#ffd08a", 0);
  for (const [x, y, c] of [[-20, 8, "#ffe14d"], [14, -6, "#b9e34d"], [8, 15, "#ffe14d"]] as const) {
    blob(g, p.x + x, p.y + y, 5.5, 4, c, 1);
    blob(g, p.x + x, p.y + y, 3.4, 2.3, "#fffbe0", 0);
  }
  g.globalAlpha = 1;
}

// ---------- effects ----------

interface Bit {
  kind: "drop" | "cream" | "flake" | "puff" | "star" | "text" | "splat" | "puddle" | "frost" | "ring";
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
/** What lies on the carpet, under the guests. */
const ON_FLOOR = new Set<Bit["kind"]>(["splat", "puddle", "frost", "ring"]);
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
  coat: Coat | null;
  /** Seconds before « Ploc ! » may show again over this guest. */
  ploc: number;
  hp: number;
  left: boolean;
  hurt: number;
  wet: number;
  cream: number;
}
export interface Stage {
  t: number;
  bits: Bit[];
  flying: Flying[];
  aim: WeakMap<Tower, { angle: number; kick: number; born: number; level: number }>;
  /** The guests as last seen: one that vanishes was stopped, or reached the table. */
  seen: Map<number, Seen>;
  shots: WeakSet<object>;
  puddles: WeakSet<object>;
  freeze: number;
  shake: number;
  wave: number;
  banner: number;
  lives: number;
}
export const newStage = (): Stage => ({ t: 0, bits: [], flying: [], aim: new WeakMap(), seen: new Map(), shots: new WeakSet(), puddles: new WeakSet(), freeze: 0, shake: 0, wave: 0, banner: 0, lives: START_LIVES });

const MAX_BITS = 220;
const BANNER = 1.3;
const FLIGHT: Record<TowerKind, number> = { squirt: 0.2, pie: 0.26, ice: 0.24 };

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

/** The coat did its job: it shows, so the player knows to try another tower. */
function shrug(st: Stage, w: Seen) {
  if (w.ploc > 0) return;
  w.ploc = 1.2;
  say(st, w.coat === "puffer" ? "Même pas froid !" : "Ploc !", w.x, w.y - 34, "#e4dcf2", 10);
}

/** The shot lands: each tower leaves its own mark, on the carpet and on whoever was there. */
function land(st: Stage, f: Flying) {
  const near = [...st.seen.values()].map((w) => ({ w, d: Math.hypot(w.x - f.x2, w.y - f.y2) })).sort((a, b) => a.d - b.d);
  if (f.kind === "pie") {
    const reach = TOWERS.pie.splash ?? 0;
    add(st, { kind: "ring", x: f.x2, y: f.y2, life: 0.4, size: reach, color: "#ff8fc0" });
    add(st, { kind: "splat", x: f.x2, y: f.y2 + 4, life: 1.2, size: 14 + Math.random() * 4, color: "#fff3e2" });
    burst(st, "cream", f.x2, f.y2 - 8, 14, 140, 0.42, 4.4, ["#fffaf0", "#ffd0e2", "#ff8fb5"]);
    for (const n of near) {
      if (n.d > reach) continue;
      if (resists(n.w, "pie")) shrug(st, n.w);
      else n.w.cream = 1;
    }
  } else if (f.kind === "squirt") {
    burst(st, "drop", f.x2, f.y2 - 10, 5, 80, 0.32, 2.6, ["#8fdcff", "#3f9dff"]);
    add(st, { kind: "puddle", x: f.x2, y: f.y2 + 7, life: 0.9, size: 8, color: "#58b4ff" });
    if (near[0] && near[0].d < 24) {
      if (resists(near[0].w, "squirt")) shrug(st, near[0].w);
      else near[0].w.wet = 0.6;
    }
  } else {
    burst(st, "flake", f.x2, f.y2 - 10, 6, 50, 0.65, 3.6, ["#ffffff", "#c8f4ff"]);
    add(st, { kind: "frost", x: f.x2, y: f.y2 + 6, life: 1.6, size: 15, color: "#cff5ff" });
    if (near[0] && near[0].d < 24 && resists(near[0].w, "ice")) shrug(st, near[0].w);
  }
}

/** Moves the effects on by `dt` (0 while paused) and starts those the game's latest changes call for. */
export function play(st: Stage, s: Defense, dt: number) {
  st.t += dt;
  st.shake = Math.max(0, st.shake - dt * 2.5);
  st.banner = Math.max(0, st.banner - dt);
  if (s.wave !== st.wave) {
    st.wave = s.wave;
    st.banner = BANNER;
  }

  for (const p of s.puddles) {
    if (st.puddles.has(p)) continue;
    st.puddles.add(p);
    add(st, { kind: "ring", x: p.x, y: p.y, life: 0.45, size: PUNCH_RANGE, color: "#ffb45c" });
    burst(st, "cream", p.x, p.y - 8, 22, 190, 0.6, 5, ["#ff9a3d", "#ffd08a", "#ffe14d", "#b9e34d"]);
    say(st, "Splash !", p.x, p.y - 24, "#ffd08a", 17);
  }
  if (s.freeze > st.freeze) {
    for (let i = 0; i < 3; i++) add(st, { kind: "ring", x: W / 2, y: H / 2, life: 0.6 + i * 0.25, size: 290, color: "#ffd34d" });
    say(st, "Ding ! Ding !", W / 2, H / 2, "#ffe27a", 26);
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

  // The guests, before the shots: a landing pie looks for those standing there now.
  const here = new Set<number>();
  for (const u of s.guests) {
    here.add(u.id);
    const p = pointAt(u.dist);
    const was = st.seen.get(u.id);
    const cool = (v: number | undefined) => Math.max(0, (v ?? 0) - dt);
    if (was && u.hp > was.hp) say(st, "+", p.x + 6, p.y - 24, "#6ff0ae", 15);
    st.seen.set(u.id, {
      ...p,
      kind: u.kind,
      coat: u.coat,
      ploc: cool(was?.ploc),
      hp: u.hp,
      left: was ? (Math.abs(p.x - was.x) > 0.05 ? p.x < was.x : was.left) : false,
      hurt: was && u.hp < was.hp ? 0.14 : cool(was?.hurt),
      wet: cool(was?.wet),
      cream: cool(was?.cream),
    });
  }
  const robbed = s.lives < st.lives;
  st.lives = s.lives;
  for (const [id, w] of st.seen) {
    if (here.has(id)) continue;
    st.seen.delete(id);
    if (robbed && Math.hypot(w.x - END.x, w.y - END.y) < 12) {
      st.shake = 1;
      say(st, "Miam !", w.x - 8, w.y - 26, "#ff8fa3", 14);
      burst(st, "cream", w.x, w.y - 8, 8, 80, 0.5, 3, ["#c9803f", "#ffcf4a", "#ff6f91"]);
    } else {
      const big = w.kind === "tank";
      burst(st, "puff", w.x, w.y - 10, big ? 12 : 7, 60, 0.5, big ? 9 : 6.5, ["#ffffff", "#efe6fa"]);
      burst(st, "star", w.x, w.y - 12, 3, 80, 0.55, 4, ["#ffd34d"]);
      say(st, `+${GUESTS[w.kind].reward}`, w.x, w.y - 22, "#ffd34d", big ? 15 : 12);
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
    const out = t.kind === "ice" ? 0 : 16;
    let at: number | null = null;
    let close = 14;
    for (const [id, w] of st.seen) {
      const d = Math.hypot(w.x - sh.x2, w.y - sh.y2);
      if (d < close) {
        close = d;
        at = id;
      }
    }
    st.flying.push({ kind: t.kind, level: t.level, at, x1: sh.x1 + Math.cos(angle) * out, y1: sh.y1 - (t.kind === "ice" ? 10 : 3) + Math.sin(angle) * out, x2: sh.x2, y2: sh.y2, age: 0, life: FLIGHT[t.kind] });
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
    if (b.kind === "drop" || b.kind === "cream" || b.kind === "star") b.vy += 260 * dt;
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
    case "flake":
      snowflake(g, b.x, b.y, b.size, k * 2, b.color, 1.3);
      break;
    case "ring": {
      // As wide as the pie really splashes.
      const r = b.size * (1 - (1 - k) ** 3);
      g.globalAlpha = (1 - k) * (b.size > 100 ? 0.1 : 0.4); // the bell rings through the whole room: hardly a veil
      blob(g, b.x, b.y, r, r, b.color, 0);
      g.globalAlpha = 1 - k;
      g.strokeStyle = "#fff0f6";
      g.lineWidth = 4 * (1 - k) + 1;
      g.stroke();
      break;
    }
    case "puddle":
      g.globalAlpha *= 0.6;
      blob(g, b.x, b.y, b.size * (0.6 + k * 0.5), b.size * 0.42 * (0.6 + k * 0.5), b.color, 0);
      blob(g, b.x - 2, b.y - 0.8, b.size * 0.3, b.size * 0.1, "#e2f6ff", 0);
      break;
    case "frost":
      g.globalAlpha *= 0.5;
      blob(g, b.x, b.y, b.size, b.size * 0.5, b.color, 0);
      snowflake(g, b.x, b.y, b.size * 0.5, b.size, "#ffffff", 1.2);
      break;
    case "splat":
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + b.size;
        blob(g, b.x + Math.cos(a) * b.size * 0.8, b.y + Math.sin(a) * b.size * 0.45, b.size * 0.28, b.size * 0.2, b.color, 0);
      }
      blob(g, b.x, b.y, b.size * 0.75, b.size * 0.45, b.color, 0);
      blob(g, b.x - 2, b.y - 1, b.size * 0.35, b.size * 0.18, "#ff9dbd", 0);
      break;
    default:
      blob(g, b.x, b.y, b.size * (1 - k * 0.4), b.size * (1 - k * 0.4), b.color, b.kind === "cream" ? 0.7 : 0);
  }
  g.globalAlpha = 1;
}

function drawFlying(g: Ctx, f: Flying) {
  const k = f.age / f.life;
  const lift = f.kind === "pie" ? 24 : f.kind === "ice" ? 12 : 5;
  const at = (u: number) => ({ x: f.x1 + (f.x2 - f.x1) * u, y: f.y1 + (f.y2 - 10 - f.y1) * u - lift * Math.sin(Math.PI * u) });
  if (f.kind === "squirt") {
    // One unbroken jet: it reaches the guest, then its tail catches up.
    const from = Math.max(0, (k - 0.65) / 0.35);
    const to = Math.min(1, k * 2.5);
    g.beginPath();
    for (let i = 0; i <= 8; i++) {
      const p = at(from + ((to - from) * i) / 8);
      if (i) g.lineTo(p.x, p.y);
      else g.moveTo(p.x, p.y);
    }
    g.lineCap = "round";
    const w = 3.6 + f.level * 0.8;
    for (const [width, color] of [[w + 2, "#1c5fb8"], [w, "#4db5ff"], [w * 0.35, "#e2f6ff"]] as const) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
    return;
  }
  const p = at(k);
  if (f.kind === "pie") {
    const size = 1 + Math.sin(Math.PI * k) * 0.3; // nearer to us at the top of its flight
    shadow(g, f.x1 + (f.x2 - f.x1) * k, f.y1 + (f.y2 - f.y1) * k + 6, 6, 2.4);
    blob(g, p.x, p.y, 8.5 * size, 8.5 * size, "#d9924a");
    blob(g, p.x, p.y, 6.4 * size, 6.4 * size, "#fffaf0", 0.9);
    blob(g, p.x, p.y, 2.2 * size, 2.2 * size, "#e02b48", 0.8);
    return;
  }
  // Ice: a frosty trail of flakes behind three tumbling cubes.
  for (let i = 1; i <= 6; i++) {
    const u = k - i * 0.1;
    if (u < 0) break;
    const q = at(u);
    g.globalAlpha = 0.75 - i * 0.1;
    blob(g, q.x, q.y, 5.5 - i * 0.5, 5.5 - i * 0.5, "#d6f8ff", 0);
  }
  g.globalAlpha = 1;
  iceCube(g, p.x, p.y, 4.6, k * 7);
  iceCube(g, p.x - 6, p.y + 5, 3.2, 1 - k * 6);
  iceCube(g, p.x + 6, p.y + 4, 2.8, 2 + k * 8);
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
  for (const p of s.puddles) drawPuddle(g, p);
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
  if (pour) ring(g, pour.x, pour.y, PUNCH_RANGE, "#ffb45c", st.t);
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
  const actors: { y: number; paint: () => void }[] = [{ y: END.y + 14, paint: () => drawBuffet(g, s.lives, st.shake, st.t) }];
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
        drawGuest(g, { kind: u.kind, coat: u.coat, id: u.id, walk: u.dist * (u.kind === "tank" ? 0.2 : 0.26) + u.id, left: w?.left ?? false, cold: u.slow > 0, hurt: (w?.hurt ?? 0) > 0, wet: (w?.wet ?? 0) > 0, cream: w?.cream ?? 0, t: st.t });
        g.restore();
      },
    });
  }
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.paint());

  // Life bars at the feet, once hurt: overhead is for hats and snowflakes.
  for (const u of s.guests) {
    if (u.hp >= u.maxHp) continue;
    const p = pointAt(u.dist);
    const k = Math.max(0, u.hp / u.maxHp);
    const w = u.kind === "tank" ? 28 : 20;
    const y = p.y + 12 + ((u.id % 3) - 1) * 2.5;
    box(g, p.x - w / 2, y, w, 4.6, 2.3, "#3a2348", 1.2);
    if (k > 0.05) box(g, p.x - w / 2 + 0.7, y + 0.7, (w - 1.4) * k, 3.2, 1.6, k > 0.5 ? "#7fe05a" : k > 0.25 ? "#ffc23d" : "#ff5a5a", 0);
  }
  for (const f of st.flying) drawFlying(g, f);
  for (const b of st.bits) if (!ON_FLOOR.has(b.kind)) drawBit(g, b);

  // « Vague 3 » crosses the room.
  if (st.banner > 0 && s.wave > 0) {
    const k = 1 - st.banner / BANNER;
    const x = W / 2 + (k < 0.2 ? (1 - k / 0.2) ** 2 * -W : k > 0.82 ? ((k - 0.82) / 0.18) ** 2 * W : 0);
    const last = s.wave >= WAVES;
    g.save();
    g.translate(x, 18); // at the top, off the carpet: it hides nobody
    g.rotate(-0.03);
    g.scale(0.72, 0.72);
    shape(g, [[-112, -17], [-84, -17], [-84, 21], [-112, 21], [-100, 2]], "#b02a48", 2);
    shape(g, [[112, -17], [84, -17], [84, 21], [112, 21], [100, 2]], "#b02a48", 2);
    box(g, -92, -23, 184, 40, 6, "#e8455f", 2.2);
    label(g, last ? "Dernière vague !" : `Vague ${s.wave}`, 0, -2, last ? 19 : 24, "#fff3c4");
    g.restore();
  }
}
