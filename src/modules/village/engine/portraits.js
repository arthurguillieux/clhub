import * as T from "three";
import { DG, MAT } from "./bricks";
import { pieceModel } from "./furniture";
import { houseModel } from "./houses";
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
  renderer.render(scene, lens);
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
export const pieceThumb = (where, k, c = 0, t, b) =>
  picture(`${where}|${k}|${c}|${t}|${b}|${world.season}`, () => (where == "in" ? pieceModel({ k, x: 0, y: 0, c, r: 0, t, b }) : gardenModel({ k, c, r: 0, t, b }, SEASONS[world.season])), { size: 120 });
/** A whole house, from its front. */
export const houseThumb = (house) => picture("h" + JSON.stringify(house) + world.season, () => houseModel(house, { ...SEASONS[world.season], lit: 0, off: 1 }), { size: 140, a: 0.45, p: 0.42 });

export function closeStudio() {
  studio?.renderer.dispose();
  studio?.renderer.forceContextLoss();
  studio = null;
}
