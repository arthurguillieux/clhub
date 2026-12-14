import { FIND_NAMES, ROOMS, WINGS, spotsIn, type DemoState, type Find, type Room, type Wing } from "@/modules/loups/demo/state";

/**
 * The invented station, drawn on a 1920 × 1080 canvas from the demonstration's state: every change
 * glides there by itself. Glows are doubled strokes, the aurora a few stretched sprites: no live blur,
 * so a modest projection computer keeps up.
 */
export const W = 1920;
export const H = 1080;

const ICE = "#7fd8ff";
const DIM = "#3f7c9b";
const BG = "#05080c";
const RED = "#e0262b";
const OK = "#5fe39a";
const AMBER = "#ffb84d";

type Shape = { x: number; y: number; name: string } & ({ kind: "octagon"; r: number } | { kind: "capsule" | "box"; w: number; h: number });
const PLACES: Record<Room, Shape> = {
  dome: { x: 960, y: 545, kind: "octagon", r: 128, name: "DÔME" },
  obs: { x: 960, y: 208, kind: "octagon", r: 112, name: "OBSERVATOIRE" },
  serre: { x: 430, y: 300, kind: "capsule", w: 360, h: 170, name: "SERRE" },
  meteo: { x: 1480, y: 300, kind: "box", w: 300, h: 180, name: "MÉTÉO" },
  refec: { x: 420, y: 775, kind: "box", w: 370, h: 220, name: "RÉFECTOIRE" },
  forage: { x: 960, y: 880, kind: "octagon", r: 92, name: "FORAGE" },
  garage: { x: 1490, y: 780, kind: "box", w: 390, h: 230, name: "GARAGE" },
};
const LIGHT_ORDER: Room[] = ["dome", "obs", "serre", "meteo", "refec", "forage", "garage"];

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The corridors, from the dome's wall to each room's. */
const CORRIDORS = Object.fromEntries(
  WINGS.map((k) => {
    const a = PLACES.dome as Shape & { kind: "octagon"; r: number };
    const b = PLACES[k];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const dx = (b.x - a.x) / length;
    const dy = (b.y - a.y) / length;
    const wall = b.kind === "octagon" ? b.r : Math.min(Math.abs(dx) > 1e-6 ? b.w / 2 / Math.abs(dx) : 1e9, Math.abs(dy) > 1e-6 ? b.h / 2 / Math.abs(dy) : 1e9);
    const from = a.r - 4;
    const to = length - wall + (b.kind === "capsule" ? 60 : 12);
    const middle = from + (to - from) * (k === "obs" || k === "forage" ? 0.5 : 0.55);
    return [k, { dx, dy, x0: a.x + dx * from, y0: a.y + dy * from, x1: a.x + dx * to, y1: a.y + dy * to, door: { x: a.x + dx * middle, y: a.y + dy * middle } }];
  }),
) as Record<Wing, { dx: number; dy: number; x0: number; y0: number; x1: number; y1: number; door: { x: number; y: number } }>;

/** The same snow at every start. */
const FLAKES = (() => {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 700 }, () => ({ x: next(), y: next(), z: next() ** 2, p: next() * 6.28, a: next() }));
})();

/** The sky's height on the screen, and the small canvas it's drawn on. */
const SKY = 700;
const SKY_W = 160;
const SKY_H = 110;

type Ctx = CanvasRenderingContext2D;

export class StationScene {
  private s: DemoState;
  private last = 0;
  /** When the last gesture arrived, and the power, the intruder. */
  private since = 0;
  private poweredAt = -1e9;
  private offAt = -1e9;
  private intruderAt = 0;
  private bliz = 0;
  private aurora = 0;
  private alarm = 0;
  private near = 0;
  private cam = { x: PLACES.dome.x, y: PLACES.dome.y, zoom: 2 };
  private mark = { x: PLACES.dome.x, y: PLACES.dome.y };
  private open: Record<Wing, number>;
  private windX = 0;
  private fallY = 0;
  private readonly curtains: HTMLCanvasElement[];
  private readonly small: Ctx;

  constructor(
    private readonly c: Ctx,
    private readonly font: string,
    initial: DemoState,
  ) {
    this.s = initial;
    this.open = Object.fromEntries(WINGS.map((w) => [w, initial.doors.includes(w) ? 1 : 0])) as Record<Wing, number>;
    this.curtains = [
      [50, 240, 150],
      [120, 110, 255],
      [60, 250, 170],
    ].map(([r, g, b]) => {
      const strip = document.createElement("canvas");
      strip.width = 1;
      strip.height = 256;
      const k = strip.getContext("2d")!;
      const fill = k.createLinearGradient(0, 0, 0, 256);
      fill.addColorStop(0, "rgba(150,70,255,0)");
      fill.addColorStop(0.45, `rgba(${r},${g},${b},.55)`);
      fill.addColorStop(0.85, "rgba(70,255,160,1)");
      fill.addColorStop(1, "rgba(70,255,160,0)");
      k.fillStyle = fill;
      k.fillRect(0, 0, 1, 256);
      return strip;
    });
    const small = document.createElement("canvas");
    small.width = SKY_W;
    small.height = SKY_H;
    this.small = small.getContext("2d")!;
    if (initial.near) this.near = 1;
    this.aim();
    this.cam = { ...this.target };
  }

  private target = { x: 0, y: 0, zoom: 2 };
  private aim() {
    const p = PLACES[this.s.at];
    const zoom = p.kind === "octagon" ? (p.r < 100 ? 3.4 : 2.7) : Math.min(2.7, 900 / p.w);
    this.target = { x: p.x, y: p.y, zoom };
  }

  set(state: DemoState, now: number) {
    const before = this.s;
    if (state.n === before.n) return;
    this.s = state;
    this.since = now;
    if (state.power && !before.power) this.poweredAt = now;
    if (!state.power && before.power) this.offAt = now;
    if (state.intruder && !before.intruder) this.intruderAt = now;
    this.aim();
  }

  frame(now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const { c, s } = this;
    const t = now / 1000;
    const towards = (v: number, to: number, speed: number) => v + (to - v) * (1 - Math.exp(-dt * speed));
    this.bliz = towards(this.bliz, s.weather === "blizzard" ? 1 : 0, 2.2);
    this.aurora = towards(this.aurora, s.weather === "aurore" ? 1 : 0, 1.6);
    this.alarm = towards(this.alarm, s.intruder && !s.intruder.penguin ? 1 : 0, 6);
    this.near = towards(this.near, s.near ? 1 : 0, 2.6);
    const gap = this.near < 0.05 ? 60 : 3.2;
    this.cam.x = towards(this.cam.x, this.target.x, gap);
    this.cam.y = towards(this.cam.y, this.target.y, gap);
    this.cam.zoom = towards(this.cam.zoom, this.target.zoom, gap);
    this.mark.x = towards(this.mark.x, PLACES[s.at].x, 3);
    this.mark.y = towards(this.mark.y, PLACES[s.at].y, 3);
    for (const w of WINGS) this.open[w] = towards(this.open[w], s.doors.includes(w) ? 1 : 0, 5);
    const { bliz, near } = this;
    this.windX += dt * (0.05 + bliz * 1.5);
    this.fallY += dt * (0.05 + bliz * 0.22);

    c.globalAlpha = 1;
    c.fillStyle = BG;
    c.fillRect(0, 0, W, H);
    this.ground();
    if (this.aurora > 0.01) this.sky(t);

    c.save();
    const zoom = lerp(1, this.cam.zoom, near);
    // Looking into a room: it stands a little left, the thing found shows on the right.
    c.translate(W / 2 - 150 * near + Math.sin(t * 37) * bliz * 3, H / 2 + Math.cos(t * 43) * bliz * 3);
    c.scale(zoom, zoom);
    c.translate(-lerp(W / 2, this.cam.x, near), -lerp(H / 2, this.cam.y, near));
    const color = this.alarm > 0.5 ? "#ff6b63" : ICE;
    for (const w of WINGS) this.corridor(w, this.light(w, t, now), color);
    for (const r of ROOMS) this.room(r, this.light(r, t, now), color);
    for (const w of WINGS) this.door(w);
    if (near > 0.4 && s.near) this.places(t);
    this.group(t);
    if (s.intruder) this.intruder(now, t);
    c.restore();

    this.snow(t);
    if (!s.power) this.torch(t, now);
    if (this.alarm > 0.02) {
      const g = c.createRadialGradient(960, 540, 420, 960, 540, 1150);
      g.addColorStop(0, "rgba(200,0,10,0)");
      g.addColorStop(1, `rgba(220,10,20,${(0.3 + 0.16 * Math.sin(t * 7)) * this.alarm})`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    if (s.card) this.card(s.card, smooth(0.5, 1, (now - this.since) / 1000));
    this.bands(t, now);
    if (s.banner) this.banner(s.banner.text, s.banner.tone === "ok" ? OK : s.banner.tone === "bad" ? "#ff5257" : "#e8f7ff", (now - this.since) / 1000);
  }

  /** How lit a room is: the neon tubes catch one after the other, and waver in the blizzard. */
  private light(room: Room, t: number, now: number): number {
    const i = LIGHT_ORDER.indexOf(room);
    if (!this.s.power) return 0.12 * (1 - smooth(0, 0.3, (now - this.offAt) / 1000));
    const on = (now - this.poweredAt) / 1000 - 0.2 - i * 0.45;
    if (on < 0) return 0;
    let v = smooth(0, 0.15, on);
    if (on < 0.8) v *= Math.sin(on * 70) > -0.2 ? 1 : 0.25;
    if (this.bliz > 0.05) v *= 1 - this.bliz * (Math.sin(t * 13 + i * 7) * Math.sin(t * 5.3 + i) > 0.55 ? 0.45 : 0.06);
    return lerp(v, 0.55 + 0.2 * Math.sin(t * 6), this.alarm);
  }

  private ground() {
    const { c } = this;
    c.strokeStyle = "#10212c";
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      for (let x = -20; x <= W + 20; x += 40) c.lineTo(x, 80 + i * 125 + 38 * Math.sin(x / 210 + i * 1.3) + 20 * Math.sin(x / 93 + i * 2.1));
      c.stroke();
    }
  }

  /** The aurora, drawn small and stretched: soft anyway, and light on a computer with no graphics card. */
  private sky(t: number) {
    const k = this.small;
    k.globalCompositeOperation = "source-over";
    k.globalAlpha = 1;
    k.clearRect(0, 0, SKY_W, SKY_H);
    k.globalCompositeOperation = "lighter";
    for (let b = 0; b < 3; b++)
      for (let i = 0; i < SKY_W; i++) {
        const x = (i / SKY_W) * W;
        const y = 170 + b * 150 + 70 * Math.sin(x / 260 + t * 0.7 + b * 2) + 34 * Math.sin(x / 97 - t * 1.1 + b);
        const h = 190 + 70 * Math.sin(x / 140 + t + b * 3);
        k.globalAlpha = this.aurora * (0.22 + 0.14 * Math.sin(x / 55 + t * 2.1 + b));
        k.drawImage(this.curtains[b]!, i, ((y - h) / SKY) * SKY_H, 1, ((h + 50) / SKY) * SKY_H);
      }
    this.c.drawImage(k.canvas, 0, 0, W, SKY);
  }

  /** A line with its halo: two strokes instead of a blur. */
  private glow(color: string, width: number, strength: number) {
    const { c } = this;
    const alpha = c.globalAlpha;
    c.strokeStyle = color;
    c.globalAlpha = alpha * 0.13 * strength;
    c.lineWidth = width * 5;
    c.stroke();
    c.globalAlpha = alpha * 0.2 * strength;
    c.lineWidth = width * 2.6;
    c.stroke();
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.stroke();
  }

  private outline(p: Shape) {
    const { c } = this;
    c.beginPath();
    if (p.kind === "octagon") {
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + (i * Math.PI) / 4;
        c.lineTo(p.x + Math.cos(a) * p.r * 1.06, p.y + Math.sin(a) * p.r * 1.06);
      }
      c.closePath();
    } else c.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.kind === "capsule" ? p.h / 2 : 10);
  }

  private corridor(w: Wing, light: number, color: string) {
    const { c } = this;
    const q = CORRIDORS[w];
    const v = Math.max(light * 0.8, 0.16);
    const nx = -q.dy * 23;
    const ny = q.dx * 23;
    c.globalAlpha = Math.max(0.3, v);
    c.fillStyle = this.alarm > 0.5 ? "rgba(90,20,24,.35)" : "rgba(16,44,60,.9)";
    c.beginPath();
    c.moveTo(q.x0 + nx, q.y0 + ny);
    c.lineTo(q.x1 + nx, q.y1 + ny);
    c.lineTo(q.x1 - nx, q.y1 - ny);
    c.lineTo(q.x0 - nx, q.y0 - ny);
    c.fill();
    c.strokeStyle = v > 0.2 ? color : DIM;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(q.x0 + nx, q.y0 + ny);
    c.lineTo(q.x1 + nx, q.y1 + ny);
    c.moveTo(q.x1 - nx, q.y1 - ny);
    c.lineTo(q.x0 - nx, q.y0 - ny);
    c.stroke();
    c.globalAlpha = 1;
  }

  private room(k: Room, v: number, color: string) {
    const { c } = this;
    const p = PLACES[k];
    const lit = v > 0.14;
    this.outline(p);
    c.fillStyle = BG;
    c.fill();
    c.fillStyle = this.alarm > 0.5 ? `rgba(130,20,26,${0.12 + 0.3 * v})` : `rgba(38,110,145,${0.05 + 0.34 * v})`;
    c.fill();
    c.globalAlpha = this.s.power ? 0.35 + 0.65 * v : 0.95;
    if (lit) this.glow(color, 4, v);
    else {
      c.setLineDash([7, 9]);
      c.strokeStyle = DIM;
      c.lineWidth = 4;
      c.stroke();
      c.setLineDash([]);
    }
    if (lit) {
      c.globalAlpha = 0.75 * v;
      c.strokeStyle = color;
      c.fillStyle = "rgba(127,216,255,.10)";
      this.furniture(k);
    }
    c.globalAlpha = this.s.power ? 0.3 + 0.7 * v : 0.95;
    c.fillStyle = lit ? (this.alarm > 0.5 ? "#ffd5d2" : "#dff5ff") : DIM;
    const small = k === "obs";
    this.text(p.name, p.x, p.kind === "octagon" ? (k === "dome" ? p.y - 72 : small ? p.y + 78 : p.y - 56) : p.y - p.h / 2 + 36, small ? 25 : 30, small ? 1 : 4);
    c.globalAlpha = 1;
  }

  private text(value: string, x: number, y: number, size: number, spacing = 0, align: CanvasTextAlign = "center", max?: number) {
    const { c } = this;
    c.font = `${size}px ${this.font}`;
    c.letterSpacing = `${spacing}px`;
    c.textAlign = align;
    c.fillText(value, x, y, max);
  }

  private furniture(k: Room) {
    const { c } = this;
    c.save();
    c.translate(PLACES[k].x, PLACES[k].y);
    c.lineWidth = 2;
    const box = (x: number, y: number, w: number, h: number, r = 3) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
      c.stroke();
    };
    const round = (x: number, y: number, r: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.stroke();
    };
    if (k === "dome") {
      round(0, 24, 36);
      for (let i = 0; i < 8; i++) round(Math.cos((i * Math.PI) / 4) * 58, 24 + Math.sin((i * Math.PI) / 4) * 58, 9);
    } else if (k === "obs") {
      round(0, 6, 34);
      c.rotate(-0.6);
      box(-9, -62, 18, 84, 6);
    } else if (k === "serre") {
      for (let i = 0; i < 4; i++) {
        box(-128 + i * 68, -22, 50, 80);
        for (let j = 0; j < 3; j++) round(-103 + i * 68, -6 + j * 24, 7);
      }
    } else if (k === "refec") {
      for (let i = 0; i < 3; i++) {
        box(-140 + i * 104, -26, 72, 46);
        for (const side of [-1, 1]) for (const seat of [-18, 18]) round(-104 + i * 104 + seat, -3 + side * 36, 8);
      }
      box(-160, 64, 320, 24);
    } else if (k === "meteo") {
      box(-124, -22, 90, 40);
      round(-79, 36, 11);
      round(74, 16, 34);
      c.beginPath();
      c.moveTo(74, 16);
      c.lineTo(100, -10);
      c.stroke();
      box(-10, 36, 50, 30);
    } else if (k === "garage") {
      for (const x of [-92, 92]) {
        box(x - 52, -28, 104, 72, 8);
        box(x - 62, -38, 124, 13);
        box(x - 62, 42, 124, 13);
        box(x - 34, -12, 40, 40);
      }
      box(-176, 70, 120, 22);
    } else {
      round(0, 10, 48);
      round(0, 10, 30);
      round(0, 10, 11);
    }
    c.restore();
  }

  private door(w: Wing) {
    const { c, s } = this;
    const q = CORRIDORS[w];
    const color = !s.power ? DIM : s.intruder?.from === w && !s.intruder.penguin ? RED : s.doors.includes(w) ? OK : AMBER;
    c.save();
    c.translate(q.door.x, q.door.y);
    c.rotate(Math.atan2(q.dy, q.dx));
    const leaf = 26 * (1 - this.open[w] * 0.82);
    c.fillStyle = color;
    if (s.power) {
      c.globalAlpha = 0.16;
      c.fillRect(-14, -35, 28, leaf + 16);
      c.fillRect(-14, 19 - leaf, 28, leaf + 16);
      c.globalAlpha = 1;
    }
    c.fillRect(-6, -27, 12, leaf);
    c.fillRect(-6, 27 - leaf, 12, leaf);
    c.restore();
  }

  /** The places one can search in the room, numbered as on the phone. */
  private places(t: number) {
    const { c, s } = this;
    const p = PLACES[s.at];
    c.globalAlpha = smooth(0.4, 0.95, this.near);
    spotsIn(s.at).forEach((spot, i) => {
      const done = s.searched.includes(spot.id);
      const color = done ? (spot.find ? OK : "#7f93a3") : AMBER;
      c.beginPath();
      c.arc(p.x + spot.dx, p.y + spot.dy, 15 + (done ? 0 : Math.sin(t * 4 + i) * 1.2), 0, 7);
      c.fillStyle = "rgba(5,8,12,.86)";
      c.fill();
      this.glow(color, 2.2, 1);
      c.fillStyle = color;
      this.text(done ? (spot.find ? "!" : "×") : String(i + 1), p.x + spot.dx, p.y + spot.dy + 7, 22);
    });
    c.globalAlpha = 1;
  }

  /** Where the group is: the amber mark, on the plan only. */
  private group(t: number) {
    const { c } = this;
    const a = (1 - this.near) * (this.s.power ? 1 : 0.6);
    if (a < 0.03) return;
    c.globalAlpha = a;
    c.fillStyle = AMBER;
    c.beginPath();
    c.arc(this.mark.x, this.mark.y + 24, 10, 0, 7);
    c.fill();
    c.globalAlpha = a * (0.75 - ((t * 0.8) % 1) * 0.75);
    c.strokeStyle = AMBER;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(this.mark.x, this.mark.y + 24, 12 + ((t * 0.8) % 1) * 26, 0, 7);
    c.stroke();
    c.globalAlpha = 1;
  }

  private intruder(now: number, t: number) {
    const { c, s } = this;
    const { from, penguin } = s.intruder!;
    const place = PLACES[from];
    const q = CORRIDORS[from];
    const path = [
      [place.x + q.dx * 70, place.y + q.dy * 60],
      [place.x, place.y],
      [q.x1, q.y1],
      [q.x0, q.y0],
      [PLACES.dome.x + q.dx * 66, PLACES.dome.y + q.dy * 66],
    ];
    const at = (v: number) => {
      const f = Math.max(0, Math.min(0.999, v)) * (path.length - 1);
      const i = Math.floor(f);
      return [lerp(path[i]![0]!, path[i + 1]![0]!, f - i), lerp(path[i]![1]!, path[i + 1]![1]!, f - i)] as const;
    };
    const walked = smooth(0, 1, (now - this.intruderAt) / 9000);
    const [x, y] = at(walked);
    if (penguin) return this.penguin(x, y, t);
    for (let n = 9; n >= 0; n--) {
      const [tx, ty] = at(walked - n * 0.02);
      c.globalAlpha = (1 - n / 10) * 0.8;
      c.fillStyle = RED;
      c.beginPath();
      c.arc(tx, ty, n ? 10 - n * 0.6 : 14 + Math.sin(t * 9) * 2, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  private penguin(x: number, y: number, t: number) {
    const { c } = this;
    const oval = (ox: number, oy: number, rx: number, ry: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(ox, oy, rx, ry, 0, 0, 7);
      c.fill();
    };
    c.save();
    c.translate(x, y);
    c.scale(1.5, 1.5);
    c.globalAlpha = 0.22;
    oval(0, 0, 48, 48, OK);
    c.globalAlpha = 1;
    c.rotate(Math.sin(t * 5) * 0.14);
    oval(-9, 30, 9, 4, "#ffae2b");
    oval(9, 30, 9, 4, "#ffae2b");
    oval(0, 0, 21, 30, "#1d3a4c");
    oval(0, 5, 14, 23, "#f2faff");
    oval(0, -20, 13, 12, "#1d3a4c");
    oval(-5, -21, 4, 4, "#fff");
    oval(5, -21, 4, 4, "#fff");
    oval(-5, -21, 2, 2, "#05080c");
    oval(5, -21, 2, 2, "#05080c");
    c.fillStyle = "#ffae2b";
    c.beginPath();
    c.moveTo(-4, -16);
    c.lineTo(4, -16);
    c.lineTo(0, -9);
    c.fill();
    c.restore();
  }

  private snow(t: number) {
    const { c, bliz } = this;
    const count = Math.round(lerp(180, FLAKES.length, bliz));
    const size = 1 - this.near * 0.2;
    c.strokeStyle = "#e8f6ff";
    c.fillStyle = "#f2faff";
    for (let i = 0; i < count; i++) {
      const f = FLAKES[i]!;
      const x = ((((f.x + this.windX * (0.5 + f.z * 1.6) + 0.012 * Math.sin(f.p + t)) % 1) + 1) % 1) * 2020 - 50;
      const y = ((((f.y + this.fallY * (0.6 + f.z * 2)) % 1) + 1) % 1) * 1180 - 50;
      const r = (1 + f.z * 3.4) * size;
      c.globalAlpha = (0.2 + 0.5 * f.a) * lerp(0.6, 1, bliz);
      if (bliz > 0.25) {
        c.lineWidth = r * 0.9;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 75 * bliz * (1 + f.z * 2), y - 16 * bliz * (1 + f.z));
        c.stroke();
      } else {
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
    if (bliz > 0.02) {
      c.fillStyle = `rgba(190,225,245,${bliz * (0.1 + 0.04 * Math.sin(t * 5))})`;
      c.fillRect(0, 0, W, H);
    }
  }

  /** No power: a torch wanders over the plan (or lights the room the group is in). */
  private torch(t: number, now: number) {
    const { c } = this;
    const x = lerp(960 + 440 * Math.sin(t * 0.5), W / 2 - 150, this.near);
    const y = lerp(560 - 200 * Math.sin(t * 0.83), H / 2, this.near);
    const dark = smooth(0, 0.15, (now - this.offAt) / 1000);
    const g = c.createRadialGradient(x, y, 30, x, y, lerp(430, 560, this.near));
    g.addColorStop(0, "rgba(0,2,5,.02)");
    g.addColorStop(1, `rgba(0,2,5,${0.78 * dark})`);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  private bands(t: number, now: number) {
    const { c, bliz, s } = this;
    c.fillStyle = "rgba(5,12,18,.94)";
    c.fillRect(0, 0, W, 72);
    c.fillRect(0, 1012, W, 68);
    c.strokeStyle = "#1d4458";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 72);
    c.lineTo(W, 72);
    c.moveTo(0, 1012);
    c.lineTo(W, 1012);
    c.stroke();
    c.fillStyle = ICE;
    this.text("STATION TÉMOIN · DÉMONSTRATION", 44, 48, 34, 4, "left");
    const cold = Math.round(45 + 18 * bliz + 4 * this.aurora);
    const wind = Math.round(38 + 110 * bliz - 30 * this.aurora + 3 * Math.sin(t * 0.9));
    c.fillStyle = bliz > 0.4 ? "#fff" : ICE;
    this.text(`EXT −${cold} °C · VENT ${wind} KM/H`, 1700, 48, 34, 4, "right");
    c.fillStyle = RED;
    if (t % 1.4 < 0.9) {
      c.beginPath();
      c.arc(1764, 37, 9, 0, 7);
      c.fill();
    }
    this.text("REC", 1876, 48, 34, 4, "right");
    c.fillStyle = this.alarm > 0.5 ? "#ff9c96" : "#b5e6fa";
    const typed = s.line.slice(0, Math.floor(((now - this.since) / 1000) * 34));
    this.text(`> ${typed}${t % 0.9 < 0.5 ? "█" : ""}`, 44, 1058, 36, 4, "left", 1830);
  }

  private banner(value: string, color: string, age: number) {
    // Longer texts stay longer.
    const stay = 1.9 + Math.max(0, value.length - 14) * 0.09;
    const a = smooth(0.1, 0.28, age) * (1 - smooth(stay, stay + 0.35, age));
    if (a <= 0) return;
    const { c } = this;
    const size = value.length > 34 ? 60 : value.length > 20 ? 76 : 96;
    c.save();
    c.globalAlpha = a;
    c.font = `${size}px ${this.font}`;
    c.letterSpacing = `${size / 7}px`;
    const width = Math.min(1840, c.measureText(value).width + 100);
    c.fillStyle = "rgba(5,8,12,.9)";
    c.fillRect(960 - width / 2, 462, width, 134);
    c.beginPath();
    c.rect(960 - width / 2, 462, width, 134);
    this.glow(color, 4, 1);
    c.fillStyle = color;
    this.text(value, 960 + size / 14, 529 + size * 0.31, size, size / 7, "center", width - 70);
    c.restore();
  }

  private card(find: Find, a: number) {
    if (a <= 0) return;
    const { c } = this;
    c.save();
    c.globalAlpha = a;
    c.translate(1580, 500 + (1 - a) * 40);
    c.beginPath();
    c.roundRect(-250, -200, 500, 400, 14);
    c.fillStyle = "#050a0f";
    c.fill();
    this.glow(OK, 3, 1);
    c.fillStyle = OK;
    this.text("VOUS TROUVEZ", 0, -138, 34, 6);
    c.fillStyle = "#fff";
    this.text(FIND_NAMES[find].toUpperCase(), 0, 152, 46, 2, "center", 440);
    c.strokeStyle = "#eafaff";
    c.fillStyle = "rgba(127,216,255,.14)";
    c.lineWidth = 5;
    c.lineCap = c.lineJoin = "round";
    this.object(find);
    c.restore();
  }

  private object(find: Find) {
    const { c } = this;
    const box = (x: number, y: number, w: number, h: number, r: number) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
      c.stroke();
    };
    const round = (x: number, y: number, r: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.stroke();
    };
    const line = (...points: [number, number][]) => {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.stroke();
    };
    if (find === "lampe") {
      c.rotate(-0.25);
      c.translate(-35, 5);
      box(-110, -24, 150, 48, 8);
      c.beginPath();
      c.moveTo(40, -24);
      c.lineTo(84, -48);
      c.lineTo(84, 48);
      c.lineTo(40, 24);
      c.closePath();
      c.fill();
      c.stroke();
      const g = c.createLinearGradient(84, 0, 230, 0);
      g.addColorStop(0, "rgba(255,240,180,.75)");
      g.addColorStop(1, "rgba(255,240,180,0)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(88, -46);
      c.lineTo(230, -84);
      c.lineTo(230, 84);
      c.lineTo(88, 46);
      c.fill();
    } else if (find === "jumelles") {
      for (const x of [-48, 48]) {
        box(x - 28, -70, 56, 70, 10);
        round(x, 36, 42);
        round(x, 36, 24);
      }
      box(-20, -40, 40, 26, 6);
    } else if (find === "thermos") {
      box(-40, -50, 80, 142, 14);
      box(-30, -92, 60, 42, 8);
      line([-40, -10], [40, -10]);
      c.strokeStyle = "rgba(255,240,220,.7)";
      for (const x of [78, 102]) {
        c.beginPath();
        c.moveTo(x, -20);
        c.bezierCurveTo(x - 16, -44, x + 16, -60, x, -88);
        c.stroke();
      }
    } else if (find === "barometre") {
      round(0, 0, 88);
      round(0, 0, 70);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 0.8 + (i * Math.PI * 1.4) / 8;
        line([Math.cos(a) * 52, Math.sin(a) * 52], [Math.cos(a) * 64, Math.sin(a) * 64]);
      }
      c.strokeStyle = AMBER;
      line([0, 0], [-44, 22]);
      round(0, 0, 6);
    } else if (find === "corde") {
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(0, 34 - i * 17, 88, 34, 0, 0, 7);
        c.fill();
        c.stroke();
      }
      line([84, -24], [112, 20], [104, 76]);
    } else if (find === "casque") {
      c.beginPath();
      c.arc(0, 26, 86, Math.PI, 0);
      c.closePath();
      c.fill();
      c.stroke();
      box(-108, 26, 216, 20, 10);
      round(0, -14, 20);
      line([0, -60], [0, -34]);
    } else {
      box(-42, -52, 84, 144, 12);
      line([-24, -52], [-24, -100]);
      box(-26, -34, 52, 34, 4);
      for (let i = 0; i < 4; i++) line([-22, 22 + i * 15], [22, 22 + i * 15]);
      c.strokeStyle = AMBER;
      for (const r of [26, 46]) {
        c.beginPath();
        c.arc(-24, -100, r, -0.7, 0.7);
        c.stroke();
      }
    }
  }
}
