import * as T from "three";
import { inMetal, logoOf } from "../../arcade/domain/logos";
import { bend, shade } from "./bricks";

/** A member's trophies on their shelf: the logo of each game where they are on the podium, cast in gold, silver or bronze, and their badges as shields. */

export const METALS = ["#ffc72e", "#cdd6e4", "#cf8347"];
/** Three boards of four, from the top. */
export const ACROSS = 4;
export const PLACES = 12;
const WIDE = 0.7;
/** Where the feet of the n-th stand: from the left of the shelf, and how high. */
export const standAt = (n) => [0.1 + WIDE * ((n % ACROSS) + 0.5), 1.95 - ((n / ACROSS) | 0) * 0.67];
/** What a shelf shows before it belongs to anyone. */
export const EXAMPLE = [
  { game: "dindon", rank: 1 },
  { game: "serpent", rank: 2 },
  { game: "glouton", rank: 3 },
  { game: "shoot", rank: 1 },
  { game: "demineur", rank: 3 },
  { game: "antenne", rank: 2 },
];

const CELL = 160;
const TALL = CELL * (PLACES / ACROSS) + 64;
const SHIELD = "M4 5H44V24Q44 40 24 46Q4 40 4 24Z";

function cast(g, trophy) {
  const metal = METALS[(trophy.rank ?? 1) - 1],
    shine = g.createLinearGradient(6, 0, 34, 48);
  shine.addColorStop(0, shade(metal, 1.35));
  shine.addColorStop(0.45, metal);
  shine.addColorStop(1, shade(metal, 0.8));
  const tones = { bright: shine, deep: shade(metal, 0.56) };
  g.lineCap = g.lineJoin = "round";
  const logo = trophy.rank && logoOf(trophy.game);
  if (!logo) {
    g.fillStyle = "#34406f";
    const p = new Path2D(SHIELD);
    g.fill(p);
    g.strokeStyle = shine;
    g.lineWidth = 4;
    g.stroke(p);
    g.font = "24px sans-serif";
    g.fillStyle = "#fff";
    g.fillText(trophy.icon ?? "★", 24, 24);
    return;
  }
  for (const s of logo.shapes) {
    const p = new Path2D(s.d),
      { fill, line } = inMetal(s);
    if (fill) {
      g.fillStyle = tones[fill];
      g.fill(p);
    }
    if (line) {
      g.strokeStyle = tones[line];
      // A little stouter than in neon: it is seen from afar.
      g.lineWidth = (s.w ?? 3) + 0.8;
      g.stroke(p);
    }
  }
  if (logo.text) {
    g.font = "800 15px monospace";
    g.fillStyle = shine;
    g.fillText(logo.text, 24, 25);
  }
}

/** All of them, and the name of who won them on its plate: one picture, one mesh. In the shelf's own plan, its left and its back being 0. */
export function trophiesMesh(name, trophies) {
  const c = document.createElement("canvas");
  c.width = CELL * ACROSS;
  c.height = TALL;
  const g = c.getContext("2d");
  g.textAlign = "center";
  g.textBaseline = "middle";
  const shown = trophies.slice(0, PLACES);
  shown.forEach((t, n) => {
    g.save();
    g.translate((n % ACROSS) * CELL + 6, ((n / ACROSS) | 0) * CELL + 6);
    g.scale(3.08, 3.08);
    cast(g, t);
    g.restore();
  });
  const y0 = TALL - 64,
    brass = g.createLinearGradient(0, y0, 0, TALL);
  brass.addColorStop(0, "#ffe9a6");
  brass.addColorStop(1, "#d0a03a");
  g.fillStyle = brass;
  g.fillRect(0, y0, c.width, 64);
  g.fillStyle = "#3d2412";
  g.font = "800 44px system-ui, sans-serif";
  g.fillText(name, c.width / 2, y0 + 34, c.width - 40);

  const P = [],
    U = [],
    C = [],
    quad = (x, z, w, h, y, u0, v0, u1, v1, tone) => {
      const at = [[x, z, u0, v1], [x + w, z, u1, v1], [x + w, z + h, u1, v0], [x, z, u0, v1], [x + w, z + h, u1, v0], [x, z + h, u0, v0]];
      for (const [a, b, u, v] of at) {
        P.push(a, b, y);
        U.push(u, 1 - v);
        C.push(tone, tone, tone);
      }
    };
  const size = 0.57;
  shown.forEach((_, n) => {
    const [x, z] = standAt(n),
      col = n % ACROSS,
      row = (n / ACROSS) | 0;
    // Cut out of a thick plate: slices, the front one in full light.
    for (let k = 0; k < 6; k++)
      quad(x - size / 2, z + 0.03, size, size, 0.25 + k * 0.018, (col * CELL) / c.width, (row * CELL) / TALL, ((col + 1) * CELL) / c.width, ((row + 1) * CELL) / TALL, k == 5 ? 1 : 0.34);
  });
  quad(0.75, 2.445, 1.5, 0.13, 0.452, 0, y0 / TALL, 1, 1, 1);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(P, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(P.map((_, i) => (i % 3 == 2 ? 1 : 0)), 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(C, 3));
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding;
  map.anisotropy = 8;
  return new T.Mesh(geometry, bend(new T.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.38, metalness: 0.15, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.32 })));
}
