import * as T from "three";
import { FURNITURE } from "../domain/catalog";
import { FLOORS, INSIDE_COLORS, ROOM } from "../domain/house";
import { carried } from "./bag";
import { Batch, DG, MAT, shade } from "./bricks";
import { gnome } from "./gnome";
import { goatModel } from "./goat";
import { pieceModel } from "./furniture";
import { houseModel } from "./houses";
import { isScene, keepsake } from "./keepsakes";
import { awayFromLamps } from "./lamplight";
import { villager } from "./people";
import { SEASONS } from "./seasons";
import { world } from "./state";
import { gardenModel } from "./yard";

/** Small pictures of a model, for the panels and for a member's photo. A second, tiny renderer draws them; it goes when nobody needs it. */
let studio = null;
const kept = new Map();

function open() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene();
  const sun = new T.DirectionalLight("#fff0dc", 1.5);
  sun.position.set(-3, 6, 5);
  scene.add(new T.HemisphereLight("#eaf0ff", "#b59a8a", 0.8), sun);
  return { renderer, scene, lens: new T.PerspectiveCamera(20, 1, 0.1, 200) };
}

/** `make` gives the model; `a` turns around it, `p` looks from above, `zoom` frames; `head`: only the head, whole, with air around it for a round photo. */
export function picture(key, make, { a = 0.55, p = 0.35, zoom = 1.02, head = false, size = 170 } = {}) {
  const at = `${size}|${key}`;
  if (kept.has(at)) return kept.get(at);
  studio ??= open();
  const { renderer, scene, lens } = studio;
  renderer.setSize(size, size, false);
  const g = make();
  g.traverse((o) => {
    if (o.isPoints || o.material == MAT.po) o.visible = false;
  });
  scene.add(g);
  const box = new T.Box3().setFromObject((head && g.userData.head) || g),
    c = box.getCenter(new T.Vector3()),
    s = box.getSize(new T.Vector3()),
    d = head ? (Math.max(s.x, s.y) * zoom) / 2 / Math.tan(Math.PI / 18) + s.z / 2 : (s.length() / 2 / Math.sin(Math.PI / 18)) * 0.8 * zoom;
  lens.position.set(c.x + Math.sin(a) * Math.cos(p) * d, c.y + Math.sin(p) * d, c.z + Math.cos(a) * Math.cos(p) * d);
  lens.lookAt(c);
  awayFromLamps(() => renderer.render(scene, lens));
  scene.remove(g);
  const url = renderer.domElement.toDataURL();
  g.traverse((o) => {
    if (o.geometry && o.geometry != DG) o.geometry.dispose();
  });
  if (kept.size > 400) kept.clear();
  kept.set(at, url);
  return url;
}

/** A villager, whole or framed on the head. */
export const portrait = (look, options = {}) =>
  picture(
    "p" + JSON.stringify([look, options]),
    () => villager(look),
    options.head ? { a: 0.35, p: 0.06, zoom: 1.22, ...options } : { a: 0.35, p: 0.1, zoom: 1.02, ...options },
  );

/** A piece of furniture (« in ») or of a garden (« out »). */
export const pieceThumb = (where, k, c = 0, t, b, s, n) =>
  picture(`${where}|${k}|${c}|${t}|${b}|${s}|${n}|${world.season}`, () => (where == "in" ? pieceModel({ k, x: 0, y: 0, c, r: 0, t, b, s, n }) : gardenModel({ k, c, r: 0, t, b, n }, SEASONS[world.season])), { size: 120, ...(where == "in" && FURNITURE[k]?.wall && { a: 0.28, p: 0.08 }) });
/** A page of the album. */
export const keepThumb = (k) => picture("k" + k, () => keepsake(k), { size: 220, a: isScene(k) ? 0.35 : 0.3, p: isScene(k) ? 0.16 : 0.42, zoom: 1.12 });
/** Something carried in the bag. */
export const bagThumb = (k) => picture("b" + k, () => carried(k), { size: 160, a: 0.4, p: 0.3, zoom: 0.92 });
/** A goat of the meadow. */
export const goatThumb = (look) => picture("g" + JSON.stringify(look), () => goatModel(look), { size: 260, a: 0.95, p: 0.14, zoom: 0.8 });
/** A garden gnome; `size` for the one being painted. */
export const gnomeThumb = (code, size = 150, a = 0.42) =>
  picture(`n${code}|${a}`, () => {
    const b = new Batch();
    gnome(b, code);
    return b.group();
  }, { size, a, p: 0.13, zoom: 1.1 });
/** A whole house, from its front. */
export const houseThumb = (house, size = 140) => picture("h" + JSON.stringify(house) + world.season, () => houseModel(house, { ...SEASONS[world.season], lit: 0, off: 1 }), { size, a: 0.45, p: 0.42 });
/** The living room, as it is furnished. */
export const insideThumb = (house) => {
  const a = house.rooms.find((r) => r.t == "salon") ?? house.rooms[0],
    here = house.items.filter((o) => Math.floor(o.x / ROOM) == a.x && Math.floor(o.y / ROOM) == a.y);
  return picture(
    "i" + JSON.stringify([a, here]),
    () => {
      const G = new T.Group(),
        b = new Batch(),
        c = INSIDE_COLORS[a.w];
      b.box(0, 0, -0.1, ROOM, ROOM, 0.1, FLOORS[a.f].c, "pl", 0).box(-0.12, -0.12, -0.1, ROOM + 0.12, 0.12, 2.6, c, "pl", 0).box(-0.12, 0, -0.1, 0.12, ROOM, 2.6, shade(c, 0.9), "pl", 0);
      G.add(b.group());
      for (const o of here) {
        const g = pieceModel(o);
        g.position.set(o.x - a.x * ROOM, 0, o.y - a.y * ROOM);
        G.add(g);
      }
      return G;
    },
    { size: 300, a: 0.72, p: 0.5, zoom: 0.86 },
  );
};

export function closeStudio() {
  studio?.renderer.dispose();
  studio?.renderer.forceContextLoss();
  studio = null;
}
