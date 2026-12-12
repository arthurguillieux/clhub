// Saute-nuages en mode Noël: an elf hops between snow clouds under a night sky with string lights.
// The sky and every cloud are painted once into sprites; only the elf, the items and the snowfall move.
import { H, HALF, W, type Cloud, type Run } from "@/modules/arcade/domain/saute-nuages";

type Ctx = CanvasRenderingContext2D;

function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const puff = (c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient) => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};

/** A cloud's body: three layers of puffs, a glow, a lit crest. */
function body(c: Ctx, x: number, y: number, w: number, r: () => number, p: { glow: string; under: string; mid: string; top: [string, string]; crest: string }) {
  const n = Math.max(3, Math.round(w / 16));
  const at = (i: number) => x - w / 2 + 8 + (i * (w - 16)) / (n - 1);
  c.save();
  c.shadowColor = p.glow;
  c.shadowBlur = 10;
  for (let i = 0; i < n; i++) puff(c, at(i), y + 7, 8 + r() * 2, p.under);
  c.restore();
  for (let i = 0; i < n; i++) puff(c, at(i), y + 5, 8.5 + r() * 2, p.mid);
  const g = c.createLinearGradient(0, y - 8, 0, y + 6);
  g.addColorStop(0, p.top[0]);
  g.addColorStop(1, p.top[1]);
  for (let i = 0; i < n; i++) puff(c, at(i), y + 1 - (i % 2 ? 2 : 0), 9 + r() * 2, g);
  c.fillStyle = p.crest;
  c.beginPath();
  c.ellipse(x, y - 5, Math.max(4, w / 2 - 8), 3.4, 0, 0, Math.PI * 2);
  c.fill();
}

const PAD = 16;
const ORIGIN = 52; // the cloud's surface, from the top of its sprite
const SPRITE_H = 78;

function paintCloud(c: Ctx, kind: Cloud["kind"], w: number, variant: number) {
  const x = w / 2 + PAD;
  const y = ORIGIN;
  const r = rng(w * 7 + variant * 131 + kind.length);
  if (kind === "fragile") {
    c.save();
    c.globalAlpha = 0.62;
    body(c, x, y, w, r, { glow: "transparent", under: "#9aa0b8", mid: "#9aa0b8", top: ["#d6d9e8", "#d6d9e8"], crest: "#e9ebf5" });
    c.restore();
    c.strokeStyle = "#3b3f58";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - 4, y - 8);
    c.lineTo(x - 1, y - 2);
    c.lineTo(x - 6, y + 3);
    c.lineTo(x - 3, y + 9);
    c.stroke();
    c.beginPath();
    c.moveTo(x + 9, y - 7);
    c.lineTo(x + 6, y);
    c.lineTo(x + 10, y + 6);
    c.stroke();
    c.fillStyle = "rgba(214,217,232,.55)";
    for (let i = 0; i < 4; i++) c.fillRect(x - w / 2 + 8 + r() * (w - 16), y + 12 + r() * 5, 2, 2);
    return;
  }
  if (kind === "moving") {
    body(c, x, y, w, r, { glow: "#c04dff", under: "#5a3a9a", mid: "#5a3a9a", top: ["#a77be0", "#a77be0"], crest: "#d9bdf7" });
    c.fillStyle = "#1f6338";
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      c.moveTo(x + k * 14 - 6, y - 6);
      c.lineTo(x + k * 14, y - 15);
      c.lineTo(x + k * 14 + 6, y - 6);
      c.fill();
    }
    puff(c, x - 12, y - 8, 2.4, "#e0243a");
    puff(c, x + 13, y - 9, 2.4, "#e0243a");
    c.fillStyle = "#2a1650";
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + s * 4, y + 3);
      c.lineTo(x + s * 11, y + 7);
      c.lineTo(x + s * 4, y + 11);
      c.fill();
    }
    return;
  }
  body(c, x, y, w, r, { glow: "#29e0ff", under: "#6fa8d6", mid: "#a9d2f2", top: ["#ffffff", "#dcecfa"], crest: "rgba(255,255,255,.95)" });
  if (kind === "spring") {
    // a gift box on a golden spring
    c.save();
    c.shadowColor = "#ffcc29";
    c.shadowBlur = 8;
    c.strokeStyle = "#ffcc29";
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - 6, y - 6);
    for (let k = 0; k < 3; k++) {
      c.lineTo(x + 6, y - 8 - k * 4);
      c.lineTo(x - 6, y - 10 - k * 4);
    }
    c.stroke();
    c.restore();
    c.fillStyle = "#c0182b";
    c.fillRect(x - 11, y - 34, 22, 15);
    c.fillStyle = "#8f0f22";
    c.fillRect(x - 11, y - 22, 22, 3);
    c.fillStyle = "#ffe08a";
    c.fillRect(x - 2, y - 34, 4, 15);
    c.fillRect(x - 11, y - 28, 22, 3.2);
    c.strokeStyle = "#ffe08a";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x - 4.5, y - 37, 4.5, 3, -0.4, 0, Math.PI * 2);
    c.ellipse(x + 4.5, y - 37, 4.5, 3, 0.4, 0, Math.PI * 2);
    c.stroke();
  }
}

/**
 * The clouds shrink as the hopper climbs, so there were up to a few hundred sprite sizes, each a canvas of its own:
 * a graphics card only keeps so many accelerated canvases alive, and past that the picture turned to garbage
 * (Brave, after ten seconds of climbing). So: widths in steps of 4 px (a handful of sizes), and each sprite becomes
 * an ImageBitmap as soon as it is painted, the canvas being let go.
 */
const clouds = new Map<string, CanvasImageSource>();
function cloudSprite(cl: Cloud): CanvasImageSource {
  const w = Math.max(44, Math.round(cl.w / 4) * 4);
  const variant = Math.abs(Math.floor(cl.x * 3 + cl.y)) % 3;
  const key = `${cl.kind}-${w}-${variant}`;
  let sprite = clouds.get(key);
  if (!sprite) {
    const cv = document.createElement("canvas");
    cv.width = w + PAD * 2;
    cv.height = SPRITE_H;
    paintCloud(cv.getContext("2d")!, cl.kind, w, variant);
    clouds.set(key, cv);
    // The canvas serves until the bitmap is ready, then goes.
    if (typeof createImageBitmap === "function") void createImageBitmap(cv).then((bmp) => clouds.set(key, bmp), () => undefined);
    sprite = cv;
  }
  return sprite;
}

function bulb(c: Ctx, x: number, y: number, hue: string) {
  const g = c.createRadialGradient(x, y + 6, 1, x, y + 6, 15);
  g.addColorStop(0, "rgba(255,205,90,.35)");
  g.addColorStop(1, "rgba(255,205,90,0)");
  c.fillStyle = g;
  c.fillRect(x - 16, y - 6, 32, 36);
  c.fillStyle = "#1d3b2a";
  c.beginPath();
  c.roundRect(x - 2.4, y - 1, 4.8, 5.5, 1);
  c.fill();
  const b = c.createRadialGradient(x - 1, y + 8, 0.5, x, y + 9, 7);
  b.addColorStop(0, "#fffbe2");
  b.addColorStop(0.4, hue);
  b.addColorStop(1, "#d98a14");
  c.fillStyle = b;
  c.beginPath();
  c.ellipse(x, y + 9, 3.6, 5.6, 0, 0, Math.PI * 2);
  c.fill();
}

let sky: HTMLCanvasElement | null = null;
function skySprite(): HTMLCanvasElement {
  if (sky) return sky;
  sky = document.createElement("canvas");
  sky.width = W;
  sky.height = H;
  const c = sky.getContext("2d")!;
  const r = rng(5);
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#070a1f");
  g.addColorStop(0.55, "#101640");
  g.addColorStop(1, "#27215a");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) puff(c, i * 48 - 10, H - 10 + Math.sin(i) * 6, 46, "rgba(80,70,150,.30)");
  for (let i = 0; i < 7; i++) puff(c, i * 62 + 10, H - 34 + Math.cos(i * 1.3) * 8, 34, "rgba(120,100,190,.22)");
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(255,255,255,${0.2 + 0.7 * r()})`;
    c.beginPath();
    c.arc(r() * W, r() * H * 0.8, 0.4 + r() * 1.4, 0, Math.PI * 2);
    c.fill();
  }
  c.save();
  c.shadowColor = "#fff3c4";
  c.shadowBlur = 26;
  puff(c, W - 62, 70, 24, "#fff3c4");
  c.restore();
  puff(c, W - 52, 64, 21, "#0a0e2a");
  // string lights across the top
  for (const [x0, x1] of [
    [-4, 190],
    [190, 364],
  ] as const) {
    c.strokeStyle = "#16241c";
    c.lineWidth = 1.3;
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const px = x0 + t * (x1 - x0);
      const py = 34 + 14 * Math.sin(Math.PI * t);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      bulb(c, x0 + t * (x1 - x0), 34 + 14 * Math.sin(Math.PI * t), ["#ffd45c", "#ffcf4a", "#ffdd75"][i % 3]!);
    }
  }
  return sky;
}

function star(c: Ctx, x: number, y: number) {
  c.save();
  c.shadowColor = "#ffcc29";
  c.shadowBlur = 10;
  c.fillStyle = "#ffcc29";
  c.beginPath();
  for (let k = 0; k < 10; k++) {
    const rad = k % 2 ? 5 : 11;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
  puff(c, x - 1.5, y - 2, 2, "#fff6c2");
  c.restore();
}

function storm(c: Ctx, x: number, y: number) {
  c.save();
  c.shadowColor = "#c04dff";
  c.shadowBlur = 12;
  c.fillStyle = "#3a2a6a";
  c.beginPath();
  c.ellipse(x, y, 28, 14, 0, 0, Math.PI * 2);
  c.ellipse(x - 14, y + 4, 14, 10, 0, 0, Math.PI * 2);
  c.ellipse(x + 14, y + 4, 14, 10, 0, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = "#1a0f3a";
  c.beginPath();
  c.ellipse(x, y + 6, 26, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#ffcc29";
  c.beginPath();
  c.moveTo(x + 2, y + 6);
  c.lineTo(x - 5, y + 18);
  c.lineTo(x, y + 18);
  c.lineTo(x - 3, y + 28);
  c.lineTo(x + 8, y + 14);
  c.lineTo(x + 2, y + 14);
  c.fill();
  c.fillStyle = "#fff";
  c.fillRect(x - 10, y - 4, 4, 5);
  c.fillRect(x + 4, y - 4, 4, 5);
  c.fillStyle = "#05050a";
  c.fillRect(x - 9, y - 2, 2, 3);
  c.fillRect(x + 5, y - 2, 2, 3);
  c.restore();
}

/** The elf. (x, y) is the middle of its feet. `look`: -1 rising, 1 falling; `wings`: how high the arms are. Faces right; `facing` -1 flips it. */
function elf(c: Ctx, x: number, y: number, o: { sx: number; sy: number; look: number; wings: number; prop: boolean; t: number; facing: number }) {
  c.save();
  c.translate(x, y);
  c.scale(o.facing * o.sx, o.sy);
  c.lineCap = "round";
  c.lineJoin = "round";
  const outline = "#173d24";
  // legs in striped stockings: tucked when rising, spread when falling
  const spread = o.look > 0 ? 4 : 0;
  const tuck = o.look < 0 ? -3 : 0;
  for (const s of [-1, 1]) {
    const fx = s * (3 + spread);
    const fy = -2 + tuck;
    c.lineWidth = 4.4;
    c.strokeStyle = "#e8e8f4";
    c.beginPath();
    c.moveTo(s * 3, -11);
    c.lineTo(fx, fy);
    c.stroke();
    c.strokeStyle = "#d62839";
    c.setLineDash([3, 3]);
    c.beginPath();
    c.moveTo(s * 3, -11);
    c.lineTo(fx, fy);
    c.stroke();
    c.setLineDash([]);
    // a curled shoe with a little bell
    c.fillStyle = "#1f8a4d";
    c.strokeStyle = outline;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(fx - 3.4, fy - 1);
    c.lineTo(fx + 3.4, fy - 1);
    c.quadraticCurveTo(fx + 9, fy + 0.5, fx + 9, fy - 5);
    c.quadraticCurveTo(fx + 6, fy + 3, fx + 3, fy + 2.4);
    c.lineTo(fx - 3.4, fy + 2.4);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = "#ffcc29";
    c.beginPath();
    c.arc(fx + 9, fy - 5.6, 1.7, 0, Math.PI * 2);
    c.fill();
  }
  // arms
  const a = o.wings * 1.6 - 0.35;
  for (const s of [-1, 1]) {
    const sx = s * 8;
    const hx = sx + s * Math.cos(a) * 11;
    const hy = -24 - Math.sin(a) * 11;
    c.strokeStyle = "#1f8a4d";
    c.lineWidth = 4.6;
    c.beginPath();
    c.moveTo(sx, -24);
    c.lineTo(hx, hy);
    c.stroke();
    c.fillStyle = "#f3c9a0";
    c.beginPath();
    c.arc(hx, hy, 2.9, 0, Math.PI * 2);
    c.fill();
  }
  // tunic with a fur hem and a gold belt
  c.fillStyle = "#26a65b";
  c.strokeStyle = outline;
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(-7, -27);
  c.lineTo(7, -27);
  c.lineTo(10, -10);
  c.lineTo(-10, -10);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#fff";
  c.beginPath();
  c.roundRect(-11, -12, 22, 4.2, 2.1);
  c.fill();
  c.fillStyle = "#6b3a1e";
  c.fillRect(-8.6, -19.5, 17.2, 3.2);
  c.fillStyle = "#ffcc29";
  c.fillRect(-2.4, -20, 4.8, 4.2);
  // head, big pointy ears, face
  c.fillStyle = "#f3c9a0";
  c.strokeStyle = "#8a5a34";
  c.lineWidth = 1;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 5.6, -33);
    c.lineTo(s * 13, -39);
    c.lineTo(s * 7.6, -28.5);
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.arc(0, -32, 7.4, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "rgba(235,110,110,.5)";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 4.6, -29.4, 1.7, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#fff";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 2.9, -33, 1.9, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#111";
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 2.9 + 0.3, -33 + o.look * 0.7, 1, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = "#8a3a2a";
  c.lineWidth = 1.1;
  c.beginPath();
  c.arc(0, -29.4, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  // the red floppy hat, tip bent back with a pompom, white band
  c.fillStyle = "#d62839";
  c.strokeStyle = "#7f1220";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-7.4, -35);
  c.quadraticCurveTo(-6, -48, -15, -52);
  c.quadraticCurveTo(-1, -55, 7.4, -35);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#fff";
  c.beginPath();
  c.roundRect(-8.4, -37, 16.8, 4.4, 2.2);
  c.fill();
  c.beginPath();
  c.arc(-15.5, -51.5, 3, 0, Math.PI * 2);
  c.fill();
  if (o.prop) {
    c.fillStyle = "#ff3ec9";
    c.fillRect(-2, -61, 14, 3.4);
    c.fillRect(3.4, -66, 3, 6);
    c.fillRect(-4 + Math.sin(o.t * 40) * 3, -68, 22 - Math.abs(Math.sin(o.t * 40)) * 6, 2.5);
  }
  c.restore();
}

/** `squash`: 0 to 1, how much it was just flattened by a landing; `facing`: 1 right, -1 left; `t`: seconds. */
export function drawScene(ctx: Ctx, r: Run, fx: { squash: number; facing: number; t: number }) {
  ctx.shadowBlur = 0;
  ctx.drawImage(skySprite(), 0, 0);
  // the snowfall, drifting; it moves with the camera a little so the climb feels real
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 40; i++) {
    const a = (i * 97.13) % W;
    const b = (i * 53.7) % H;
    const x = (a + Math.sin(fx.t * 0.7 + i) * 8 + W) % W;
    const y = (b + fx.t * (10 + (i % 5) * 4) + r.cam * 0.08) % H;
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const sy = (y: number) => H - (y - r.cam);
  for (const c of r.clouds) {
    const sprite = cloudSprite(c);
    const sw = Number((sprite as { width: number }).width);
    ctx.drawImage(sprite, c.x - sw / 2, sy(c.y) - ORIGIN + 3);
  }
  for (const it of r.items) {
    const x = it.x;
    const y = sy(it.y);
    if (it.kind === "star") star(ctx, x, y);
    else {
      ctx.shadowColor = "#ff3ec9";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#ff3ec9";
      ctx.fillRect(x - 11, y - 8, 22, 6);
      ctx.fillRect(x - 1.5, y - 14, 3, 6);
      ctx.fillRect(x - 12 + Math.sin(fx.t * 25) * 4, y - 16, 24 - Math.abs(Math.sin(fx.t * 25)) * 8, 2.5);
      ctx.shadowBlur = 0;
    }
  }
  for (const st of r.storms) storm(ctx, st.x, sy(st.y));
  // The elf, drawn again on the other side when it wraps.
  const py = sy(r.y);
  const stretch = Math.max(-0.12, Math.min(0.16, r.vy / 5500));
  const sq = fx.squash;
  const pose = { sx: 1 - stretch * 0.7 + sq * 0.22, sy: 1 + stretch - sq * 0.24, look: r.vy > 0 ? -1 : 1, wings: r.vy > 0 ? 0.8 : r.vy < -300 ? -0.2 : 0.3, prop: r.boost > 0, t: fx.t, facing: fx.facing };
  for (const px of [r.x, r.x - W - HALF * 2, r.x + W + HALF * 2]) {
    if (px < -HALF - 20 || px > W + HALF + 20) continue;
    elf(ctx, px, py, pose);
  }
}
