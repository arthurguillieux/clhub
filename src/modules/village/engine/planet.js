import * as T from "three";
import { CENTRE, radiusOf, roundness, wholePlanet } from "../domain/planet";
import { Batch, clamp, linear, still, uB, uG } from "./bricks";
import { fit, lens, space, target, view, wholeDistance } from "./space";
import { world } from "./state";

/**
 * Going back further than the whole village, the ground curves until it closes: a little planet, its clouds, its moon and the
 * stars. Only the picture is bent (domain/planet.ts); nobody moves. Letting go halfway, one goes on to the end or comes back.
 */
const HALF = (lens.fov * Math.PI) / 360;
const SETTLE_MS = 260;

let sight = null; // the stars, the moon, the clouds and what is on the other side
let amount = 0;
let outward = false;
let asked = -1e9;
/** Where one was looking from, to find it again. */
let before = null;

const inVillage = () => world.scene.t == "village" && !world.edit;
/** The furthest one sees the village flat: beyond, a phone would only show the night. */
const edge = () => Math.min(wholeDistance() * 1.2, 165);
const top = () => wholePlanet(radiusOf(world.bounds), HALF, world.width / world.height);
export const farthest = () => (inVillage() ? Math.max(top(), edge() * 1.25) : wholeDistance() * 1.2);
/** On the way there, or there. */
export const aloft = () => inVillage() && target.d > edge() * 1.001;

/** Closer or further, by the wheel, the fingers or the buttons. */
export function pull(d) {
  if (world.scene.t == "livres") return void (target.d = d);
  outward = d > target.d;
  asked = performance.now();
  target.d = clamp(d, 7, farthest());
}
/** Back to the ground, where I am. */
export function land() {
  if (before) Object.assign(target, before);
  before = null;
  fit();
}

/** Let go halfway: true when a flight begins. */
export function settle(t, held) {
  if (!aloft()) return false;
  if (held || t - asked < SETTLE_MS) return false;
  const high = farthest();
  if (target.d >= high) {
    if (!still) target.a += 0.0009;
    return false;
  }
  target.d = outward ? high : edge() * 0.97;
  return true;
}

function build() {
  const G = new T.Group();
  // Stars.
  const n = 900,
    p = [],
    s = [],
    c = [],
    tints = ["#ffffff", "#ffffff", "#cfe0ff", "#ffe9c4", "#ffd0c0"].map(linear);
  for (let i = 0; i < n; i++) {
    const z = Math.random() * 2 - 1,
      a = Math.random() * 6.283,
      r = Math.sqrt(1 - z * z),
      q = tints[(Math.random() * tints.length) | 0];
    p.push(Math.cos(a) * r * 900, z * 900, Math.sin(a) * r * 900);
    s.push(Math.random() < 0.06 ? 6 + Math.random() * 4 : 2.2 + Math.random() * 2.6);
    c.push(q.r, q.g, q.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("s", new T.Float32BufferAttribute(s, 1));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  const stars = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { w: { value: 0 }, t: { value: 0 }, z: { value: 1 } },
      vertexShader:
        "attribute float s;uniform float t,z;varying vec3 c;varying float a;void main(){c=color;a=.72+.28*sin(t*(.6+s*.3)+position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*z;}",
      fragmentShader: "uniform float w;varying vec3 c;varying float a;void main(){float q=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c*a*w*min(1.,q*1.6),1.);}",
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  // A light mist around it, the colour of the sky.
  const mist = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { w: { value: 0 }, k: { value: new T.Color() } },
      vertexShader: "varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform float w;uniform vec3 k;varying vec2 u;void main(){float r=length(u)*1.5;float a=r<1.?1.:max(0.,1.-(r-1.)*2.);gl_FragColor=vec4(k*a*a*a*.6*w,1.);}",
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mist.renderOrder = -5;
  // The moon, and on the moon… a tent with its lamp on.
  const moon = new T.Group(),
    grey = new T.MeshLambertMaterial({ color: "#b9b5ac", emissive: "#23232e" }),
    dark = new T.MeshLambertMaterial({ color: "#8f8b85", emissive: "#1c1c26" });
  moon.add(new T.Mesh(new T.SphereGeometry(5, 20, 14), grey));
  for (const [x, y, z, r] of [[0.3, 0.5, 0.82, 1.3], [-0.55, 0.1, 0.83, 0.9], [0.62, -0.35, 0.7, 1], [-0.2, -0.65, 0.73, 0.7], [-0.3, 0.75, 0.58, 0.6]]) {
    const m = new T.Mesh(new T.SphereGeometry(r, 12, 8), dark);
    m.position.set(x, y, z).normalize().multiplyScalar(5 - r * 0.86);
    moon.add(m);
  }
  const tent = new T.Mesh(new T.ConeGeometry(0.75, 1.1, 4), new T.MeshLambertMaterial({ color: "#ff8a4a", emissive: "#a8461c" })),
    lamp = new T.Mesh(new T.SphereGeometry(0.2, 8, 6), new T.MeshBasicMaterial({ color: "#fff0b0" }));
  tent.position.set(0.4, 5.4, 0.9);
  lamp.position.set(1.5, 5.1, 1.2);
  moon.add(tent, lamp);
  // Clouds, all together around the top.
  const b = new Batch();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 16 + ((i * 17) % 47),
      [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    for (let k = 0; k < 6; k++) b.sph(x + Math.cos(k * 1.05) * (k ? 1.7 : 0), y + Math.sin(k * 1.05) * (k ? 1.4 : 0), k ? 0 : 0.5, (k ? 1.1 : 1.7) + ((k * 7 + i) % 3) * 0.2, "#ffffff", "m", 1.2, 1.2, 0.6, 12);
  }
  const clouds = b.group();
  // On the other side of the world, a lighthouse. Nobody knows whose.
  const l = new Batch();
  l.cyl(0, 0, -0.3, 2.6, 3.4, 0.9, "#8d8a86", "m", 9);
  for (let i = 0; i < 5; i++) l.cyl(0, 0, 0.6 + i * 1.5, 1.25 - i * 0.13, 1.38 - i * 0.13, 1.5, i % 2 ? "#ffffff" : "#d9343f", "m", 12);
  l.cyl(0, 0, 8.1, 1.1, 1.1, 0.2, "#3a3a44", "m", 12);
  l.cyl(0, 0, 8.3, 0.55, 0.55, 0.9, "#ffe9a0", "on", 8);
  l.cyl(0, 0, 9.2, 0, 0.85, 0.7, "#d9343f", "m", 12);
  const lighthouse = l.group(),
    s2 = new Batch();
  s2.sph(0, 0, 0, 0.95, "#fff3bd", "on", 1, 1, 1, 10);
  const beam = s2.group();
  G.add(stars, mist, moon, clouds, lighthouse, beam);
  G.traverse((m) => {
    m.castShadow = m.receiveShadow = false;
    m.frustumCulled = false;
    m.raycast = () => {};
  });
  return { G, stars, mist, moon, clouds, lighthouse, beam };
}

/** What the camera must see is bent, so what it thinks is out of sight may not be. */
let culled = [];
function seeAll(yes) {
  if (yes)
    space.traverse((m) => {
      if (!m.frustumCulled) return;
      m.frustumCulled = false;
      culled.push(m);
    });
  else {
    for (const m of culled) m.frustumCulled = true;
    culled = [];
  }
}

const eye = new T.Vector3();
/** Moves the camera back from the ground to the middle of the planet, and bends the world. To be called once it is placed. */
export function planetLife(t, sky, ratio) {
  const w = inVillage() ? roundness(view.d, edge(), farthest()) : 0;
  if (!w) {
    if (!amount) return 0;
    amount = 0;
    uG.value.z = 0;
    seeAll(false);
    if (sight) space.remove(sight.G);
    lens.near = 0.5;
    lens.far = 400;
    sky.renderOrder = 0;
    sky.material.depthWrite = true;
    sky.material.color.setScalar(1);
    return 0;
  }
  sight ??= build();
  if (!amount) {
    before ??= { a: target.a, p: target.p };
    space.add(sight.G);
    seeAll(true);
    lens.far = 1400;
    sky.renderOrder = -10;
    sky.material.depthWrite = false;
  }
  amount = w;
  const R = radiusOf(world.bounds),
    mix = (a, b) => a + (b - a) * w,
    { stars, mist, moon, clouds, lighthouse, beam } = sight;
  uG.value.set(CENTRE.x, CENTRE.y, w / R);
  uB.value.y *= 1 - w;
  lens.near = mix(0.5, 20);
  // From higher up than on the ground, for the village to be seen on its ball.
  const p = Math.min(1.4, view.p + 0.34 * w),
    cp = Math.cos(p);
  eye.set(mix(view.x, CENTRE.x), mix(0.8, -R), mix(view.y, CENTRE.y));
  lens.position.set(eye.x + Math.sin(view.a) * cp * view.d, eye.y + Math.sin(p) * view.d, eye.z + Math.cos(view.a) * cp * view.d);
  lens.lookAt(eye);
  lens.updateProjectionMatrix();
  lens.updateMatrixWorld();
  space.fog.near += w * 900;
  space.fog.far += w * 900;
  sky.position.copy(lens.position);
  sky.material.color.setScalar(1 - 0.93 * Math.min(1, w * 1.4));

  const s = still ? 0 : t * 0.001;
  stars.position.copy(lens.position);
  Object.assign(stars.material.uniforms.w, { value: Math.min(1, w * 1.5) });
  stars.material.uniforms.t.value = s;
  stars.material.uniforms.z.value = ratio;
  mist.position.copy(eye);
  mist.quaternion.copy(lens.quaternion);
  mist.scale.setScalar(R * 1.5 * 1.06);
  mist.material.uniforms.w.value = w * w;
  mist.material.uniforms.k.value.copy(space.fog.color).lerp(new T.Color("#7fb2ff"), 0.55);
  // The moon stays in the corner of the eye, above a tall screen, beside a wide one.
  const tall = world.width < world.height,
    [mx, my] = tall ? [0.5, 1.75] : [1.6, 0.72];
  moon.position
    .set(R * mx * (1 + Math.sin(s * 0.05) * 0.06), R * my + (1 - w) * 90, -R * 0.4)
    .applyQuaternion(lens.quaternion)
    .add(eye);
  moon.quaternion.copy(lens.quaternion);
  moon.rotateZ(-0.35);
  moon.rotateY(Math.sin(s * 0.12) * 0.35);
  // The clouds come down into place, then go round.
  clouds.position.set(CENTRE.x, 11 + (1 - w) * 70, CENTRE.y);
  clouds.rotation.y = s * 0.018;
  clouds.visible = w > 0.25;
  lighthouse.position.set(CENTRE.x - 52, 0, CENTRE.y + 36);
  beam.position.set(CENTRE.x - 52, 8.75, CENTRE.y + 36);
  beam.visible = still || (s * 0.55) % 1 < 0.22;
  return w;
}
