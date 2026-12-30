import * as T from "three";
import { avatarColor, avatarInitial } from "@/core/ui/avatar";
import { Batch, shade } from "./bricks";
import { world } from "./state";
import { PLACES_IN } from "./temple";

/** The ring of the temple: whoever challenges someone plants their banner there, facing the other's. Both stay up until the game is played (data/circle.ts). */

const [cx, cy] = PLACES_IN.ring;
/** Around the ring, away from the way through it and from its two standards: [across, along], the pairs one behind the other. */
const ROWS = [-1.7, 1.7, -0.6, 0.6, -2.7, 2.7];
export const MOST = ROWS.length;
const POLE = "#3a2018",
  GOLD = "#e6b84a";

/** The first letter of who it stands for, on the cloth. */
const letters = new Map();
function letter(name) {
  const l = avatarInitial(name);
  if (!letters.has(l)) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#fff6e0";
    g.font = "800 96px " + (getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "Georgia") + ", Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(l, 64, 70);
    const map = new T.CanvasTexture(c);
    map.encoding = T.sRGBEncoding;
    letters.set(l, new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, toneMapped: false }));
  }
  return letters.get(l);
}
const sheet = new T.PlaneGeometry(0.42, 0.42);

function banner({ name }, side) {
  const b = new Batch(),
    c = avatarColor(name);
  b.cyl(0, 0, 0, 0.16, 0.2, 0.12, GOLD, "me", 12).cyl(0, 0, 0.1, 0.028, 0.032, 2.05, POLE, "m", 7).sph(0, 0, 2.2, 0.07, GOLD, "me").box(-0.32, -0.02, 2.02, 0.64, 0.04, 0.04, GOLD, "me", 0.01);
  // The cloth hangs in front of its pole, and waves a little.
  const f = (z) => 0.1 + Math.sin(z * 4 + side) * 0.035;
  for (let i = 0; i < 4; i++) {
    const [z0, z1] = [2.02 - i * 0.24, 2.02 - (i + 1) * 0.24];
    b.poly([[-0.28, f(z0), z0], [0.28, f(z0), z0], [0.28, f(z1), z1], [-0.28, f(z1), z1]], shade(c, i % 2 ? 1.08 : 0.94));
  }
  b.poly([[-0.28, f(1.06), 1.06], [0.28, f(1.06), 1.06], [0, f(0.84), 0.84]], c);
  const G = b.group(),
    l = new T.Mesh(sheet, letter(name));
  l.position.set(0, 1.56, 0.16);
  G.add(l);
  return G;
}

const group = new T.Group();
group.userData.kept = true;
let shown = null;
/** The banners of the moment; the scene keeps this group, what stands in it changes. */
export function banners() {
  if (shown == world.banners) return group;
  shown = world.banners;
  for (const g of [...group.children]) {
    group.remove(g);
    g.traverse((o) => o.geometry && o.geometry != sheet && o.geometry.dispose());
  }
  shown.slice(0, MOST).forEach((d, i) => {
    [d.host, d.guest].forEach((who, j) => {
      const g = banner(who, j);
      g.position.set(cx + (j ? 2.35 : -2.35), 0.02, cy + ROWS[i] * 0.95);
      // Turned towards whoever comes in, and a little towards the other.
      g.rotation.y = j ? -0.35 : 0.35;
      g.userData.t = "cercle";
      group.add(g);
    });
  });
  return group;
}
/** Over each banner, whose it is. */
export const bannerLabels = () =>
  world.banners.slice(0, MOST).flatMap((d, i) =>
    [d.host, d.guest].map((who, j) => ({ x: cx + (j ? 2.35 : -2.35), y: cy + ROWS[i] * 0.95, z: 2.45, n: who.name, t: "cercle", c: "zn", col: "#ffd27a", al: `${d.host.name} défie ${d.guest.name}` })),
  );
/** From anywhere in the ring. */
export const inTheRing = () => ({ x: cx - 0.5, y: cy - 0.5, rd: 3.3, t: "cercle", n: "Lancer un défi" });
