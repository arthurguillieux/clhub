import * as T from "three";
import { LUCENT, MAT } from "./bricks";

/**
 * Someone is made of several pieces, one for each joint, and each of them would be drawn on its own: with a street full of
 * people, children and animals, a phone can no longer keep up. Knitted, all that is plain in them is drawn in one stroke;
 * the joints stay where they are and move as before.
 */
export const YARN = Object.assign(MAT.m.clone(), { skinning: true, onBeforeCompile: MAT.m.onBeforeCompile, customProgramCacheKey: MAT.m.customProgramCacheKey });
/** Pieces that are knitted aren't drawn by themselves any more; whatever hangs from them still is. */
const HIDDEN = 31;

class Joints extends T.Skeleton {
  /** Those who don't move aren't sent again to the graphics card at each picture. */
  update() {
    const { bones, boneMatrices, boneTexture } = this;
    // three makes that picture after the first drawing: it still has to be sent once.
    let moved = this.sent != boneTexture;
    for (let i = 0, at = 0; i < bones.length; i++) {
      const { elements } = bones[i].matrixWorld;
      for (let j = 0; j < 16; j++, at++)
        if (Math.abs(boneMatrices[at] - elements[j]) > 1e-5) {
          boneMatrices[at] = elements[j];
          moved = true;
        }
    }
    if (!moved || !boneTexture) return;
    boneTexture.needsUpdate = true;
    this.sent = boneTexture;
  }
}
export function knit(g) {
  const parts = [];
  g.traverse((o) => o.isMesh && (o.material == MAT.m || o.material == MAT.on) && o.visible && !o.isSkinnedMesh && parts.push(o));
  if (parts.length < 2) return g;
  const n = parts.reduce((s, o) => s + o.geometry.attributes.position.count, 0),
    geo = new T.BufferGeometry(),
    joint = new Uint8Array(n * 4),
    hold = new Float32Array(n * 4);
  for (const k of ["position", "normal", "color"]) {
    const { array, itemSize, normalized } = parts[0].geometry.attributes[k],
      all = new array.constructor(n * itemSize);
    let at = 0;
    for (const o of parts) {
      const { array: its } = o.geometry.attributes[k];
      all.set(its, at);
      if (k == "color" && o.material == MAT.on) for (let i = at + 3; i < at + its.length; i += 4) all[i] = LUCENT;
      at += its.length;
    }
    geo.setAttribute(k, new T.BufferAttribute(all, itemSize, normalized));
  }
  let at = 0;
  parts.forEach((o, j) => {
    for (const end = at + o.geometry.attributes.position.count; at < end; at++) {
      joint[at * 4] = j;
      hold[at * 4] = 1;
    }
    o.layers.set(HIDDEN);
  });
  geo.setAttribute("skinIndex", new T.BufferAttribute(joint, 4));
  geo.setAttribute("skinWeight", new T.BufferAttribute(hold, 4));
  // Arms up, lying down or in the air: always within this.
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2.6);
  const one = new T.SkinnedMesh(geo, YARN),
    still = new T.Matrix4();
  // Each piece is already drawn around its own joint.
  one.bind(new Joints(parts, parts.map(() => still)), still);
  one.castShadow = false;
  one.receiveShadow = true;
  one.raycast = () => {};
  // With the body, that goes out of sight as a whole under a blanket (life.js).
  (g.userData.I ?? g).add(one);
  g.userData.knit = one;
  return g;
}
/** What it held on the graphics card; its shape goes with the others. */
export const unravel = (g) => g.userData.knit?.skeleton.dispose();
