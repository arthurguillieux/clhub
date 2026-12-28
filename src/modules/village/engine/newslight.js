import * as T from "three";
import { bas, Batch, still } from "./bricks";

/** News I haven't read: the board of the square is edged with light, that breathes slowly, until I have opened it. */
const EDGE = bas(),
  GLOW = bas({ transparent: true, opacity: 0.3, depthWrite: false });
let lit = null;

/** Around the board `g`, before it is put in its place. */
export function edgeWithLight(g) {
  const { min, max } = new T.Box3().setFromObject(g),
    [x0, x1, y] = [min.x - 0.05, max.x + 0.05, max.z],
    // From under the board, not from the foot of its posts, to its top.
    [z0, z1] = [0.44, max.y + 0.06],
    P = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  lit = new T.Group();
  for (const [r, c, mat] of [[0.055, "#fff0b8", EDGE], [0.17, "#ffc53d", GLOW]]) {
    const b = new Batch();
    P.forEach((p, i) => b.rod(p, P[(i + 1) % 4], r, c, "on", 10).sph(...p, r, c, "on", 1, 1, 1, 10));
    const f = b.group();
    f.traverse((o) => o.isMesh && ((o.material = mat), (o.castShadow = o.receiveShadow = false)));
    lit.add(f);
  }
  const b = new Batch();
  for (const p of P) b.halo(...p, 1.9, "#6a4a12");
  lit.add(b.group());
  g.add(lit);
}
export function newsLife(t) {
  if (!lit?.parent) return;
  const k = still ? 0.7 : 0.5 + 0.5 * Math.sin(t * 0.0021);
  GLOW.opacity = 0.16 + k * 0.32;
  EDGE.color.setScalar(0.86 + k * 0.14);
}
