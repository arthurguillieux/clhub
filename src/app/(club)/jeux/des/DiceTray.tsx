"use client";

import { useEffect, useRef } from "react";
import {
  add,
  cross,
  dot,
  faceText,
  normalize,
  rotate,
  scale,
  shapeOf,
  solid,
  sub,
  type DieKind,
  type DieState,
  type Hit,
  type Tray,
  type Vec,
} from "@/modules/jeux/domain/dice3d";

export interface DiceColor {
  name: string;
  body: string;
  ink: string;
  /** The single pip of a d6, red on the classic ivory dice. */
  ace?: string;
}

/** The dice sets: classic ivory, red, the club's night with neon numbers, amethyst. */
export const DICE_COLORS = {
  ivoire: { name: "Ivoire", body: "#efe6d2", ink: "#1f1c24", ace: "#c22a30" },
  rouge: { name: "Rouge", body: "#b3202d", ink: "#f8eedb" },
  nuit: { name: "Nuit", body: "#262633", ink: "#39ffb0" },
  amethyste: { name: "Améthyste", body: "#5e2d94", ink: "#f5ecff" },
} satisfies Record<string, DiceColor>;
export type DiceColorId = keyof typeof DICE_COLORS;

export interface TrayScene {
  /** Bumped for every new throw or layout: starts the playback again. */
  key: number;
  dice: { kind: DieKind; labels: number[] }[];
  frames: DieState[][];
  hits: Hit[];
  animate: boolean;
  /** A glow under a die once still: a natural 20. */
  glow: boolean[];
}

const RIM = 0.55; // the tray's padded edge, in tray units
const RIM_HEIGHT = 0.9;
const LIGHT = normalize([-0.45, -0.4, 0.8]);
const FPS = 60;

// ── Sound: a little hard plastic on felt and wood, made up on the spot (no file) ──────────────────

let audio: AudioContext | null = null;
let noise: AudioBuffer | null = null;
/** Called from the click that throws: browsers only let a page make sound after a gesture. */
export function primeDiceSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    if (!noise) {
      noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.15), audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    }
  } catch {
    audio = null;
  }
}
function clack(hit: Hit) {
  if (!audio || !noise || audio.state !== "running") return;
  const t = audio.currentTime + 0.005;
  const src = audio.createBufferSource();
  src.buffer = noise;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  const die = hit.kind === "die";
  filter.frequency.value = die ? 2600 + Math.random() * 1800 : hit.kind === "wall" ? 900 + Math.random() * 300 : 500 + Math.random() * 200;
  filter.Q.value = die ? 7 : 1.6;
  const gain = audio.createGain();
  const loud = Math.min(1, hit.strength / (die ? 10 : 14)) * (die ? 0.9 : hit.kind === "wall" ? 0.55 : 0.4);
  gain.gain.setValueAtTime(loud, t);
  gain.gain.exponentialRampToValueAtTime(0.0008, t + (die ? 0.05 : 0.09));
  src.connect(filter).connect(gain).connect(audio.destination);
  src.start(t);
  src.stop(t + 0.12);
}

// ── Drawing ─────────────────────────────────────────────────────────────────────────────────────

const hex = (c: string): Vec => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const rgb = (c: Vec, a = 1) => `rgba(${Math.round(Math.min(255, Math.max(0, c[0])))},${Math.round(Math.min(255, Math.max(0, c[1])))},${Math.round(Math.min(255, Math.max(0, c[2])))},${a})`;
const mix = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

interface Camera {
  eye: Vec;
  project: (p: Vec) => [number, number];
  /** Pixels per tray unit at that point. */
  pxAt: (p: Vec) => number;
  depth: (p: Vec) => number;
}

/** A camera above the near edge, looking down at the tray, fitted to the canvas. */
function camera(tray: Tray, width: number, height: number): Camera {
  const eye: Vec = [0, -tray.h * 0.62, 15];
  const target: Vec = [0, tray.h * 0.05, 0];
  const fwd = normalize(sub(target, eye));
  const right = normalize(cross(fwd, [0, 0, 1]));
  const up = cross(right, fwd);
  const raw = (p: Vec): Vec => {
    const d = sub(p, eye);
    const z = dot(d, fwd);
    return [dot(d, right) / z, dot(d, up) / z, z];
  };
  const corners: Vec[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [0, RIM_HEIGHT]) corners.push(raw([x * (tray.w / 2 + RIM), y * (tray.h / 2 + RIM), z]));
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const f = Math.min((width * 0.98) / (Math.max(...xs) - Math.min(...xs)), (height * 0.97) / (Math.max(...ys) - Math.min(...ys)));
  const cx = width / 2 - (f * (Math.max(...xs) + Math.min(...xs))) / 2;
  const cy = height / 2 + (f * (Math.max(...ys) + Math.min(...ys))) / 2;
  return {
    eye,
    project: (p) => {
      const r = raw(p);
      return [cx + f * r[0], cy - f * r[1]];
    },
    pxAt: (p) => f / raw(p)[2],
    depth: (p) => raw(p)[2],
  };
}

let feltPattern: HTMLCanvasElement | null = null;
/** The felt's grain: fine speckles, made once. */
function felt(): HTMLCanvasElement {
  if (feltPattern) return feltPattern;
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const g = c.getContext("2d")!;
  const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random();
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
    img.data[i + 3] = Math.floor(Math.abs(v - 0.5) * 34);
  }
  g.putImageData(img, 0, 0);
  return (feltPattern = c);
}

function quad(ctx: CanvasRenderingContext2D, cam: Camera, pts: Vec[]) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = cam.project(p);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  });
  ctx.closePath();
}

function drawTray(ctx: CanvasRenderingContext2D, cam: Camera, tray: Tray, part: "back" | "front") {
  const [w, h] = [tray.w / 2, tray.h / 2];
  const [W, H] = [w + RIM, h + RIM];
  const top = RIM_HEIGHT;
  if (part === "back") {
    // The tray's shadow on the table, then the felt, the inner walls, the far and side edges.
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = cam.pxAt([0, 0, 0]) * 0.8;
    ctx.shadowOffsetY = cam.pxAt([0, 0, 0]) * 0.25;
    quad(ctx, cam, [
      [-W, -H, 0],
      [W, -H, 0],
      [W, H, 0],
      [-W, H, 0],
    ]);
    ctx.fillStyle = "#121117";
    ctx.fill();
    ctx.restore();

    quad(ctx, cam, [
      [-w, -h, 0],
      [w, -h, 0],
      [w, h, 0],
      [-w, h, 0],
    ]);
    const [cx, cy] = cam.project([-w * 0.25, h * 0.1, 0]);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, cam.pxAt([0, 0, 0]) * tray.w * 0.75);
    glow.addColorStop(0, "#1d4a39");
    glow.addColorStop(1, "#0c2219");
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = ctx.createPattern(felt(), "repeat")!;
    ctx.fill();
    ctx.restore();

    const wall = (pts: Vec[], shade: string) => {
      quad(ctx, cam, pts);
      ctx.fillStyle = shade;
      ctx.fill();
    };
    wall(
      [
        [-w, h, 0],
        [w, h, 0],
        [w, h, top],
        [-w, h, top],
      ],
      "#0a1d15",
    );
    wall(
      [
        [-w, -h, 0],
        [-w, h, 0],
        [-w, h, top],
        [-w, -h, top],
      ],
      "#0e271d",
    );
    wall(
      [
        [w, -h, 0],
        [w, h, 0],
        [w, h, top],
        [w, -h, top],
      ],
      "#081812",
    );
    const edge = (pts: Vec[], shade: string) => {
      quad(ctx, cam, pts);
      ctx.fillStyle = shade;
      ctx.fill();
    };
    edge(
      [
        [-W, h, top],
        [W, h, top],
        [W, H, top],
        [-W, H, top],
      ],
      "#24222c",
    );
    edge(
      [
        [-W, -H, top],
        [-w, -h, top],
        [-w, h, top],
        [-W, H, top],
      ],
      "#2b2934",
    );
    edge(
      [
        [W, -H, top],
        [w, -h, top],
        [w, h, top],
        [W, H, top],
      ],
      "#1f1d26",
    );
  } else {
    // The near edge, over the dice that roll against it, and its face towards us.
    quad(ctx, cam, [
      [-W, -H, top],
      [W, -H, top],
      [w, -h, top],
      [-w, -h, top],
    ]);
    ctx.fillStyle = "#302e3a";
    ctx.fill();
    quad(ctx, cam, [
      [-W, -H, 0],
      [W, -H, 0],
      [W, -H, top],
      [-W, -H, top],
    ]);
    ctx.fillStyle = "#1a1920";
    ctx.fill();
    // A thin light along the inner rim, like stitching catching the light.
    ctx.beginPath();
    const rim: Vec[] = [
      [-w, -h, top],
      [w, -h, top],
      [w, h, top],
      [-w, h, top],
    ];
    rim.forEach((p, i) => {
      const [x, y] = cam.project(p);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** Sets the canvas so that one unit along `right` and `down` (a hundredth of a tray unit) lies on the face at `c`. */
function onFace(ctx: CanvasRenderingContext2D, cam: Camera, c: Vec, right: Vec, up: Vec, dpr: number) {
  const [x0, y0] = cam.project(c);
  const [xr, yr] = cam.project(add(c, scale(right, 0.01)));
  const [xu, yu] = cam.project(add(c, scale(up, 0.01)));
  ctx.setTransform(dpr * (xr - x0), dpr * (yr - y0), dpr * (x0 - xu), dpr * (y0 - yu), dpr * x0, dpr * y0);
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

function drawDie(ctx: CanvasRenderingContext2D, cam: Camera, die: TrayScene["dice"][number], st: DieState, color: DiceColor, font: string, dpr: number) {
  const s = solid(shapeOf(die.kind));
  const world = s.vertices.map((v) => add(st.p, rotate(st.q, v)));
  const screen = world.map((p) => cam.project(p));
  const body = hex(color.body);
  const ink = hex(color.ink);
  const px = cam.pxAt(st.p);

  s.faces.forEach((f, fi) => {
    const n = rotate(st.q, f.normal);
    const c = add(st.p, rotate(st.q, f.center));
    const view = normalize(sub(cam.eye, c));
    if (dot(n, view) <= 0.02) return;
    const lambert = Math.max(0, dot(n, LIGHT));
    const reflect = sub(scale(n, 2 * dot(n, LIGHT)), LIGHT);
    const spec = Math.max(0, dot(reflect, view)) ** 28;
    const shade = 0.4 + 0.66 * lambert;
    const tone = mix(scale(body, shade), [255, 255, 255], spec * 0.45);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    f.idx.forEach((i, k) => (k ? ctx.lineTo(screen[i]![0], screen[i]![1]) : ctx.moveTo(screen[i]![0], screen[i]![1])));
    ctx.closePath();
    ctx.fillStyle = rgb(tone);
    ctx.fill();
    // Rounded edges: the face's own colour drawn round its outline with round joins.
    ctx.lineJoin = "round";
    ctx.lineWidth = px * 0.09;
    ctx.strokeStyle = rgb(tone);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.6, px * 0.012);
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + 0.12 * lambert})`;
    ctx.stroke();

    // The printing: a little darker in the shade, never lost in it.
    const inkTone = rgb(mix(ink, scale(ink, shade), 0.5), 0.95);
    const up = rotate(st.q, f.up);
    const right = cross(up, n);
    if (s.shape === "d6") {
      // A face's `up` points at a corner; the pips line up with the edges, so turn the grid by 45°.
      onFace(ctx, cam, c, normalize(sub(right, up)), normalize(add(up, right)), dpr);
      const value = die.labels[fi]!;
      const o = f.inradius * 100 * 0.52;
      const r = f.inradius * 100 * (value === 1 ? 0.25 : 0.17);
      ctx.fillStyle = value === 1 && color.ace ? rgb(mix(hex(color.ace), scale(hex(color.ace), shade), 0.5)) : inkTone;
      for (const [x, y] of PIPS[value] ?? []) {
        ctx.beginPath();
        ctx.arc(x * o, y * o, r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (s.shape === "d4") {
      // A d4 reads at its top corner: each face carries the corners' numbers, pointing at them.
      for (const vi of f.idx) {
        const toward = normalize(sub(world[vi]!, c));
        onFace(ctx, cam, add(c, scale(sub(world[vi]!, c), 0.5)), cross(toward, n), toward, dpr);
        ctx.fillStyle = inkTone;
        ctx.font = `800 ${f.inradius * 100 * 0.72}px ${font}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(die.labels[vi]), 0, 0);
      }
      return;
    }
    onFace(ctx, cam, c, right, up, dpr);
    const text = faceText(die.kind, die.labels[fi]!);
    const size = f.inradius * 100 * (s.shape === "d20" || s.shape === "d8" ? 1.02 : 0.92) * (text.length > 1 ? 0.8 : 1);
    ctx.fillStyle = inkTone;
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, size * 0.04);
    // 6 and 9 are underlined, as on real dice.
    if (text === "6" || text === "9") ctx.fillRect(-size * 0.22, size * 0.42, size * 0.44, size * 0.08);
  });
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawShadow(ctx: CanvasRenderingContext2D, cam: Camera, kind: DieKind, st: DieState) {
  const s = solid(shapeOf(kind));
  const lift = Math.max(0, st.p[2] - s.bump * 0.8);
  const g: Vec = [st.p[0] - (LIGHT[0] / LIGHT[2]) * st.p[2], st.p[1] - (LIGHT[1] / LIGHT[2]) * st.p[2], 0];
  const [x, y] = cam.project(g);
  const r = cam.pxAt(g) * s.radius * (1.05 + lift * 0.18);
  const [, yb] = cam.project(add(g, [0, s.radius, 0]));
  const squash = Math.max(0.4, Math.min(1, Math.abs(yb - y) / (cam.pxAt(g) * s.radius)));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, squash);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  const alpha = Math.max(0.12, 0.55 - lift * 0.1);
  grad.addColorStop(0, `rgba(0,0,0,${alpha})`);
  grad.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.55})`);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGlow(ctx: CanvasRenderingContext2D, cam: Camera, st: DieState, radius: number) {
  const [x, y] = cam.project([st.p[0], st.p[1], 0]);
  const r = cam.pxAt(st.p) * radius * 2.2;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, "rgba(255,62,201,0.55)");
  grad.addColorStop(1, "rgba(255,62,201,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * The dice tray: a felt tray seen from above its near edge, the dice lit from the upper left, their
 * shadows on the felt, their numbers printed on their faces. Plays a throw computed beforehand
 * (`simulate`) at 60 frames a second, with the clack of the dice when the sound is on.
 */
export function DiceTray({
  scene,
  tray,
  color,
  sound,
  label,
  onSettled,
}: {
  scene: TrayScene;
  tray: Tray;
  color: DiceColor;
  sound: boolean;
  label: string;
  onSettled: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef(0);
  const settledRef = useRef(onSettled);
  const soundRef = useRef(sound);
  useEffect(() => {
    settledRef.current = onSettled;
    soundRef.current = sound;
  });

  // Everything the drawing needs, kept current for the animation loop and the resize observer.
  const drawRef = useRef<(frame: number) => void>(() => undefined);
  useEffect(() => {
    drawRef.current = (frame: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const cam = camera(tray, width, height);
      const font = getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage").trim() || "sans-serif";
      const states = scene.frames[Math.min(frame, scene.frames.length - 1)] ?? [];
      const last = frame >= scene.frames.length - 1;

      drawTray(ctx, cam, tray, "back");
      scene.dice.forEach((d, i) => states[i] && drawShadow(ctx, cam, d.kind, states[i]));
      if (last) scene.dice.forEach((d, i) => scene.glow[i] && states[i] && drawGlow(ctx, cam, states[i], solid(shapeOf(d.kind)).radius));
      const order = scene.dice.map((_, i) => i).filter((i) => states[i]);
      order.sort((a, b) => cam.depth(states[b]!.p) - cam.depth(states[a]!.p));
      for (const i of order) drawDie(ctx, cam, scene.dice[i]!, states[i]!, color, font, dpr);
      drawTray(ctx, cam, tray, "front");
    };
    drawRef.current(frameRef.current);
  }, [scene, tray, color]);

  // The playback of a new throw.
  useEffect(() => {
    const total = scene.frames.length - 1;
    if (!scene.animate || total <= 0) {
      frameRef.current = total;
      drawRef.current(total);
      if (scene.animate || total > 0) settledRef.current();
      return;
    }
    frameRef.current = 0;
    const start = performance.now();
    let played = 0;
    let raf = 0;
    const tick = (now: number) => {
      const frame = Math.min(total, Math.floor(((now - start) / 1000) * FPS));
      if (soundRef.current) {
        let n = 0;
        for (const hit of scene.hits) if (hit.frame > played && hit.frame <= frame && n++ < 3) clack(hit);
      }
      played = frame;
      frameRef.current = frame;
      drawRef.current(frame);
      if (frame < total) raf = requestAnimationFrame(tick);
      else settledRef.current();
    };
    raf = requestAnimationFrame(tick);
    // A page in the background gets no animation frames: the throw still ends on time.
    const fallback = setTimeout(() => {
      if (frameRef.current >= total) return;
      cancelAnimationFrame(raf);
      frameRef.current = total;
      drawRef.current(total);
      settledRef.current();
    }, (total / FPS) * 1000 + 500);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(fallback);
    };
  }, [scene]);

  // Sharp on any width, and again once the club's font has arrived.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => drawRef.current(frameRef.current));
    observer.observe(canvas);
    void document.fonts?.ready.then(() => drawRef.current(frameRef.current));
    return () => observer.disconnect();
  }, []);

  return <canvas ref={canvasRef} role="img" aria-label={label} className="block w-full" style={{ aspectRatio: `${tray.w + 2 * RIM} / ${(tray.h + 2 * RIM) * 0.86}` }} />;
}
