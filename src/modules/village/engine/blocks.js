import * as T from "three";
import { bend } from "./bricks";

/** The Minecraft room: whoever played there, as they were, in blocks. */

/** The skin a founder wore on the servers of the club, cut to what is worn (64 by 32, the old way: both arms and both legs alike). */
const SKIN = "data:image/png;base64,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";

let sheet = null;
function worn() {
  if (sheet) return sheet;
  const map = new T.TextureLoader().load(SKIN);
  map.magFilter = map.minFilter = T.NearestFilter;
  map.generateMipmaps = false;
  map.encoding = T.sRGBEncoding;
  return (sheet = bend(new T.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.85, side: T.DoubleSide })));
}
/** Seen from the front, flat: what one sees of him through the doorway. */
let front = null;
export function facing() {
  if (front) return front;
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 32;
  front = new T.CanvasTexture(c);
  front.magFilter = front.minFilter = T.NearestFilter;
  front.generateMipmaps = false;
  const img = new Image();
  img.onload = () => {
    const g = c.getContext("2d");
    for (const [u, v, w, h, x, y] of [[8, 8, 8, 8, 4, 0], [40, 8, 8, 8, 4, 0], [20, 20, 8, 12, 4, 8], [4, 20, 4, 12, 4, 20], [44, 20, 4, 12, 0, 8]]) g.drawImage(img, u, v, w, h, x, y, w, h);
    // The other arm and the other leg are the same ones, turned round.
    g.scale(-1, 1);
    for (const [u, v, w, h, x, y] of [[4, 20, 4, 12, 8, 20], [44, 20, 4, 12, 12, 8]]) g.drawImage(img, u, v, w, h, -x - w, y, w, h);
    front.needsUpdate = true;
  };
  img.src = SKIN;
  return front;
}
/** One part of the body, w by h by d pixels, its six faces cut from the sheet at (u, v); `flip`: the other arm, the other leg. */
function part(u, v, [w, h, d], flip, grown = 0) {
  const g = new T.BoxGeometry(w + grown, h + grown, d + grown),
    uv = g.attributes.uv,
    // As three makes a box: its sides at +x, -x, +y, -y, +z, -z. He faces +z: his left is at +x.
    cuts = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + 2 * d + w, v + d, w, h]];
  if (flip) [cuts[0], cuts[1]] = [cuts[1], cuts[0]];
  cuts.forEach(([x, y, a, b], f) => {
    const [l, r] = flip ? [x + a, x] : [x, x + a];
    [[l, y], [r, y], [l, y + b], [r, y + b]].forEach(([p, q], i) => uv.setXY(f * 4 + i, p / 64, 1 - q / 32));
  });
  return new T.Mesh(g, worn());
}
/** He stands as one does there: straight, one arm raised. Two blocks high for the head to touch; `size`: that of a pixel. */
export function statue(size = 0.085) {
  const g = new T.Group();
  const put = (m, x, y, z) => (m.position.set(x, y, z), g.add(m), m);
  put(part(16, 16, [8, 12, 4]), 0, 18, 0);
  put(part(0, 0, [8, 8, 8]), 0, 28, 0);
  put(part(32, 0, [8, 8, 8], false, 1), 0, 28, 0);
  put(part(0, 16, [4, 12, 4]), -2, 6, 0);
  put(part(0, 16, [4, 12, 4], true), 2, 6, 0);
  put(part(40, 16, [4, 12, 4], true), 6, 18, 0);
  // The right one holds something up: it turns at the shoulder.
  const arm = new T.Group();
  arm.position.set(-6, 22, 0);
  arm.rotation.x = -1.9;
  const held = part(40, 16, [4, 12, 4]);
  held.position.y = -4;
  arm.add(held);
  g.add(arm);
  g.scale.setScalar(size);
  return g;
}
