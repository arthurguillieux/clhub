// Le Cube: the neon 3D drawing. Every sticker is a small quad in space, turned by the view and, for the layer that is
// being turned, by the turn under way; the quads facing us are painted far to near.
import { turnOf, inLayer, type Color, type Cube, type Face, type Move, type Sticker, type Vec } from "@/modules/arcade/domain/cube";

export const NEON: Record<Color, string> = { W: "#e8e8f4", Y: "#ffcc29", R: "#ff3e5e", O: "#ff8a29", G: "#39ffb0", B: "#29a0ff" };

type Ctx = CanvasRenderingContext2D;

/** Turns a vector by an angle around an axis (right-hand rule). */
function spin(v: Vec, axis: 0 | 1 | 2, a: number): Vec {
  const [x, y, z] = v;
  const c = Math.cos(a);
  const s = Math.sin(a);
  if (axis === 0) return [x, y * c - z * s, y * s + z * c];
  if (axis === 1) return [x * c + z * s, y, -x * s + z * c];
  return [x * c - y * s, x * s + y * c, z];
}

export interface Turning {
  move: Move;
  /** 0 to 1. */
  progress: number;
}

export interface View {
  /** Around the vertical axis, then tilted: radians. */
  ay: number;
  ax: number;
}

const tangents = (n: Vec): [Vec, Vec] => (n[0] ? [[0, 1, 0], [0, 0, 1]] : n[1] ? [[1, 0, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0]]);

export function drawCube(ctx: Ctx, cube: Cube, view: View, turning: Turning | null, lit: ((s: Sticker) => boolean) | null, glow: number) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  const S = Math.min(W, H) / 6.3;
  const project = (v: Vec): Vec => {
    const [x, y, z] = v;
    const x1 = x * Math.cos(view.ay) + z * Math.sin(view.ay);
    const z1 = -x * Math.sin(view.ay) + z * Math.cos(view.ay);
    const y1 = y * Math.cos(view.ax) - z1 * Math.sin(view.ax);
    const z2 = y * Math.sin(view.ax) + z1 * Math.cos(view.ax);
    return [W / 2 + x1 * S, H / 2 - y1 * S, z2];
  };
  let angle = 0;
  let layerFace: Face | null = null;
  let axis: 0 | 1 | 2 = 0;
  if (turning) {
    const t = turnOf(turning.move.face);
    axis = t.axis;
    angle = t.cw * turning.move.turns * (Math.PI / 2) * turning.progress;
    layerFace = turning.move.face;
  }
  const quad = (c: Vec, t1: Vec, t2: Vec, k: number, moving: boolean) =>
    ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => {
      const p: Vec = [c[0] + (t1[0] * a + t2[0] * b) * k, c[1] + (t1[1] * a + t2[1] * b) * k, c[2] + (t1[2] * a + t2[2] * b) * k];
      return project(moving ? spin(p, axis, angle) : p);
    });
  const origin = project([0, 0, 0])[2];
  const items: { s: Sticker; face: Vec[]; body: Vec[]; depth: number }[] = [];
  for (const s of cube) {
    const moving = layerFace !== null && inLayer(s, layerFace);
    const n = moving ? spin(s.n, axis, angle) : s.n;
    if (project(n)[2] - origin <= 0.001) continue;
    const [t1, t2] = tangents(s.n);
    const c: Vec = [s.p[0] + s.n[0] * 0.5, s.p[1] + s.n[1] * 0.5, s.p[2] + s.n[2] * 0.5];
    const face = quad(c, t1, t2, 0.44, moving);
    items.push({ s, face, body: quad(c, t1, t2, 0.5, moving), depth: face.reduce((a, p) => a + p[2], 0) / 4 });
  }
  items.sort((a, b) => a.depth - b.depth);
  const path = (pts: Vec[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  };
  for (const it of items) {
    ctx.fillStyle = "#0a0a14";
    path(it.body);
    ctx.fill();
    const on = lit ? lit(it.s) : true;
    ctx.save();
    ctx.shadowColor = on ? NEON[it.s.c] : "transparent";
    ctx.shadowBlur = on ? glow * (lit ? 2.2 : 1) : 0;
    ctx.fillStyle = on ? NEON[it.s.c] : "#1a1a2c";
    ctx.globalAlpha = on ? 1 : 0.55;
    path(it.face);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = on ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.08)";
    ctx.lineWidth = Math.max(1, S / 40);
    path(it.face);
    ctx.stroke();
  }
}
