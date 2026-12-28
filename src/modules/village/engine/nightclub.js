import * as T from "three";
import { HALL, MID } from "../domain/hall";
import { bentVertex, still, uB, uG, uO } from "./bricks";
import { HALL_HIGH, WALLS, ogive } from "./greathall";
import { space } from "./space";
import { world } from "./state";

/**
 * The Agora as a night club: the lights go out, and what remains is drawn in light. Neon along the windows, the pillars
 * and the vault, a floor of glass tiles that follows the music, beams that sweep the room. For the code everyone tries
 * (shake.js) and for New Year's Eve (party.js). Colours glide into one another: nothing in here ever flashes.
 */

const HUE = `vec3 neon(float h) { vec3 c = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return c; }
  // From turquoise to pink through blue and violet, there and back.
  vec3 night(float h) { return neon(0.48 + 0.46 * abs(fract(h) * 2.0 - 1.0)); }`;
const LIGHT = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide };
/** `beat`: the music; `k`: how much of a party it is, from 0 to 1. Shared by all that shines. */
const beat = { value: 0 },
  k = { value: 0 };
const BEAMS = 6;
const spots = { value: Array.from({ length: BEAMS }, () => new T.Vector3()) };

// ───────── Neon ─────────

/** Ribbons of light along these lines, always turned towards the middle of the room. */
function ribbons(lines, wide, centre) {
  const at = [],
    uv = [],
    v = (p) => new T.Vector3(...p);
  for (const pts of lines) {
    let s = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [v(pts[i]), v(pts[i + 1])],
        along = b.clone().sub(a),
        l = along.length();
      const side = along.normalize().clone().cross(centre.clone().sub(a)).normalize().multiplyScalar(wide / 2);
      const q = [a.clone().add(side), b.clone().add(side), b.clone().sub(side), a.clone().sub(side)];
      for (const [j, x, y] of [[0, s, 1], [1, s + l, 1], [2, s + l, 0], [0, s, 1], [2, s + l, 0], [3, s, 0]]) {
        at.push(q[j].x, q[j].y, q[j].z);
        uv.push(x, y);
      }
      s += l;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
}
const neonVertex = "varying float ang;" + bentVertex.replace("v=uv;", `v=uv;vec4 wp=modelMatrix*vec4(position,1.);ang=atan(wp.x-${MID}.,wp.z-${MID}.);`);
const NEON = `
  uniform float beat; uniform float k; varying vec2 v; varying float ang; ${HUE}
  void main() {
    float d = abs(v.y - 0.5) * 2.0, core = smoothstep(0.2, 0.08, d), glow = pow(1.0 - d, 2.6);
    float run = 0.62 + 0.38 * sin(v.x * 0.9 - beat * 1.5708);
    vec3 c = night(ang * 0.1592 * 2.0 + v.x * 0.02 - beat * 0.03);
    gl_FragColor = vec4((mix(c, vec3(1.0), 0.28) * core + c * glow * 0.7) * run * k, 1.0);
  }`;

const l = (HALL * (Math.SQRT2 - 1)) / 2;
/** One wall, seen from the room: its two windows, its pillars, its cornice, and its share of the vault. */
function wallLines() {
  const out = [];
  for (const s of [-1, 1]) out.push(ogive(2.15, 5.1, 7.35, 8).map(([x, z]) => [s * 3.55 + x, 1.75 + z * 0.985, 0.34]));
  out.push([[-l + 0.62, 0.3, 0.5], [-l + 0.62, 8.5, 0.5]], [[l - 0.62, 0.3, 0.5], [l - 0.62, 8.5, 0.5]]);
  out.push([[-l + 0.6, 9.05, 0.46], [l - 0.6, 9.05, 0.46]]);
  // On either side of the door, two bands of light along the foot of the wall.
  for (const s of [-1, 1]) for (const z of [0.72, 1.4]) out.push([[s * 2.15, z, 0.42], [s * (l - 0.62), z, 0.42]]);
  const up = (u) => [Math.cos(u * 1.35), Math.sin(u * 1.35) / Math.sin(1.35)];
  const dome = (x, u) => {
    const [c, z] = up(u);
    return [x * c, 8.7 + (HALL_HIGH - 8.85) * Math.min(1, u * 6) + z * 6.4, 0.6 + (MID - 0.6) * (1 - c)];
  };
  out.push(Array.from({ length: 12 }, (_, i) => dome(-l * 0.97, (i + 0.4) / 12)));
  for (const u of [0.3, 0.6]) out.push([dome(-l, u), dome(l, u)]);
  return out;
}

// ───────── The floor ─────────

const FLOOR = `
  uniform float beat; uniform float k; uniform vec3 spots[${BEAMS}]; varying vec2 v; ${HUE}
  float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    vec2 p = vec2(v.x, 1.0 - v.y) * ${HALL}.0, q = abs(p - ${MID}.0);
    float inside = min(min(${MID}.0 - 1.15 - q.x, ${MID}.0 - 1.15 - q.y), (${(MID * Math.SQRT2).toFixed(3)} - 1.5 - q.x - q.y) * 0.7071);
    if (inside < 0.0 || k < 0.002) discard;
    vec2 t = p / 1.3, id = floor(t), f = abs(fract(t) - 0.5);
    float r = length(p - ${MID}.0), step2 = beat * 0.25, n = floor(step2), m = smoothstep(0.0, 0.45, fract(step2));
    float hue = mix(h(id + n), h(id + n + 1.0), m);
    // A few colours that go together, the same family all over the floor for a while.
    vec3 c = night(hue * 0.5 + beat * 0.01);
    float wave = pow(0.5 + 0.5 * sin(r * 0.75 - beat * 1.5708 + h(id) * 1.6), 2.0);
    float tile = smoothstep(0.49, 0.43, max(f.x, f.y)), rim = smoothstep(0.36, 0.47, max(f.x, f.y)) * tile;
    vec3 o = c * tile * (0.07 + wave * 0.42) + c * rim * 0.3;
    o += night(0.1 - beat * 0.03) * smoothstep(0.16, 0.05, abs(inside - 0.2)) * 0.9;
    for (int i = 0; i < ${BEAMS}; i++) o += neon(fract(spots[i].z)) * smoothstep(1.9, 0.5, distance(p, spots[i].xy)) * 0.5;
    // Black glass, which hides the marble.
    gl_FragColor = vec4(o * k, 0.94 * smoothstep(0.0, 0.12, inside));
  }`;

// ───────── The beams ─────────

/** From the top of the pillars, all but the two one looks between; under the year of New Year's Eve. */
const HIGH = 8.6;
const BEAM = `
  uniform float k; uniform float hue; varying vec2 v; varying float edge; ${HUE}
  void main() { gl_FragColor = vec4(neon(fract(hue)) * pow(v.y, 1.3) * edge * 0.75 * k, 1.0); }`;
const beamVertex = "varying float edge;" + bentVertex.replace("v=uv;", "v=uv;vec3 nn=normalize(normalMatrix*normal);vec4 vp=modelViewMatrix*vec4(position,1.);edge=abs(dot(nn,normalize(-vp.xyz)));");

let club = null; // { G, walls, beams, dimmed }
export const clubbing = () => !!club;

const DARK = 0.13;
/** What is painted on the walls goes dark too, and the windows, and their rays. Their colours, to give them back. */
function dim() {
  const was = new Map();
  for (const g of world.stage.G)
    g.traverse((o) => {
      const painted = o.material?.userData.painted,
        m = painted ?? o.material;
      if ((painted || m?.map) && m.color && !was.has(m)) was.set(m, m.color.clone());
    });
  return was;
}
/** Everything is made ready at once, and nothing of it is seen until `clubLife` says so. */
export function openClub() {
  closeClub();
  const G = new T.Group(),
    make = (geometry, uniforms, vertexShader, fragmentShader) => {
      const m = new T.Mesh(geometry, new T.ShaderMaterial({ ...LIGHT, vertexShader, fragmentShader, uniforms: { uB, uG, beat, k, ...uniforms } }));
      m.frustumCulled = false;
      G.add(m);
      return m;
    };
  // One wall for all eight.
  const lines = ribbons(wallLines(), 0.95, new T.Vector3(0, 5, MID)),
    first = make(lines, {}, neonVertex, NEON);
  const walls = Object.values(WALLS).map(({ x, y, a }, i) => {
    const m = i ? new T.Mesh(lines, first.material) : first;
    m.position.set(x, 0, y);
    m.rotation.y = a;
    G.add(m);
    return m;
  });
  const floor = make(new T.PlaneGeometry(HALL, HALL), { spots }, bentVertex, FLOOR);
  floor.material.blending = T.NormalBlending;
  floor.renderOrder = -1;
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(MID, 0.07, MID);
  const cone = new T.CylinderGeometry(0.08, 1.5, 1, 20, 1, true);
  cone.translate(0, -0.5, 0);
  const beams = Array.from({ length: BEAMS }, (_, i) => {
    const m = make(cone, { hue: { value: 0 } }, beamVertex, BEAM),
      a = ((i + 1.5) / 8) * Math.PI * 2;
    m.position.set(MID + Math.sin(a) * 12.9, HIGH, MID + Math.cos(a) * 12.9);
    return m;
  });
  // Drawn from the start, all black: nothing is left to prepare when the lights go out.
  k.value = 0;
  space.add(G);
  club = { G, walls, beams, dimmed: null, glow: uO.value };
}
export function closeClub() {
  if (!club) return;
  const { G, dimmed, glow } = club;
  club = null;
  space.remove(G);
  const seen = new Set();
  G.traverse((o) => {
    if (!o.isMesh) return;
    seen.add(o.geometry).add(o.material);
  });
  seen.forEach((o) => o.dispose());
  if (!dimmed) return;
  dimmed.forEach((c, m) => m.color.copy(c));
  uO.value = glow;
}

const DOWN = new T.Vector3(0, -1, 0),
  way = new T.Vector3();
/** One moment of it. `b`: beats of the music since it began; `much`: how bright its lights are, up to 1; the room stays as dark. */
export function clubLife(b, much, { sun, daylight, sky, lamps = [] }) {
  if (!club) return;
  const { walls, beams } = club;
  if (!club.dimmed) {
    club.dimmed = dim();
    club.dimmed.forEach((c, m) => m.color.copy(c).multiplyScalar(DARK));
    club.glow = uO.value;
    uO.value *= 0.45;
  }
  if (still) b *= 0.12;
  beat.value = b;
  k.value = much;
  // The walls one looks through from behind take their neon away with them.
  walls.forEach((m, i) => {
    const w = world.stage.walls?.[i];
    m.visible = !w || w.parts[0].visible;
  });
  beams.forEach((m, i) => {
    const a = (i / BEAMS) * Math.PI * 2 + b * 0.05 * (i % 2 ? 1 : -1),
      r = 5.4 + Math.sin(b * 0.196 + i * 2.1) * 4.2,
      s = spots.value[i];
    s.set(MID + Math.sin(a) * r, MID + Math.cos(a) * r, 0.5 + i * 0.13 + b * 0.012);
    way.set(s.x - m.position.x, -HIGH, s.y - m.position.z);
    m.scale.y = way.length();
    m.quaternion.setFromUnitVectors(DOWN, way.normalize());
    m.material.uniforms.hue.value = s.z;
  });
  // The colours turn, one every other bar.
  const n = b / 8,
    hue = (0.78 + Math.floor(n) * 0.31 + Math.min(1, (n % 1) * 4) * 0.31) % 1;
  sun.color.setHSL(hue, 0.75, 0.66);
  daylight.color.setHSL((hue + 0.5) % 1, 0.7, 0.6);
  daylight.groundColor.setHSL((hue + 0.25) % 1, 0.7, 0.4);
  sun.intensity = 0.26;
  daylight.intensity = 0.13;
  // The lamps of the hall take the colours of the night.
  lamps.forEach((o, i) => {
    o.color.setHSL((hue + i * 0.27) % 1, 0.9, 0.55);
    o.intensity = Math.min(o.intensity, 0.8);
  });
  sky?.setScalar(0.015);
}
