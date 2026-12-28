/**
 * The desk toy some of us had in the nineties: a hammer, a gun, a bomb, paint and fire, turned loose on the page one is
 * looking at. All of it is drawn on two canvases laid over the page, and the pieces of the page that fall are only moved
 * by animations: nothing is touched for real, `repair` gives everything back as it was.
 */
export type Tool = "hammer" | "gun" | "bomb" | "paint" | "fire";

type Part =
  | { k: "shard"; x: number; y: number; vx: number; vy: number; rot: number; vr: number; pts: [number, number][]; col: string }
  | { k: "dust"; x: number; y: number; vx: number; vy: number; r: number; life: number; col: string }
  | { k: "spark"; x: number; y: number; vx: number; vy: number; life: number }
  | { k: "case"; x: number; y: number; vx: number; vy: number; rot: number; vr: number; bounce: number }
  | { k: "flash"; x: number; y: number; life: number }
  | { k: "smoke"; x: number; y: number; vx: number; vy: number; r: number; life: number }
  | { k: "flame"; x: number; y: number; vy: number; r: number; life: number };

const TAU = Math.PI * 2;
const PAINTS = ["#e63946", "#f4a261", "#2a9d8f", "#e9c46a", "#8338ec", "#06d6a0", "#ff006e"];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const MOST = 420;

// ───────── Sounds, all of them made on the spot ─────────

let ac: AudioContext | null = null;
function audio(): AudioContext | null {
  try {
    ac ??= new AudioContext();
    if (ac.state === "suspended") void ac.resume();
  } catch {
    return null;
  }
  return ac;
}
function noise(c: AudioContext, last: number, freq: number, vol: number) {
  const n = Math.max(1, Math.floor(c.sampleRate * last)),
    b = c.createBuffer(1, n, c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = c.createBufferSource(),
    f = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = b;
  f.type = "lowpass";
  f.frequency.value = freq;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination);
  s.start();
}
function thump(c: AudioContext, from: number, last: number, vol: number) {
  const o = c.createOscillator(),
    g = c.createGain(),
    t = c.currentTime;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(30, t + last);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + last);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + last);
}
/** A splinter of glass that lands. */
function ping(c: AudioContext, delay: number) {
  const o = c.createOscillator(),
    g = c.createGain(),
    t = c.currentTime + delay;
  o.type = "triangle";
  o.frequency.value = rnd(2200, 5200);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.04, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + 0.15);
}

// ───────── The page ─────────

/** What of the page can come off: visible, a piece rather than a whole region, and not inside a drawing. */
function pieces(not: Element): HTMLElement[] {
  const [W, H] = [innerWidth, innerHeight];
  return [...document.body.querySelectorAll<HTMLElement>("*")].filter((e) => {
    if (not.contains(e) || !(e instanceof HTMLElement)) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 22 || r.height < 12 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W || r.width * r.height > W * H * 0.2) return false;
    const s = getComputedStyle(e);
    return s.display !== "inline" && s.display !== "contents" && s.visibility !== "hidden" && s.opacity !== "0";
  });
}
const seen = (c: string) => c && c !== "transparent" && !/,\s*0\)$|\/\s*0\)$/.test(c);

export interface Wreck {
  strike(tool: Tool, x: number, y: number): void;
  repair(): void;
  close(): void;
  sound(yes: boolean): void;
}

export function wreck(host: HTMLElement, marks: HTMLCanvasElement, air: HTMLCanvasElement, calm: boolean): Wreck {
  const m = marks.getContext("2d")!,
    f = air.getContext("2d")!;
  let W = 0,
    H = 0,
    u = 1,
    parts: Part[] = [],
    shake = 0,
    flash = 0,
    flashed = 0,
    raf = 0,
    last = 0,
    loud = true,
    closed = false;
  /** What has been knocked loose: how many times, and the animation that holds it there. */
  const loose = new Map<HTMLElement, { hits: number; anim: Animation }>();
  let shaken: Animation | null = null;

  function size() {
    // What has been broken stays broken when the window changes size.
    const old = W ? marks.cloneNode() as HTMLCanvasElement : null;
    old?.getContext("2d")!.drawImage(marks, 0, 0);
    [W, H] = [innerWidth, innerHeight];
    const dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [marks, air]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    if (old) m.drawImage(old, 0, 0);
    m.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Smaller damage on a phone.
    u = Math.max(0.55, Math.min(1, W / 1100));
  }
  size();
  addEventListener("resize", size);

  const play = (fn: (c: AudioContext) => void) => {
    const c = loud ? audio() : null;
    if (c) fn(c);
  };
  const add = (p: Part) => {
    if (parts.length < MOST) parts.push(p);
    if (!raf && !closed) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  /** The smallest pieces of the page under this point, the smallest first. */
  function under(x: number, y: number): HTMLElement[] {
    const area = (e: HTMLElement) => {
      const r = e.getBoundingClientRect();
      return r.width * r.height;
    };
    return pieces(host)
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && !(loose.get(e)?.hits === 99);
      })
      .map((e) => [e, area(e)] as const)
      .sort((a, b) => a[1] - b[1])
      .map(([e]) => e);
  }
  /** The colours of the page there: its paper and its ink. */
  function colours(x: number, y: number): string[] {
    const first = under(x, y)[0] ?? document.body,
      out = [getComputedStyle(first).color];
    for (let e: Element | null = first; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      if (seen(c)) {
        out.push(c, c);
        break;
      }
    }
    return out;
  }
  function move(e: HTMLElement, hits: number, to: Keyframe[], options: KeyframeAnimationOptions) {
    const was = loose.get(e)?.anim,
      from = getComputedStyle(e).transform;
    const anim = e.animate([{ transform: from === "none" ? "translate(0,0)" : from }, ...to], { fill: "forwards", ...options });
    was?.cancel();
    loose.set(e, { hits, anim });
  }
  const own = (e: HTMLElement) => (getComputedStyle(e).transform === "none" ? "" : getComputedStyle(e).transform + " ");
  /** It hangs askew, by one corner. */
  function tilt(e: HTMLElement) {
    const a = (Math.random() < 0.5 ? -1 : 1) * rnd(3, 9),
      base = own(e);
    move(e, 1, [{ transform: `translateY(6px) ${base}rotate(${a * 1.5}deg)`, offset: 0.4 }, { transform: `translateY(4px) ${base}rotate(${a * 0.7}deg)`, offset: 0.7 }, { transform: `translateY(5px) ${base}rotate(${a}deg)` }], { duration: calm ? 1 : 420, easing: "ease-out" });
  }
  /** It comes off and falls out of the window. */
  function fall(e: HTMLElement, vx = rnd(-60, 60), up = 0) {
    const base = own(e),
      down = H - e.getBoundingClientRect().top + 80,
      spin = rnd(-70, 70);
    const steps: Keyframe[] = up ? [{ transform: `translate(${vx * 0.6}px, ${-up}px) ${base}rotate(${spin * 0.5}deg)`, offset: 0.32, easing: "cubic-bezier(.5,0,.9,.6)" }] : [];
    move(e, 99, [...steps, { transform: `translate(${vx}px, ${down}px) ${base}rotate(${spin}deg)`, opacity: 1, offset: 0.99 }, { transform: `translate(${vx}px, ${down}px) ${base}rotate(${spin}deg)`, opacity: 0 }], { duration: calm ? 1 : up ? 1150 : 800, easing: up ? "ease-out" : "cubic-bezier(.5,0,.9,.6)" });
  }
  /** One more blow: loose first, then gone. */
  function knock(x: number, y: number) {
    const e = under(x, y).find((q) => q.getBoundingClientRect().width < W * 0.72);
    if (!e) return;
    if (loose.has(e)) fall(e);
    else tilt(e);
  }
  function blast(x: number, y: number, r: number) {
    const near = pieces(host)
      .map((e) => ({ e, b: e.getBoundingClientRect() }))
      .filter(({ e, b }) => loose.get(e)?.hits !== 99 && b.width * b.height < W * H * 0.09 && Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y) < r)
      .sort((p, q) => q.b.width * q.b.height - p.b.width * p.b.height);
    const gone: HTMLElement[] = [];
    for (const { e, b } of near) {
      if (gone.length >= 22) break;
      if (gone.some((g) => g.contains(e))) continue;
      gone.push(e);
      const dx = b.left + b.width / 2 - x;
      fall(e, dx * rnd(1.4, 2.6) + rnd(-50, 50), rnd(60, 220) * u);
    }
  }
  /** The whole page trembles: its content, not what is fixed to the window. */
  function tremble(k: number) {
    if (calm) return;
    shake = Math.max(shake, k * u);
    const page = document.querySelector("main");
    if (!page || loose.has(page)) return;
    shaken?.cancel();
    const at = (q: number) => ({ transform: `translate(${rnd(-q, q)}px, ${rnd(-q, q)}px)` });
    shaken = page.animate([at(k), at(k), at(k * 0.7), at(k * 0.5), at(k * 0.3), { transform: "none" }], { duration: 140 + k * 14 });
  }

  // ───────── Damage ─────────

  const line = (c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) => {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  function cracks(x: number, y: number, r: number, n: number) {
    m.save();
    m.lineCap = "round";
    for (let i = 0; i < n; i++) {
      let a = rnd(0, TAU),
        [px, py] = [x, y];
      const steps = 6 + Math.floor(Math.random() * 7),
        l = (r * rnd(0.4, 1.3)) / steps;
      for (let s = 0; s < steps; s++) {
        a += rnd(-0.45, 0.45);
        const [nx, ny] = [px + Math.cos(a) * l, py + Math.sin(a) * l];
        m.strokeStyle = "rgba(0,0,0,.85)";
        m.lineWidth = 2.2 * (1 - s / steps) + 0.6;
        line(m, px, py, nx, ny);
        m.strokeStyle = "rgba(255,255,255,.55)";
        m.lineWidth = 0.8;
        line(m, px + 1, py + 1, nx + 1, ny + 1);
        if (Math.random() < 0.12) {
          const b = a + rnd(-1, 1),
            q = l * rnd(1, 3);
          m.strokeStyle = "rgba(200,200,215,.6)";
          line(m, nx, ny, nx + Math.cos(b) * q, ny + Math.sin(b) * q);
        }
        [px, py] = [nx, ny];
      }
    }
    m.restore();
  }
  function hole(x: number, y: number, r: number) {
    m.save();
    m.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        q = r * rnd(0.7, 1.25);
      m.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    m.closePath();
    const g = m.createRadialGradient(x, y, 0, x, y, r * 1.2);
    g.addColorStop(0, "#000");
    g.addColorStop(0.75, "#07070a");
    g.addColorStop(1, "#2a2a30");
    m.fillStyle = g;
    m.fill();
    m.strokeStyle = "rgba(255,255,255,.55)";
    m.lineWidth = 1.4;
    m.stroke();
    m.restore();
  }
  function shards(x: number, y: number, r: number, n: number, power: number) {
    const cols = colours(x, y);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU),
        d = Math.random() * r,
        s = rnd(5, 6 + r * 0.22),
        k = 3 + Math.floor(Math.random() * 3);
      add({ k: "shard", x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * d * 0.12 * power + rnd(-2, 2), vy: -rnd(1, 4) * power, rot: 0, vr: rnd(-0.25, 0.25), pts: Array.from({ length: k }, (_, j): [number, number] => [Math.cos((j / k) * TAU) * s * rnd(0.5, 1), Math.sin((j / k) * TAU) * s * rnd(0.5, 1)]), col: cols[i % cols.length]! });
    }
  }
  const dust = (x: number, y: number, n: number, col = "210,210,215") => {
    for (let i = 0; i < n; i++) add({ k: "dust", x, y, vx: rnd(-2.2, 2.2), vy: rnd(-3, 1), r: rnd(2, 6), life: 1, col });
  };
  const sparks = (x: number, y: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU),
        v = rnd(2, 9);
      add({ k: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
    }
  };

  const tools: Record<Tool, (x: number, y: number) => void> = {
    hammer(x, y) {
      play((c) => {
        thump(c, 170, 0.22, 0.5);
        noise(c, 0.18, 2500, 0.3);
        for (let i = 0; i < 4; i++) ping(c, i * 0.03);
      });
      const g = m.createRadialGradient(x, y, 0, x, y, 40 * u);
      g.addColorStop(0, "rgba(0,0,0,.55)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      m.fillStyle = g;
      m.fillRect(x - 40, y - 40, 80, 80);
      shards(x, y, 22 * u, 5, 1);
      cracks(x, y, 130 * u, 9 + Math.floor(Math.random() * 5));
      dust(x, y, 8);
      tremble(5);
      knock(x, y);
    },
    gun(x, y) {
      play((c) => {
        noise(c, 0.22, 4500, 0.6);
        thump(c, 120, 0.12, 0.45);
        ping(c, 0.05);
        ping(c, 0.12);
      });
      shards(x, y, 12 * u, 5, 1.2);
      cracks(x, y, 55 * u, 5 + Math.floor(Math.random() * 4));
      hole(x, y, rnd(6, 10) * Math.max(0.8, u));
      add({ k: "case", x: x + 20, y: y - 10, vx: rnd(2, 5), vy: -rnd(4, 8), rot: 0, vr: rnd(0.2, 0.5), bounce: 0 });
      if (!calm) add({ k: "flash", x, y, life: 1 });
      sparks(x, y, 6);
      dust(x, y, 4);
      tremble(2);
    },
    bomb(x, y) {
      play((c) => {
        noise(c, 1.2, 900, 0.9);
        thump(c, 90, 0.7, 0.8);
        for (let i = 0; i < 10; i++) ping(c, 0.05 + i * 0.05);
      });
      shards(x, y, 120 * u, 46, 2.4);
      hole(x, y, rnd(95, 125) * u);
      cracks(x, y, 330 * u, 20);
      for (let i = 0; i < 5; i++) hole(x + rnd(-110, 110) * u, y + rnd(-90, 90) * u, rnd(10, 28) * u);
      dust(x, y, 40, "120,120,125");
      sparks(x, y, 30);
      // Never more than one bright flash a second, however fast one clicks.
      const t = performance.now();
      if (!calm && t - flashed > 1000) {
        flash = 0.7;
        flashed = t;
      }
      tremble(20);
      blast(x, y, 230 * u);
    },
    paint(x, y) {
      play((c) => noise(c, 0.09, 3000, 0.15));
      const R = rnd(18, 42) * Math.max(0.7, u);
      m.save();
      m.fillStyle = PAINTS[Math.floor(Math.random() * PAINTS.length)]!;
      m.globalAlpha = 0.94;
      const dot = (a: number, b: number, r: number) => {
        m.beginPath();
        m.arc(a, b, r, 0, TAU);
        m.fill();
      };
      dot(x, y, R);
      for (let i = 0; i < 12; i++) {
        const a = rnd(0, TAU),
          d = R * rnd(0.9, 2);
        dot(x + Math.cos(a) * d, y + Math.sin(a) * d, rnd(2, 9) * u);
      }
      for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
        const dx = x + rnd(-R * 0.7, R * 0.7),
          l = rnd(25, 90) * u;
        m.fillRect(dx - 2, y, 4, l);
        dot(dx, y + l, 4.5);
      }
      m.restore();
    },
    fire(x, y) {
      play((c) => noise(c, 0.35, 1500, 0.2));
      for (let k = 0; k < 3; k++) {
        const R = rnd(26, 52) * u,
          [ox, oy] = [x + rnd(-12, 12), y + rnd(-12, 12)];
        const g = m.createRadialGradient(ox, oy, 0, ox, oy, R);
        g.addColorStop(0, "rgba(8,4,0,.95)");
        g.addColorStop(0.6, "rgba(25,10,0,.8)");
        g.addColorStop(0.85, "rgba(255,110,0,.55)");
        g.addColorStop(1, "rgba(255,110,0,0)");
        m.fillStyle = g;
        m.fillRect(ox - R, oy - R, R * 2, R * 2);
      }
      for (let i = 0; i < 7; i++) add({ k: "smoke", x: x + rnd(-14, 14), y, vx: rnd(-0.4, 0.4), vy: -rnd(0.6, 1.8), r: rnd(6, 14), life: 1 });
      for (let i = 0; i < 5; i++) add({ k: "flame", x: x + rnd(-14, 14), y: y + rnd(-6, 6), vy: -rnd(1, 3), r: rnd(8, 16), life: 1 });
    },
  };

  // ───────── What flies ─────────

  const dot = (x: number, y: number, r: number, c: string | CanvasGradient) => {
    f.fillStyle = c;
    f.beginPath();
    f.arc(x, y, Math.max(0, r), 0, TAU);
    f.fill();
  };
  /** One moment of a part; false once it is over. `s`: how much time has gone by, 1 at sixty pictures a second. */
  function fly(p: Part, s: number): boolean {
    if (p.k === "shard") {
      p.vy += 0.55 * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.rot += p.vr * s;
      f.save();
      f.translate(p.x, p.y);
      f.rotate(p.rot);
      f.fillStyle = p.col;
      f.strokeStyle = "rgba(255,255,255,.45)";
      f.lineWidth = 0.8;
      f.beginPath();
      for (const [a, b] of p.pts) f.lineTo(a, b);
      f.closePath();
      f.fill();
      f.stroke();
      f.restore();
      return p.y < H + 80;
    }
    if (p.k === "case") {
      p.vy += 0.6 * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.rot += p.vr * s;
      if (p.y > H - 8 && p.vy > 0) {
        p.y = H - 8;
        p.vy *= -0.5;
        p.vx *= 0.6;
        p.bounce++;
        play((c) => ping(c, 0));
      }
      f.save();
      f.translate(p.x, p.y);
      f.rotate(p.rot);
      f.fillStyle = "#d9b44a";
      f.fillRect(-3, -7, 6, 14);
      f.fillStyle = "#9b7b22";
      f.fillRect(-3, 5, 6, 2);
      f.restore();
      return p.bounce < 4;
    }
    if (p.k === "dust") {
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.vy += 0.03 * s;
      p.life -= 0.02 * s;
      dot(p.x, p.y, p.r * (2 - p.life), `rgba(${p.col},${Math.max(p.life, 0) * 0.5})`);
    } else if (p.k === "spark") {
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.vy += 0.35 * s;
      p.life -= 0.045 * s;
      f.strokeStyle = `rgba(255,${Math.round(160 + 90 * Math.max(p.life, 0))},60,${Math.max(p.life, 0)})`;
      f.lineWidth = 2;
      line(f, p.x, p.y, p.x - p.vx * 1.5, p.y - p.vy * 1.5);
    } else if (p.k === "flash") {
      p.life -= 0.25 * s;
      const r = Math.max(1, 26 * p.life + 6) * 1.6,
        g = f.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,255,220,${Math.max(0, p.life)})`);
      g.addColorStop(1, "rgba(255,160,40,0)");
      dot(p.x, p.y, r, g);
    } else if (p.k === "smoke") {
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.life -= 0.012 * s;
      p.r += 0.15 * s;
      dot(p.x, p.y, p.r, `rgba(90,90,96,${Math.max(p.life, 0) * 0.45})`);
    } else {
      p.y += p.vy * s;
      p.life -= 0.03 * s;
      p.r *= 0.97 ** s;
      dot(p.x + Math.sin(p.y * 0.2) * 3, p.y, p.r, `rgba(255,${Math.round(90 + 120 * Math.max(p.life, 0))},20,${Math.max(p.life, 0) * 0.8})`);
    }
    return p.life > 0;
  }
  function frame(t: number) {
    const s = Math.min(3, Math.max(0.2, (t - last) / 16.7));
    last = t;
    f.clearRect(0, 0, W, H);
    parts = parts.filter((p) => fly(p, s));
    if (flash > 0) {
      f.fillStyle = `rgba(255,245,215,${flash})`;
      f.fillRect(0, 0, W, H);
      flash -= 0.05 * s;
    }
    if (shake > 0.3) {
      marks.style.transform = `translate(${rnd(-shake, shake)}px, ${rnd(-shake, shake)}px)`;
      shake *= 0.86 ** s;
    } else {
      shake = 0;
      marks.style.transform = "";
    }
    if (parts.length || flash > 0 || shake) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      f.clearRect(0, 0, W, H);
    }
  }

  function repair() {
    m.clearRect(0, 0, W, H);
    parts = [];
    flash = 0;
    shaken?.cancel();
    for (const { anim } of loose.values()) anim.cancel();
    loose.clear();
  }
  return {
    strike: (tool, x, y) => tools[tool](x, y),
    repair() {
      repair();
      play((c) => thump(c, 300, 0.15, 0.2));
    },
    close() {
      closed = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      repair();
    },
    sound: (yes) => (loud = yes),
  };
}
