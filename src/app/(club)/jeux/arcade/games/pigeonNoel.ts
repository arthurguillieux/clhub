// Le Pigeon en mode Noël: fir-and-holly garlands on the chimney rims, vintage string lights wound round the
// chimneys, snow on the roofs. Everything is painted once into small sprites (two of them, so the bulbs can twinkle).
import { GROUND, H, PIPE_W, W } from "@/modules/arcade/domain/pigeon";

const SIDE = 18; // room for the bulbs that stick out on both sides
const GPAD = 18;

function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;

/** A vintage oval bulb hanging from its socket, `angle` radians from straight down, `lit` from 0 to 1. */
function bulb(c: Ctx, x: number, y: number, angle: number, lit: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const halo = c.createRadialGradient(0, 8, 1, 0, 8, 17);
  halo.addColorStop(0, `rgba(255,205,90,${0.32 * lit})`);
  halo.addColorStop(1, "rgba(255,205,90,0)");
  c.fillStyle = halo;
  c.fillRect(-18, -8, 36, 40);
  c.fillStyle = "#1d3b2a";
  c.beginPath();
  c.roundRect(-2.6, -1, 5.2, 6, 1.2);
  c.fill();
  c.strokeStyle = "#0e1f16";
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(-2.6, 2);
  c.lineTo(2.6, 2);
  c.stroke();
  const glass = c.createRadialGradient(-1, 9, 0.5, 0, 10, 7.5);
  glass.addColorStop(0, lit > 0.6 ? "#fffbe2" : "#e8d9a8");
  glass.addColorStop(0.35, lit > 0.6 ? "#ffd45c" : "#c9a24a");
  glass.addColorStop(1, lit > 0.6 ? "#d98a14" : "#8a5d12");
  c.fillStyle = glass;
  c.beginPath();
  c.ellipse(0, 10, 3.9, 6.1, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(255,255,255,.7)";
  c.beginPath();
  c.ellipse(-1.2, 7.6, 0.9, 2, -0.2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Lights wound round a chimney like round a column: the wire and the bulbs at the front, one bulb sticking out at each side of every turn. */
function wind(c: Ctx, height: number, phase: number) {
  const pitch = 30;
  const xl = SIDE;
  const xr = SIDE + PIPE_W;
  const w = PIPE_W;
  let n = 0;
  for (let y = -pitch; y < height + pitch; y += pitch) {
    const at = (u: number): [number, number] => [xl - 1 + u * (w + 2), y + pitch * 0.5 * u + 3.5 * Math.sin(Math.PI * u)];
    c.strokeStyle = "#16241c";
    c.lineWidth = 1.5;
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const [px, py] = at(i / 24);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
    for (const u of [0.16, 0.5, 0.84]) {
      const [px, py] = at(u);
      bulb(c, px, py, 0, (n++ + phase) % 2 ? 1 : 0.5);
    }
    // the bulbs that stick out on each side, drooping outwards
    const [lx, ly] = at(0);
    const [rx, ry] = at(1);
    bulb(c, lx, ly, 1.05, (n++ + phase) % 2 ? 1 : 0.5);
    bulb(c, rx, ry, -1.05, (n++ + phase) % 2 ? 1 : 0.5);
  }
}

function fir(c: Ctx, x: number, y: number, ang: number, len: number, r: () => number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.strokeStyle = "#173d24";
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(len, 0);
  c.stroke();
  for (let i = 1; i <= 9; i++) {
    const px = (i * len) / 9;
    const s = (1 - i / 12) * 6.5;
    for (const sg of [-1, 1]) {
      c.strokeStyle = r() < 0.5 ? "#2c7a45" : "#1f6338";
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(px, 0);
      c.lineTo(px + 2.4, sg * s);
      c.stroke();
    }
    c.strokeStyle = "#4aa465";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(px, 0);
    c.lineTo(px + 3.6, (r() < 0.5 ? -1 : 1) * s * 0.7);
    c.stroke();
  }
  c.restore();
}

function holly(c: Ctx, x: number, y: number, ang: number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  for (const a of [-0.7, 0.7]) {
    c.save();
    c.rotate(a);
    c.fillStyle = "#15602f";
    c.beginPath();
    c.moveTo(0, 0);
    const L = 13;
    const Wd = 4.6;
    for (let i = 0; i <= 6; i++) c.lineTo((i / 6) * L, -Wd * Math.sin(Math.PI * (i / 6)) * (i % 2 ? 1 : 1.35));
    for (let i = 6; i >= 0; i--) c.lineTo((i / 6) * L, Wd * Math.sin(Math.PI * (i / 6)) * (i % 2 ? 1 : 1.35));
    c.closePath();
    c.fill();
    c.strokeStyle = "#0d3f1f";
    c.lineWidth = 0.6;
    c.stroke();
    c.strokeStyle = "#5fc07c";
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(1, 0);
    c.lineTo(L - 1, 0);
    c.stroke();
    c.restore();
  }
  c.restore();
  for (const [dx, dy] of [
    [-2.2, 1.5],
    [2.4, 0.6],
    [0.2, -2.6],
  ] as const) {
    const px = x + dx;
    const py = y + dy;
    const g = c.createRadialGradient(px - 0.9, py - 0.9, 0.3, px, py, 3.1);
    g.addColorStop(0, "#ff8a8a");
    g.addColorStop(0.45, "#e0243a");
    g.addColorStop(1, "#8f0f22");
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py, 3.1, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.75)";
    c.beginPath();
    c.arc(px - 1, py - 1, 0.7, 0, Math.PI * 2);
    c.fill();
  }
}

/** A fir rope along a chimney rim, holly and red berries studded in it, ends hanging. */
function garland(c: Ctx, x0: number, x1: number, y: number, seed: number) {
  const r = rng(seed);
  for (let x = x0 - 2; x <= x1 + 2; x += 4) {
    for (const side of [0, 1]) fir(c, x, y + (side ? 7 : 3) + r() * 2, (side ? 0.45 : -0.4) + r() * 0.5 - 0.25, 9 + r() * 5, r);
  }
  c.strokeStyle = "#1f6338";
  c.lineWidth = 5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0 - 3, y + 5);
  c.quadraticCurveTo((x0 + x1) / 2, y + 9, x1 + 3, y + 5);
  c.stroke();
  for (let x = x0 - 2; x <= x1 + 2; x += 3.3) {
    c.strokeStyle = r() < 0.5 ? "#2f8a4d" : "#1a5a31";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, y + 2 + r() * 2);
    c.lineTo(x + (r() - 0.5) * 4, y + 9 + r() * 3);
    c.stroke();
  }
  for (let x = x0 + 6; x < x1; x += 16) holly(c, x, y + 6, (r() - 0.5) * 0.8);
  for (const ex of [x0 - 3, x1 + 3]) {
    fir(c, ex, y + 5, Math.PI / 2 + (ex < x0 ? 0.2 : -0.2), 11, r);
    holly(c, ex, y + 14, Math.PI / 2);
  }
}

interface Sprites {
  lights: HTMLCanvasElement[];
  garlands: HTMLCanvasElement[];
}
let cache: Sprites | null = null;

function sprites(): Sprites {
  if (cache) return cache;
  const lights = [0, 1].map((phase) => {
    const cv = document.createElement("canvas");
    cv.width = PIPE_W + SIDE * 2;
    cv.height = H;
    const c = cv.getContext("2d")!;
    wind(c, H, phase);
    return cv;
  });
  const garlands = [0, 1].map((k) => {
    const cv = document.createElement("canvas");
    cv.width = PIPE_W + 8 + GPAD * 2;
    cv.height = 40;
    const c = cv.getContext("2d")!;
    garland(c, GPAD, GPAD + PIPE_W + 8, 4, 150 + k * 9);
    return cv;
  });
  cache = { lights, garlands };
  return cache;
}

/** Lights and garlands on one gate; the plain chimneys are already drawn. `t` is the time in seconds. */
export function dressGate(ctx: Ctx, x: number, gapY: number, gap: number, t: number) {
  const s = sprites();
  const light = s.lights[Math.floor(t * 1.6) % 2]!;
  const bottom = gapY + gap;
  // each chimney gets its own clipped copy: the top one starts at the sky, the bottom one at its rim
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - SIDE, 0, PIPE_W + SIDE * 2, gapY - 8);
  ctx.clip();
  ctx.drawImage(light, x - SIDE, 0);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - SIDE, bottom + 6, PIPE_W + SIDE * 2, H - GROUND - bottom - 6);
  ctx.clip();
  ctx.drawImage(light, x - SIDE, bottom);
  ctx.restore();
  ctx.drawImage(s.garlands[0]!, x - 4 - GPAD, gapY - 12 - 4);
  ctx.drawImage(s.garlands[1]!, x - 4 - GPAD, bottom - 4);
}

/** Snow on the roofs and a few flakes in the night. */
export function snow(ctx: Ctx, t: number) {
  ctx.fillStyle = "#e8eefc";
  for (let x = 0; x < W; x += 22) {
    ctx.beginPath();
    ctx.ellipse(x + 8, H - GROUND + 1, 13, 4, 0, Math.PI, 0);
    ctx.fill();
  }
  const r = rng(7);
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 28; i++) {
    const fx = r() * W;
    const fy = r() * (H - GROUND);
    const sp = 8 + r() * 14;
    const x = (fx + Math.sin(t * 0.8 + i) * 6 + W) % W;
    const y = (fy + t * sp) % (H - GROUND);
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + r() * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}
