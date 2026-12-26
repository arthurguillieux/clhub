import * as T from "three";
import { momentAt } from "../domain/souvenirs";
import { linear, now, still } from "./bricks";
import { layer } from "./actors";
import { lens, space, view } from "./space";
import { world } from "./state";

/** What the sky does now and then (domain/souvenirs.ts › momentAt): a rainbow, northern lights, a shooting star. */

let shown = null; // { k, m?: mesh, e?: element, from }
/** Asked for by an admin who tries it: until when. */
let tried = { k: null, till: 0 };
export const trySky = (k, ms) => (tried = { k, till: now() + ms });

const BOW = ["#ff4f5f", "#ff9a4d", "#ffe14d", "#5fd08a", "#5fa8ff", "#9a7af0"];
function rainbow() {
  const g = new T.RingGeometry(42, 52, 72, 12, 0, Math.PI),
    p = g.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const u = ((52 - Math.hypot(p.getX(i), p.getY(i))) / 10) * (BOW.length + 1) - 1,
      at = (n) => (n < 0 || n >= BOW.length ? null : linear(BOW[n])),
      [a, b, k] = [at(Math.floor(u)), at(Math.floor(u) + 1), u - Math.floor(u)];
    // It fades out on both of its edges, and down towards the ground.
    const l = (n) => (a ?? b)?.[n] * (1 - k) + (b ?? a)?.[n] * k || 0;
    c.push(l("r"), l("g"), l("b"), ((a ? 1 - k : 0) + (b ? k : 0)) * Math.min(1, p.getY(i) / 16));
  }
  g.setAttribute("color", new T.Float32BufferAttribute(c, 4));
  return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, side: T.DoubleSide, toneMapped: false }));
}
function aurora() {
  return new T.Mesh(
    new T.PlaneGeometry(260, 62),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, a: { value: 0 } },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float t,a;
float band(float x,float y,float s,float h){float c=h+sin(x*5.+t*.22*s)*.09+sin(x*13.-t*.35+s)*.035;float u=y-c;return u<0.?exp(u*38.):exp(-u*(5.+2.*sin(x*9.+t*.3+s)));}
void main(){float x=v.x*2.,r=.72+.28*sin(x*70.+sin(x*9.+t*.5)*4.+t*.8);
float p=band(x,v.y,1.,.2),q=band(x+.7,v.y,-1.4,.34);
vec3 c=mix(vec3(.1,.95,.5),vec3(.5,.25,.95),smoothstep(.2,.75,v.y))*p*r+mix(vec3(.05,.7,.7),vec3(.75,.2,.7),smoothstep(.35,.9,v.y))*q*r*.6;
float e=smoothstep(0.,.18,v.x)*smoothstep(1.,.82,v.x)*smoothstep(1.,.7,v.y);gl_FragColor=vec4(c*e*a*.85,1.);}`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
}
function star() {
  const e = document.createElement("span");
  e.className = "vg-star";
  e.style.left = 18 + Math.random() * 42 + "%";
  layer.el.append(e);
  return e;
}
export function clearSky() {
  if (!shown) return;
  if (shown.m) {
    space.remove(shown.m);
    shown.m.geometry.dispose();
    shown.m.material.dispose();
  }
  shown.e?.remove();
  shown = null;
}
/** One moment of the sky; only out of doors. */
export function skyLife(t) {
  const out = world.scene.t == "village" && !world.edit;
  const k = !out ? null : tried.till > t ? tried.k : momentAt(Date.now(), world.sun, world.stage.snow == 1);
  if (k != (shown?.k ?? null)) {
    if (shown?.m && out && !shown.till) shown.till = t + 3000; // it fades before it goes
    if (!shown?.m || !out || shown.till < t) {
      clearSky();
      if (k) shown = { k, from: t, ...(k == "voeu" ? { e: star() } : { m: k == "arc" ? rainbow() : aurora() }) };
      if (shown?.m) {
        shown.m.frustumCulled = false;
        shown.m.raycast = () => {};
        space.add(shown.m);
      }
    }
  }
  if (!shown?.m) return;
  const { m, from, till } = shown,
    a = Math.min(1, (t - from) / 4000) * (till ? Math.max(0, (till - t) / 3000) : 1),
    far = shown.k == "arc" ? 125 : 150;
  // Always in front of the eye, out there; a little aside for the rainbow.
  const w = view.a + (shown.k == "arc" ? 0.12 : 0);
  // From above one only sees the bottom of the sky: it comes down there, and takes its place again when the eye goes up.
  const top = lens.fov / 2 - (view.p * 180) / Math.PI,
    away = far + Math.cos(view.p) * view.d,
    at = (deg) => lens.position.y + away * Math.tan((deg * Math.PI) / 180);
  m.position.set(view.x - Math.sin(w) * far, shown.k == "arc" ? at(Math.min(7, top - 1.5)) - 52 : at(Math.min(1, top - 5)) + 13, view.y - Math.cos(w) * far);
  m.rotation.y = w;
  if (shown.k == "arc") m.material.opacity = 0.62 * a;
  else {
    m.material.uniforms.a.value = a;
    m.material.uniforms.t.value = still ? 0 : t * 0.001;
  }
}
/** What the sky offers. */
export const skyNear = () => (shown && !shown.till ? { t: "sky:" + shown.k, n: shown.k == "voeu" ? "Faire un vœu" : "Lever les yeux" } : null);
