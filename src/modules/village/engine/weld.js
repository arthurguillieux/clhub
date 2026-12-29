import * as T from "three";
import { allInOne, codeAlpha, HALO, MAT, plainCode, stuffIn } from "./bricks";

/**
 * What never moves is drawn together: one stroke for all that is made of the same stuff, instead of one for each piece of
 * furniture. The pieces themselves stay there, unseen, for whoever points at one.
 */
const turn = new T.Matrix3();
const SIZES = { position: 3, normal: 4, color: 4, uv: 2, s: 1 };
/** What is only light, or glass: drawn after the rest, and welded apart. */
const GLOW = new Set([HALO, MAT.po, MAT.gs]);

/** `circle`: lists of groups, one after the other all around; one can then show some of them that are side by side. `most`: a shape with more points than that is worth a stroke of its own. */
function* gather(circle, most, round, glow = false) {
  const piles = new Map();
  circle.forEach((groups, at) => {
    for (const g of groups) {
      g.updateMatrixWorld(true);
      g.traverseVisible((o) => {
        const m = o.material;
        if (glow != GLOW.has(m) || o.isInstancedMesh || !(o.isMesh || (glow && o.isPoints))) return;
        if (!glow && (m.isShaderMaterial || o.userData.cloth || (m.transparent && !m.userData.any))) return;
        const A = o.geometry.attributes;
        if (A.position.count > most || !A.position.array) return;
        const said = allInOne() && A.color?.array instanceof Uint16Array && A.color.itemSize == 4 && stuffIn(m),
          same = said && (A.normal || said.lit) && said;
        if (same) {
          const k = ["one", same.lit || o.castShadow, same.lit || o.receiveShadow, o.renderOrder].join();
          if (!piles.has(k)) piles.set(k, []);
          return void piles.get(k).push([o, at, same]);
        }
        const k = [m.uuid, o.castShadow, o.receiveShadow, o.renderOrder, !!A.normal, !!A.color, !!A.uv, A.color?.itemSize].join();
        if (!piles.has(k)) piles.set(k, []);
        piles.get(k).push([o, at]);
      });
    }
  });
  const all = new T.Group(),
    hidden = [],
    rings = [];
  for (const pile of piles.values()) {
    if (pile.length < 2) continue;
    const [first, , mixed] = pile[0],
      shapes = pile.map(([o]) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry)),
      n = shapes.reduce((s, g) => s + g.attributes.position.count, 0),
      into = {},
      g = new T.BufferGeometry();
    if (mixed && !shapes[0].attributes.uv) {
      into.uv = new Float32Array(n * 2);
      g.setAttribute("uv", new T.BufferAttribute(into.uv, 2));
    }
    // As finely as the pieces themselves: a direction in four bytes is enough for most.
    const fine = shapes.some((s) => s.attributes.normal && !(s.attributes.normal.array instanceof Int8Array)),
      full = fine ? 32767 : 127,
      sizeOf = (k) => (k == "color" ? shapes[0].attributes.color.itemSize : SIZES[k]);
    for (const k in SIZES)
      if (shapes[0].attributes[k] || (mixed && k == "normal")) {
        const { array, normalized } = shapes[0].attributes[k] ?? {},
          a = k == "normal" ? new (fine ? Int16Array : Int8Array)(n * 4) : new array.constructor(n * sizeOf(k));
        into[k] = a;
        g.setAttribute(k, new T.BufferAttribute(a, sizeOf(k), k == "normal" || normalized));
      }
    const ends = circle.map(() => 0);
    let at = 0,
      rested = 0;
    for (let j = 0; j < pile.length; j++) {
      const [o, place] = pile[j];
      if (at - rested > 20000) {
        rested = at;
        yield;
      }
      const A = shapes[j].attributes,
        c = A.position.count,
        e = o.matrixWorld.elements,
        from = A.position.array,
        p = into.position;
      for (let i = 0; i < c; i++) {
        const f = i * 3,
          a = (at + i) * 3,
          x = from[f],
          y = from[f + 1],
          z = from[f + 2];
        for (let k = 0; k < 3; k++) p[a + k] = e[k] * x + e[k + 4] * y + e[k + 8] * z + e[k + 12];
      }
      // What shines by itself says nothing of where it faces.
      if (into.normal && !A.normal) for (let i = at * 4 + 1; i < (at + c) * 4; i += 4) into.normal[i] = full;
      else if (into.normal) {
        const r = turn.getNormalMatrix(o.matrixWorld).elements,
          up = A.normal.array,
          size = A.normal.itemSize,
          m = into.normal;
        for (let i = 0; i < c; i++) {
          const u = i * size,
            b = (at + i) * 4,
            x = up[u],
            y = up[u + 1],
            z = up[u + 2],
            nx = r[0] * x + r[3] * y + r[6] * z,
            ny = r[1] * x + r[4] * y + r[7] * z,
            nz = r[2] * x + r[5] * y + r[8] * z,
            l = full / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          m[b] = nx * l;
          m[b + 1] = ny * l;
          m[b + 2] = nz * l;
        }
      }
      for (const k of ["color", "uv", "s"]) if (into[k] && A[k]) into[k].set(A[k].array, at * sizeOf(k));
      if (mixed) {
        const { code, scale } = pile[j][2],
          said = code == null ? null : codeAlpha(code);
        for (let i = at * 4 + 3; i < (at + c) * 4; i += 4) into.color[i] = said ?? codeAlpha(plainCode(into.color[i]));
        if (scale != 1) for (let i = at * 2; i < (at + c) * 2; i++) into.uv[i] *= scale;
      }
      at += c;
      ends[place] = at;
      hidden.push(o);
    }
    if (round) {
      // Twice around: whatever the place one starts from, what follows is in one piece.
      const twice = new Uint32Array(n * 2);
      for (let i = 0; i < n; i++) twice[i] = twice[i + n] = i;
      g.setIndex(new T.BufferAttribute(twice, 1));
      for (let i = 1; i < ends.length; i++) ends[i] ||= ends[i - 1];
      rings.push({ g, ends, n });
    }
    const one = new (first.isPoints ? T.Points : T.Mesh)(g, mixed ? allInOne() : first.material);
    one.castShadow = mixed?.lit || first.castShadow;
    one.receiveShadow = mixed?.lit || first.receiveShadow;
    one.renderOrder = first.renderOrder;
    one.raycast = () => {};
    all.add(one);
    yield;
  }
  for (const o of hidden) o.visible = o.matrixAutoUpdate = false;
  return { all, rings, hidden };
}
/** The same, a little at a time: { all } at the end. Nothing is hidden before that. */
export const welding = (groups, most = Infinity) => gather([groups], most);
/** Their halos, their pools of light and their panes, in a stroke each. */
export const weldingGlow = (groups) => gather([groups], Infinity, false, true);
const finish = (steps) => {
  let last;
  while (!(last = steps.next()).done);
  return last.value;
};
export const weld = (groups, most = Infinity) => finish(welding(groups, most)).all;
/** Something that only moves as a whole, just made and not put anywhere yet: drawn in as few strokes as can be. */
export function inOnePiece(g) {
  const { all } = finish(gather([[g]], Infinity)),
    glow = finish(gather([[g]], Infinity, false, true)).all;
  for (const o of [all, glow]) if (o.children.length) g.add(o);
  return g;
}
/** How far a square can be from the middle, in squares, on each side. */
const REACH = 32;
/** In triangles; and by how many squares, on each side, those are drawn together. */
const SPARSE = 1000,
  WIDER = 4;
/** What never moves over a wide ground: these batches as one, in squares of that size, so that only those in sight are drawn. */
export function strew(batches, size) {
  if (!allInOne()) {
    const all = new T.Group();
    return all.add(...batches.map((b) => b.group()));
  }
  const at = new Int16Array(4 * REACH * REACH).fill(-1),
    counts = [],
    piles = [];
  for (const b of batches)
    for (const k of Object.keys(b.bk)) {
      const said = stuffIn(MAT[k]);
      if (!said) continue;
      const pile = b.bk[k],
        P = pile.p,
        n = pile.len / 3,
        whose = new Uint8Array(n),
        by = 1 / 3 / size;
      for (let i = 0, q = 0; i < n; i++, q += 9) {
        const s = (Math.floor((P[q] + P[q + 3] + P[q + 6]) * by) + REACH) * 2 * REACH + Math.floor((P[q + 2] + P[q + 5] + P[q + 8]) * by) + REACH;
        if (at[s] < 0) at[s] = counts.push(0) - 1;
        whose[i] = at[s];
        counts[at[s]]++;
      }
      piles.push({ pile, whose, said });
      delete b.bk[k];
    }
  // Where there is next to nothing but grass, by wider squares: a stroke costs as much for a tuft as for a street.
  const wide = new Map(),
    into = counts.map((_, i) => i);
  for (let s = 0; s < at.length; s++) {
    const i = at[s];
    if (i < 0 || counts[i] > SPARSE) continue;
    const k = [s / 2 / REACH, s % (2 * REACH)].map((v) => Math.floor(v / WIDER)).join();
    if (!wide.has(k)) wide.set(k, i);
    else {
      into[i] = wide.get(k);
      counts[into[i]] += counts[i];
      counts[i] = 0;
    }
  }
  const squares = counts.map((c) => ({ p: new Float32Array(c * 9), n: new Int8Array(c * 12), c: new Uint16Array(c * 12), u: new Float32Array(c * 6), len: 0 }));
  for (const { pile, whose, said } of piles) {
    const { p, n, c, u } = pile,
      alpha = said.code == null ? null : codeAlpha(said.code);
    for (let i = 0, from = 0; i < whose.length; i++)
      for (const to = squares[into[whose[i]]], end = from + 3; from < end; from++) {
        const v = to.len++,
          f = from * 3,
          g = from * 4,
          a = v * 3,
          b = v * 4;
        to.p[a] = p[f];
        to.p[a + 1] = p[f + 1];
        to.p[a + 2] = p[f + 2];
        to.n[b] = n[g];
        to.n[b + 1] = n[g + 1];
        to.n[b + 2] = n[g + 2];
        to.c[b] = c[g];
        to.c[b + 1] = c[g + 1];
        to.c[b + 2] = c[g + 2];
        to.c[b + 3] = alpha ?? codeAlpha(plainCode(c[g + 3]));
        if (!u) continue;
        to.u[v * 2] = u[from * 2] * said.scale;
        to.u[v * 2 + 1] = u[from * 2 + 1] * said.scale;
      }
  }
  const all = new T.Group();
  for (const { p, n, c, u } of squares) {
    if (!p.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(p, 3));
    g.setAttribute("normal", new T.BufferAttribute(n, 4, true));
    g.setAttribute("color", new T.BufferAttribute(c, 4, true));
    g.setAttribute("uv", new T.BufferAttribute(u, 2));
    const m = new T.Mesh(g, allInOne());
    m.castShadow = m.receiveShadow = true;
    m.raycast = () => {};
    all.add(m);
  }
  // Their halos, their pools of light and their panes, in a stroke each.
  const rest = batches.map((b) => b.group()),
    glow = finish(weldingGlow(rest));
  for (const o of glow.hidden) {
    o.parent.remove(o);
    o.geometry.dispose();
  }
  all.add(glow.all, ...rest.filter((g) => g.children.length));
  return all;
}
/** All around a room: `only(seen)` shows the sides that are seen, side by side as they always are from anywhere. */
export function* weldAround(sides) {
  const { all, rings } = yield* gather(sides, Infinity, true);
  let shown = "";
  all.userData.only = (seen) => {
    const now = seen.map(Number).join("");
    if (now == shown) return;
    shown = now;
    const every = seen.every(Boolean),
      N = seen.length,
      first = every ? 0 : seen.findIndex((s, i) => s && !seen[(i + N - 1) % N]);
    let last = first;
    while (!every && seen[(last + 1) % N] && last - first < N) last++;
    for (const { g, ends, n } of rings) {
      const start = first > 0 ? ends[first - 1] : 0,
        end = last < N ? ends[last] : ends[last - N] + n;
      if (every) g.setDrawRange(0, n);
      else g.setDrawRange(start, first < 0 ? 0 : end - start);
    }
  };
  return all;
}
