import * as T from "three";

/**
 * What never moves is drawn together: one stroke for all that is made of the same stuff, instead of one for each piece of
 * furniture. The pieces themselves stay there, unseen, for whoever points at one.
 */
const turn = new T.Matrix3();
const SIZES = { position: 3, normal: 4, color: 4, uv: 2 };

/** `circle`: lists of groups, one after the other all around; one can then show some of them that are side by side. `most`: a shape with more points than that is worth a stroke of its own. */
function* gather(circle, most, round) {
  const piles = new Map();
  circle.forEach((groups, at) => {
    for (const g of groups) {
      g.updateMatrixWorld(true);
      g.traverseVisible((o) => {
        const m = o.material;
        if (!o.isMesh || m.isShaderMaterial || o.userData.cloth || (m.transparent && !m.userData.any)) return;
        const A = o.geometry.attributes;
        if (A.position.count > most) return;
        const k = [m.uuid, o.castShadow, o.receiveShadow, o.renderOrder, !!A.normal, !!A.color, !!A.uv].join();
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
    const [first] = pile[0],
      shapes = pile.map(([o]) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry)),
      n = shapes.reduce((s, g) => s + g.attributes.position.count, 0),
      into = {},
      g = new T.BufferGeometry();
    for (const k in SIZES)
      if (shapes[0].attributes[k]) {
        const { array, normalized } = shapes[0].attributes[k],
          a = k == "normal" ? new Int16Array(n * 4) : new array.constructor(n * SIZES[k]);
        into[k] = a;
        g.setAttribute(k, new T.BufferAttribute(a, SIZES[k], k == "normal" || normalized));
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
      if (into.normal) {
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
            l = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          m[b] = nx * l;
          m[b + 1] = ny * l;
          m[b + 2] = nz * l;
        }
      }
      for (const k of ["color", "uv"]) if (into[k]) into[k].set(A[k].array, at * SIZES[k]);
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
    const one = new T.Mesh(g, first.material);
    one.castShadow = first.castShadow;
    one.receiveShadow = first.receiveShadow;
    one.renderOrder = first.renderOrder;
    one.raycast = () => {};
    all.add(one);
    yield;
  }
  for (const o of hidden) o.visible = o.matrixAutoUpdate = false;
  return { all, rings };
}
export function weld(groups, most = Infinity) {
  const steps = gather([groups], most);
  let last;
  while (!(last = steps.next()).done);
  return last.value.all;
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
