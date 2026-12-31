import * as T from "three";
import { lampLit } from "./lamplight";
/** The books of the wing of the Bear: a bookcase in three versions, made of real books near by; farther, its own picture. */

/** Mist that gathers with the storeys, above and below, and hardly at all across the room: up there and down there, the library goes on until one can't see it any more. */
export const misty = (m) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <fog_vertex>", `#ifdef USE_FOG
  vec4 far_=vec4(position,1.);
  #ifdef USE_INSTANCING
  far_=instanceMatrix*far_;
  #endif
  far_=modelMatrix*far_;fogDepth=isPerspectiveMatrix(projectionMatrix)?abs(far_.y-cameraPosition.y)+max(0.,-mvPosition.z-abs(far_.y-cameraPosition.y))*.22:0.;
#endif`,
    );
    lampLit(s);
  };
  m.customProgramCacheKey = () => "misty";
  return m;
};
export const W = 2.5, H = 4.6, DEEP = 0.46;
export const lin = (c) => new T.Color(c).convertSRGBToLinear();
export const dice = (s) => {
  let n = (s * 7919 + 13) % 2147483646 + 1;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
};
/** Boxes, tubes and balls of all colours, in one geometry. */
export class Kit {
  P = [];
  N = [];
  C = [];
  tri(a, b, c, n, col) {
    for (const v of [a, b, c]) this.P.push(...v);
    for (let i = 0; i < 3; i++) {
      this.N.push(...n);
      this.C.push(col.r, col.g, col.b);
    }
    return this;
  }
  quad(a, b, c, d, n, col) { return this.tri(a, b, c, n, col).tri(a, c, d, n, col); }
  /** x, y, z: its middle, but its foot for y. `skip`: faces nobody sees. */
  box(x, y, z, w, h, d, c, { skip = "", tilt = 0, ry = 0, m = null } = {}) {
    const col = typeof c == "string" ? lin(c) : c, [X, Z] = [w / 2, d / 2], s = Math.sin(tilt), k = Math.cos(tilt), S = Math.sin(ry), K = Math.cos(ry);
    const at = (a, b, e) => {
      const [u, v] = [a * k - b * s, a * s + b * k];
      const q = [x + u * K + e * S, y + v, z - u * S + e * K];
      return m ? new T.Vector3(...q).applyMatrix4(m).toArray() : q;
    };
    const no = (a, b, e) => {
      const [u, v] = [a * k - b * s, a * s + b * k];
      const q = new T.Vector3(u * K + e * S, v, -u * S + e * K);
      return (m ? q.transformDirection(m) : q).toArray();
    };
    const f = { f: [[-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z], [0, 0, 1]], b: [[X, 0, -Z], [-X, 0, -Z], [-X, h, -Z], [X, h, -Z], [0, 0, -1]], r: [[X, 0, Z], [X, 0, -Z], [X, h, -Z], [X, h, Z], [1, 0, 0]], l: [[-X, 0, -Z], [-X, 0, Z], [-X, h, Z], [-X, h, -Z], [-1, 0, 0]], t: [[-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], [0, 1, 0]], u: [[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z], [0, -1, 0]] };
    for (const [n, q] of Object.entries(f)) if (!skip.includes(n)) this.quad(at(...q[0]), at(...q[1]), at(...q[2]), at(...q[3]), no(...q[4]), col);
    return this;
  }
  add(g, m, c) {
    const q = g.index ? g.toNonIndexed() : g.clone();
    q.applyMatrix4(m);
    const col = lin(c), p = q.attributes.position.array, n = q.attributes.normal.array;
    for (let i = 0; i < p.length; i++) {
      this.P.push(p[i]);
      this.N.push(n[i]);
    }
    for (let i = 0; i < p.length / 3; i++) this.C.push(col.r, col.g, col.b);
    return this;
  }
  ball(x, y, z, r, c, sx = 1, sy = 1, sz = 1, n = 10) {
    return this.add(new T.SphereGeometry(r, n, Math.ceil(n * 0.7)), new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(sx, sy, sz)), c);
  }
  tube(x, y, z, r0, r1, h, c, n = 10) {
    return this.add(new T.CylinderGeometry(r1, r0, h, n), new T.Matrix4().makeTranslation(x, y + h / 2, z), c);
  }
  rod(a, b, r, c, n = 7) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
    return this.add(new T.CylinderGeometry(r, r, d.length(), n, 1, true), new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)), c);
  }
  geo() {
    const g = new T.BufferGeometry();
    for (const [k, a] of [["position", this.P], ["normal", this.N], ["color", this.C]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    return g;
  }
}
const SPINES = ["#1f3f7d", "#2550a4", "#16305f", "#2f5fae", "#7a1f2c", "#93303a", "#5a1622", "#1f5a42", "#2c7355", "#8a5a24", "#b0782f", "#5e3a20", "#e3d3ae", "#cdb98c", "#3a2a4f", "#28303f", "#a3512a", "#d8c08a"],
  GOLD = "#e0b04a";
const WOOD = ["#5a3319", "#4a2913", "#3a1f0e"];
/** `hole`: the middle shelf has lost its books: one looks between them. */
export function bookcase(seed, hole = false) {
  const k = new Kit(), r = dice(seed), rows = 7, foot = 0.34, step = (H - foot - 0.2) / rows, in_ = W - 0.16;
  k.box(0, 0, 0, W, foot, DEEP, WOOD[1], { skip: "bu" }).box(0, H - 0.2, 0.01, W, 0.2, DEEP + 0.06, WOOD[0], { skip: "b" }).box(0, 0.06, DEEP / 2 + 0.005, W - 0.3, foot - 0.14, 0.02, WOOD[0], { skip: "b" });
  for (const s of [-1, 1]) k.box(s * (W / 2 - 0.04), foot, 0.01, 0.08, H - foot - 0.2, DEEP + 0.03, WOOD[0], { skip: "btu" }).box(s * (W / 2 - 0.04), H - 0.36, 0.05, 0.12, 0.1, DEEP + 0.02, GOLD, { skip: "bt" });
  if (hole) {
    for (const [y, h] of [[foot, step * 2], [foot + step * 5, step * 2]]) k.box(0, y, -DEEP / 2 + 0.02, W, h, 0.02, "#1a0d06", { skip: "brltu" });
    for (const s of [-1, 1]) k.box(s * W * 0.42, foot, -DEEP / 2 + 0.02, W * 0.16, step * rows, 0.02, "#1a0d06", { skip: "brltu" });
  }
  else k.box(0, foot, -DEEP / 2 + 0.02, W, H - foot - 0.2, 0.02, "#1a0d06", { skip: "brltu" });
  for (let i = 0; i < rows; i++) {
    const y = foot + i * step, open = hole && i > 1 && i < 5;
    if (!open || i == 2) k.box(0, y - 0.045, 0, in_, 0.045, DEEP - 0.02, WOOD[1], { skip: "bl" });
    let x = -in_ / 2 + 0.01;
    const end = in_ / 2 - 0.02;
    while (x < end - 0.04) {
      if (open && Math.abs(x) < W * 0.36) {
        x += 0.05;
        continue;
      }
      const run = r();
      if (run < 0.05) {
        x += 0.06 + r() * 0.12;
        continue;
      }
      if (run < 0.09 && x < end - 0.4 && !open) {
        // a pile, lying flat
        let h = 0;
        for (let n = 2 + r() * 3; n > 0; n--) {
          const t = 0.05 + r() * 0.05;
          k.box(x + 0.18, y + h, 0.02, 0.32 + r() * 0.05, t, 0.3, SPINES[(r() * SPINES.length) | 0], { skip: "bu" });
          h += t;
        }
        x += 0.4;
        continue;
      }
      const w = 0.045 + r() * r() * 0.1,
        h = step * (0.62 + r() * 0.26),
        d = 0.28 + r() * 0.08,
        c = SPINES[(r() * SPINES.length) | 0],
        lean = run < 0.14 ? 0.16 : 0,
        col = lin(c).multiplyScalar(0.8 + r() * 0.45),
        z = -0.06 + d / 2 - 0.1;
      k.box(x + w / 2 + (lean ? 0.06 : 0), y, z, w - 0.004, h, d, col, { skip: "bu" + (lean ? "" : r() < 0.6 ? "l" : ""), tilt: lean });
      if (r() < 0.55 && !lean) for (const u of r() < 0.5 ? [0.16, 0.8] : [0.72]) k.box(x + w / 2, y + h * u, z + d / 2 + 0.001, w - 0.006, 0.014 + r() * 0.02, 0.002, GOLD, { skip: "brltu" });
      x += w + (lean ? 0.1 : 0);
    }
  }
  return k.geo();
}
/** The picture of a bookcase, taken once with the light it has in the room. */
export function pictureOf(r, geo) {
  const t = new T.WebGLRenderTarget(768, 1408, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }),
    s = new T.Scene(),
    c = new T.OrthographicCamera(-W / 2, W / 2, H, 0, 0.1, 10);
  c.position.set(0, 0, 5);
  s.add(new T.HemisphereLight("#ffffff", "#8a8a9a", 0.86));
  const d = new T.DirectionalLight("#ffffff", 0.45);
  d.position.set(1, 3, 4);
  s.add(d, new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })));
  const was = [r.outputEncoding, r.toneMapping];
  r.outputEncoding = T.LinearEncoding;
  r.toneMapping = T.NoToneMapping;
  const tint = r.getClearColor(new T.Color()), seen = r.getClearAlpha();
  r.setClearColor("#000", 0);
  r.setRenderTarget(t);
  r.clear();
  r.render(s, c);
  r.setRenderTarget(null);
  r.setClearColor(tint, seen);
  [r.outputEncoding, r.toneMapping] = was;
  t.texture.anisotropy = 8;
  return t.texture;
}
/** Only the first `n` are there: the graphics card is sent those, not the room kept for more. */
export function shown(m, n) {
  m.count = n;
  for (const [what, size] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) if (what && n) {
    what.updateRange.count = n * size;
    what.needsUpdate = true;
  }
}
/** All the bookcases of a place: the nearest ones real, the others painted. `list`: [x, y, z, angle, version]. */
export function shelves(r, near = 46, most = 5200, wet = (m) => m) {
  const geos = [bookcase(3), bookcase(17), bookcase(71), bookcase(40, true)],
    real = wet(new T.MeshLambertMaterial({ vertexColors: true })),
    g = new T.Group();
  const flat = new T.PlaneGeometry(W, H);
  flat.translate(0, H / 2, DEEP / 2 - 0.05);
  const N = geos.map((q) => {
    const m = new T.InstancedMesh(q, real, near);
    m.frustumCulled = false;
    m.count = 0;
    g.add(m);
    return m;
  });
  const F = geos.map((q, i) => {
    const m = new T.InstancedMesh(flat, wet(new T.MeshLambertMaterial({ map: pictureOf(r, q), alphaTest: i == 3 ? 0.5 : 0 })), i == 3 ? 200 : most);
    m.frustumCulled = false;
    m.count = 0;
    g.add(m);
    return m;
  });
  const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);
  g.lay = (list, x, y, z) => {
    // From the nearest to the farthest: what is hidden behind another isn't painted.
    const d = list.map((q, i) => [(q[0] - x) ** 2 + ((q[1] + 1.5 - y) * 1.6) ** 2 + (q[2] - z) ** 2, i]).sort((a, b) => a[0] - b[0]);
    const n = [0, 0, 0, 0], f = [0, 0, 0, 0];
    d.forEach(([far, i], rank) => {
      const q = list[i];
      M.compose(V.set(q[0], q[1], q[2]), Q.setFromAxisAngle(UP, q[3]), ONE);
      const v = q[4];
      if (rank < near && far < 170) N[v].setMatrixAt(n[v]++, M); else F[v].setMatrixAt(f[v]++, M);
    });
    N.forEach((m, i) => shown(m, n[i]));
    F.forEach((m, i) => shown(m, f[i]));
  };
  return g;
}
