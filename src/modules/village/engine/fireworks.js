import * as T from "three";
import { linear, uS } from "./bricks";
import { space } from "./space";

/** Fireworks: one cloud of points whose flight is worked out by the graphics card; a launch only writes where they start. */

const MAT = new T.ShaderMaterial({
  uniforms: { uS, uT: { value: 0 } },
  vertexShader: `attribute vec3 v;attribute vec4 b;uniform float uS;uniform float uT;varying vec3 c;varying float a;
void main(){float t=uT-b.x;float k=t/b.y;if(t<0.||k>1.){gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);a=0.;c=color;return;}
float d=(1.-exp(-b.w*t))/b.w;vec3 p=position+v*d;p.y-=.55*t*t*step(.5,b.w);
a=(1.-k)*(1.-k)*min(1.,.12+k*7.)*(k>.55?.55+.45*sin(uT*34.+b.x*90.):1.);c=mix(vec3(1.),color,min(1.,k*5.+.25));
vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=b.z*uS/-m.z;}`,
  fragmentShader: "varying vec3 c;varying float a;void main(){float q=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c*a*(q*q*.9+pow(q,8.)*2.),1.);}",
  vertexColors: true,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
});

let cloud = null;
let next = 0;
const FIELDS = [["position", 3], ["v", 3], ["color", 3], ["b", 4]];

export function lightFuse(most) {
  if (cloud) return;
  const g = new T.BufferGeometry();
  for (const [name, n] of FIELDS) g.setAttribute(name, new T.Float32BufferAttribute(new Float32Array(most * n), n));
  g.attributes.b.array.fill(-99);
  cloud = new T.Points(g, MAT);
  cloud.frustumCulled = false;
  cloud.raycast = () => {};
  cloud.renderOrder = 5;
  cloud.userData.most = most;
  next = 0;
  space.add(cloud);
}
export function putOut() {
  if (!cloud) return;
  space.remove(cloud);
  cloud.geometry.dispose();
  cloud = null;
}
export const flyFireworks = (t) => (MAT.uniforms.uT.value = t / 1000);

const COLOURS = [["#ff5fbd", "#ffb3e0"], ["#ffe26a", "#ff9a3a"], ["#39ffb0", "#c6ffe6"], ["#8ec5ff", "#5a7dff"], ["#c78bff", "#ff5fbd"], ["#ffffff", "#ffe26a"]];
const SHAPES = {
  ball: (i, n) => {
    const z = 1 - (2 * (i + 0.5)) / n,
      q = Math.sqrt(1 - z * z),
      a = i * 2.4;
    return [Math.cos(a) * q, z, Math.sin(a) * q].map((c) => c * (i % 3 ? 1 : 0.62));
  },
  // Seen from the front, where the camera is.
  ring: (i, n) => {
    const a = (i / n) * 6.283;
    return [Math.cos(a) * 0.72, Math.sin(a), -Math.cos(a) * 0.72];
  },
  heart: (i, n) => {
    const a = (i / n) * 6.283,
      x = Math.sin(a) ** 3,
      y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16;
    return [x * 0.72, y, -x * 0.72];
  },
};
/** One firework: it goes up from the ground, then opens at (x, y, z) in `RISE` seconds. */
export const RISE = 0.85;
export function launch(t, x, y, z, { shape = "ball", n = 110, wide = 7, willow = false } = {}) {
  if (!cloud) return;
  const at = t / 1000,
    { position, v, color, b } = cloud.geometry.attributes,
    { most } = cloud.userData,
    pair = COLOURS[(Math.random() * COLOURS.length) | 0];
  const put = (p, s, c, k) => {
    position.setXYZ(next, ...p);
    v.setXYZ(next, ...s);
    color.setXYZ(next, c.r, c.g, c.b);
    b.setXYZW(next, ...k);
    next = (next + 1) % most;
  };
  // Its trail.
  for (let i = 0; i < 9; i++) put([x, 0, y], [0, z / RISE, 0], linear("#ffd9a0"), [at + i * 0.02, RISE, 0.9 - i * 0.07, 0.001]);
  for (let i = 0; i < n; i++) {
    const d = SHAPES[shape](i, n),
      s = wide * (shape == "ball" ? 0.85 + Math.random() * 0.3 : 1.05);
    put([x, z, y], d.map((c) => c * s), linear(willow ? "#ffce70" : pair[i % 2]), [at + RISE, (willow ? 3.4 : 2) * (0.8 + Math.random() * 0.4), willow ? 0.8 : 1.05, 1.6]);
  }
  for (const a of [position, v, color, b]) a.needsUpdate = true;
}
