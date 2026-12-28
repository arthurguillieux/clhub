import * as T from "three";

/**
 * The light of the lamps, painted ahead: a small map of the place from above says what light falls where, and where it comes
 * from. Everything reads it, floors, walls and people alike, instead of working out each lamp for each point of the picture:
 * a hundred lamps then cost what one does. It is painted again only when a lamp changes.
 */
const SIDE = 64;
/** The height it is painted at; each point then sees the lamp from its own. */
const AT = 0.6;
const sheet = (type) => {
  const t = new T.DataTexture(new Uint16Array(SIDE * SIDE * 4), SIDE, SIDE, T.RGBAFormat, type);
  t.minFilter = t.magFilter = T.LinearFilter;
  return t;
};
const light = sheet(T.HalfFloatType),
  from = sheet(T.HalfFloatType);
/** Shared by everything it lights. */
export const uLamps = { uLight: { value: light }, uFrom: { value: from }, uOver: { value: new T.Vector4(0, 0, 1, 0) }, uFar: { value: 9 } };

/** A lamp: what three calls a point light, except that nothing has to count them. */
export const lamp = () => ({ color: new T.Color(), intensity: 0, distance: 9, position: new T.Vector3() });

const half = T.DataUtils.toHalfFloat;
let painted = "";
/** Paints the map of these lamps, if one of them has changed. */
export function paintLamps(lamps) {
  const lit = lamps.filter((l) => l.intensity > 0.001);
  const said = lit.map((l) => [l.color.getHex(), l.intensity.toFixed(3), l.distance, ...l.position.toArray().map((v) => v.toFixed(2))].join()).join(";");
  if (said == painted) return false;
  painted = said;
  const over = uLamps.uOver.value;
  if (!lit.length) return (over.w = 0), true;
  let [x0, x1, z0, z1, far] = [1e9, -1e9, 1e9, -1e9, 0];
  for (const { position: p, distance: d } of lit) {
    x0 = Math.min(x0, p.x - d);
    x1 = Math.max(x1, p.x + d);
    z0 = Math.min(z0, p.z - d);
    z1 = Math.max(z1, p.z + d);
    far = Math.max(far, d);
  }
  const size = Math.max(x1 - x0, z1 - z0) + 1;
  over.set(x0 - 0.5, z0 - 0.5, 1 / size, 1);
  uLamps.uFar.value = far;
  const A = light.image.data,
    B = from.image.data;
  for (let j = 0; j < SIDE; j++)
    for (let i = 0; i < SIDE; i++) {
      const x = over.x + ((i + 0.5) / SIDE) * size,
        z = over.y + ((j + 0.5) / SIDE) * size,
        n = (j * SIDE + i) * 4;
      let [r, g, b, sum, ox, oy, oz, ux, uy, uz] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const { position: p, distance: d, color: c, intensity } of lit) {
        const dx = p.x - x,
          dy = p.y - AT,
          dz = p.z - z,
          l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3,
          // Never nothing: at the edge one still has to know where it comes from.
          k = Math.max(0, 1 - l / d),
          f = k * k * intensity,
          w = f + 1e-4 / (1 + l);
        r += c.r * f;
        g += c.g * f;
        b += c.b * f;
        sum += w;
        ox += dx * w;
        oy += p.y * w;
        oz += dz * w;
        ux += (dx / l) * w;
        uy += (dy / l) * w;
        uz += (dz / l) * w;
      }
      A[n] = half(r);
      A[n + 1] = half(g);
      A[n + 2] = half(b);
      // How much of it comes from one side: 1 with a single lamp, less between several.
      A[n + 3] = half(Math.sqrt(ux * ux + uy * uy + uz * uz) / sum);
      B[n] = half(ox / sum);
      B[n + 1] = half(oy / sum);
      B[n + 2] = half(oz / sum);
    }
  light.needsUpdate = from.needsUpdate = true;
  return true;
}

/** A picture taken elsewhere, under lights of its own: the lamps of the place have no business there. */
export function awayFromLamps(draw) {
  const over = uLamps.uOver.value,
    { w } = over;
  over.w = 0;
  draw();
  over.w = w;
}

/** Has a stuff read that map. */
export function lampLit(s) {
  if (!s.fragmentShader.includes("#include <aomap_fragment>") || !s.fragmentShader.includes("directDiffuse")) return;
  Object.assign(s.uniforms, uLamps);
  s.vertexShader =
    "varying vec3 vLamp;\n" +
    s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvLamp=(modelMatrix*\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\nvec4(transformed,1.)).xyz;");
  s.fragmentShader =
    `varying vec3 vLamp;uniform highp sampler2D uLight;uniform highp sampler2D uFrom;uniform vec4 uOver;uniform float uFar;
vec3 lampsAt(vec3 n){vec2 at=(vLamp.xz-uOver.xy)*uOver.z;if(uOver.w==0.||at.x<0.||at.y<0.||at.x>1.||at.y>1.)return vec3(0.);
vec4 l=texture2D(uLight,at);vec3 o=texture2D(uFrom,at).xyz,to=vec3(o.x,o.y-vLamp.y,o.z);
float d=max(length(to),.001),a=max(0.,1.-d/uFar),b=max(.04,1.-length(vec3(o.x,o.y-${AT},o.z))/uFar);
return l.rgb*min(4.,a*a/(b*b))*(max(0.,dot(n,to/d))*l.a+.5*(1.-l.a));}
` +
    s.fragmentShader.replace(
      "#include <aomap_fragment>",
      `#include <aomap_fragment>
#ifdef STANDARD
reflectedLight.directDiffuse+=lampsAt(inverseTransformDirection(normal,viewMatrix))*material.diffuseColor;
#else
reflectedLight.directDiffuse+=lampsAt(vec3(0.,1.,0.))*diffuseColor.rgb;
#endif`,
    );
}
