import * as T from "three";
import { shadow } from "./actors";
import { veilStuff } from "./aura";
import { HALO, MAT, PUFF, allInOne, bas, blank, tex } from "./bricks";
import { mistless } from "./horizon";
import { YARN } from "./knit";
import { SHADE } from "./train";
import { PLAIN } from "./woods";

/**
 * A crumb of each stuff the village is always made of, for the graphics card to prepare while it is being built
 * (programs.js › askAhead). Forgetting one breaks nothing: it is only waited for at the end, as all of them used to be.
 */
let crumbs = null;
export function samples() {
  if (crumbs) return crumbs;
  const four = blank(new T.PlaneGeometry()),
    three = new T.PlaneGeometry(),
    none = new T.PlaneGeometry();
  three.setAttribute("color", new T.BufferAttribute(new Float32Array(12), 3));
  const of = (m, g = four) => new T.Mesh(g, m),
    dot = (m) => new T.Points(three, m),
    // Someone knitted: all that counts is that joints move them.
    knitted = Object.assign(of(YARN), { isSkinnedMesh: true, skeleton: { bones: [] } }),
    map = tex(() => {}, 1, 2),
    all = allInOne();
  crumbs = [
    ...[MAT.m, MAT.on, MAT.pl, MAT.po, MAT.gs, PLAIN, SHADE, mistless(MAT.m, true), mistless(MAT.on, true)].map((m) => of(m)),
    // A painting, a sign, those that light up by themselves.
    of(bas({ map, toneMapped: false })),
    of(veilStuff(), none),
    of(shadow.material, none),
    dot(HALO),
    dot(PUFF),
    knitted,
  ];
  if (all) crumbs.push(of(all));
  return crumbs;
}
