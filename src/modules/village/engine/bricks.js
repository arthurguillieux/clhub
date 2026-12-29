import * as T from "three";
import { lampLit } from "./lamplight";
import { world } from "./state";

export const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

export const now = () => performance.now();

export const pick = (a) => a[(Math.random() * a.length) | 0];

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const UP = new T.Vector3(0, 1, 0);

const LC = {};

export const linear = (h) => LC[h] || (LC[h] = new T.Color(h).convertSRGBToLinear());

const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** How light a colour is, from 0 to 1. */
export const lightness = (h) => rgbOf(h).reduce((s, v, i) => s + v * [0.3, 0.59, 0.11][i], 0) / 255;

export const shade = (h, k) =>
  "#" +
  rgbOf(h)
    .map((v) =>
      Math.min(255, (v * k) | 0)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export const rand = () => (world.seed = (world.seed * 16807) % 2147483647) / 2147483647;

export function tex(draw, rp = 1, s = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, s, s);
  draw(g, s);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.encoding = T.sRGBEncoding;
  t.repeat.set(rp, rp);
  t.anisotropy = 8;
  return t;
}

const gy = (v) => `rgb(${(v * 255) | 0},${(v * 255) | 0},${(v * 255) | 0})`;

const boards = (g, s, n, v) => {
  const w = s / n;
  g.save();
  if (!v) {
    g.translate(s, 0);
    g.rotate(Math.PI / 2);
  }
  for (let i = 0; i < n; i++) {
    g.fillStyle = gy(0.74 + rand() * 0.26);
    g.fillRect(i * w, 0, w, s);
    for (let j = 0; j < 9; j++) {
      g.fillStyle = `rgba(0,0,0,${rand() * 0.12})`;
      g.fillRect(i * w + rand() * w, 0, 1 + rand() * 2, s);
    }
    g.fillStyle = "rgba(0,0,0,.6)";
    g.fillRect(i * w, 0, Math.max(2, w * 0.09), s);
    g.fillStyle = "rgba(255,255,255,.35)";
    g.fillRect(i * w + w * 0.1, 0, 2, s);
  }
  g.restore();
};

const bricks = (g, s, rows, cols, k, rag) => {
  g.fillStyle = gy(k);
  g.fillRect(0, 0, s, s);
  const h = s / rows,
    w = s / cols;
  for (let j = 0; j < rows; j++) {
    // The one cut by the edge goes on at the other edge: the same one, or the drawing shows where it starts again.
    const own = Array.from({ length: cols }, () => [0.72 + rand() * 0.28, rag ? rand() * 3 : 0]);
    for (let i = -1; i <= cols; i++) {
      const [tone, q] = own[(i + cols) % cols],
        x = i * w + (j % 2 ? w / 2 : 0);
      g.fillStyle = gy(tone);
      g.beginPath();
      if (rag && g.roundRect) g.roundRect(x + 2 + q, j * h + 2 + q, w - 4 - q, h - 4 - q, rag);
      else g.rect(x + 1.5, j * h + 1.5, w - 3, h - 3);
      g.fill();
    }
  }
};

const speck = (g, s, n, a) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? "0,0,0" : "255,255,255"},${rand() * a})`;
    const q = 1 + rand() * 5;
    g.beginPath();
    g.arc(rand() * s, rand() * s, q, 0, 7);
    g.fill();
  }
};

export const radial = (g, s) => {
  g.clearRect(0, 0, s, s);
  const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  q.addColorStop(0, "rgba(255,255,255,1)");
  q.addColorStop(0.45, "rgba(255,255,255,.38)");
  q.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = q;
  g.fillRect(0, 0, s, s);
};

export const uB = { value: new T.Vector2(50, 0) };

/** The village rolled up into a planet: its centre and its curvature, 0 when it is flat (domain/planet.ts › rolled). */
export const uG = { value: new T.Vector3(21, 21, 0) };
const ROUND = `uniform vec3 uG;
vec4 rolled(vec4 w){vec2 d=w.xz-uG.xy;float r=max(length(d),1e-4),q=min(r*uG.z,3.14159),R=1./uG.z,h=sin(q*.5);
w.y*=1.-.93*smoothstep(66.,76.,r)*min(1.,uG.z*60.);
return vec4(uG.xy+d/r*sin(q)*(R+w.y),w.y*cos(q)-2.*R*h*h,1.).xzyw;}
`;
const BD = "uniform vec2 uB;\n" + ROUND;
const ROLL = `
if(uG.z>0.){vec4 gw=modelMatrix*vec4(transformed,1.);mvPosition=viewMatrix*rolled(gw);
#if defined(STANDARD) && !defined(FLAT_SHADED)
vec2 gd=gw.xz-uG.xy;float gr=max(length(gd),1e-4),gq=min(gr*uG.z,3.14159);gd/=gr;
vec3 gn=inverseTransformDirection(vNormal,viewMatrix);float ga=dot(gn.xz,gd),gy=gn.y;
gn.xz+=gd*(ga*cos(gq)+gy*sin(gq)-ga);gn.y=gy*cos(gq)-ga*sin(gq);vNormal=normalize((viewMatrix*vec4(gn,0.)).xyz);
#endif
}`;

const BENT = ROLL + "\nfloat bq=max(0.,-mvPosition.z-uB.x);mvPosition.y-=uB.y*bq*bq;gl_Position=projectionMatrix*mvPosition;";
/** For a shader of one's own: the village bends under it too. It gives the picture's place in `v`. */
export const bentVertex = BD + "varying vec2 v;void main(){v=uv;vec3 transformed=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.);" + BENT + "}";

/**
 * A shadow is looked for a little off the surface, on the side of its normal, or the surface would be hatched with its own.
 * Many of ours are drawn from both sides: it is the side one sees that counts, or that little goes the wrong way.
 */
const SHADED = T.ShaderChunk.shadowmap_vertex.replace(
  "inverseTransformDirection( transformedNormal, viewMatrix );",
  "inverseTransformDirection( transformedNormal, viewMatrix ) * ( dot( transformedNormal, mvPosition.xyz ) > 0. ? -1. : 1. );",
);
export const bend = (m) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uB = uB;
    s.uniforms.uG = uG;
    s.vertexShader =
      BD +
      s.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>" + BENT,
      ).replace("#include <shadowmap_vertex>", SHADED);
    lampLit(s);
  };
  return m;
};

/**
 * Matt, glazed or metal: what is plain is all one stuff, drawn in one stroke, and each point says in the fourth part of its
 * colour how it shines. One stroke instead of three for every person, every house and every thing.
 */
const SHINE = { m: 65535, gl: 43690, me: 21845 };
export const shine = (s) => {
  s.fragmentShader = s.fragmentShader
    .replace("#include <color_fragment>", "#include <color_fragment>\n#ifdef USE_COLOR_ALPHA\ndiffuseColor.a=opacity;\n#endif")
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\nif(vColor.a<.5)roughnessFactor=.32;else if(vColor.a<.83)roughnessFactor=.28;\n#endif")
    .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\nif(vColor.a<.5)metalnessFactor=.45;\n#endif")
    .replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", "#ifdef USE_COLOR_ALPHA\nif(vColor.a<.25)outgoingLight=diffuseColor.rgb;\n#endif\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );");
};
/** In someone knitted (knit.js), a glint in the eye or a lit lantern: its own colour, whatever the light. */
export const LUCENT = 10922;
const plain = (m) => {
  const bent = m.onBeforeCompile;
  m.onBeforeCompile = (s) => (bent(s), shine(s));
  m.customProgramCacheKey = () => "plain";
  return m;
};

/** White all over: a picture on this shape is then drawn exactly as bricks are, and nothing new has to be made ready for it. */
export const blank = (g) => {
  g.setAttribute("color", new T.BufferAttribute(new Uint16Array(g.attributes.position.count * 4).fill(65535), 4, true));
  return g;
};

const std = (o = {}) => bend(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9, ...o }));

export const bas = (o = {}) => bend(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, ...o }));

export const MAT = {
  m: plain(std()),
  pl: std({ map: tex((g, s) => speck(g, s, 500, 0.05)) }),
  sn: std({ map: tex((g, s) => speck(g, s, 260, 0.035), 0.25), roughness: 0.95 }),
  wv: std({ map: tex((g, s) => boards(g, s, 6, 1)) }),
  wh: std({ map: tex((g, s) => boards(g, s, 6, 0)) }),
  br: std({ map: tex((g, s) => bricks(g, s, 8, 4, 0.95)) }),
  st: std({ map: tex((g, s) => bricks(g, s, 6, 3, 0.55, 9)) }),
  to: std({
    map: tex((g, s) => {
      for (let x = 0; x < s; x++) {
        g.fillStyle = gy(0.72 + 0.28 * Math.sin((x / s) * Math.PI * 16));
        g.fillRect(x, 0, 1, s);
      }
    }),
    roughness: 0.5,
    metalness: 0.2,
  }),
  ti: std({
    map: tex((g, s) => {
      const h = s / 6,
        w = s / 6;
      g.fillStyle = gy(0.5);
      g.fillRect(0, 0, s, s);
      const own = Array.from({ length: 36 }, () => 0.76 + rand() * 0.24);
      // One row more on each side: the last one goes on under the first, and nothing shows where the drawing starts again.
      for (let j = 6; j >= -1; j--)
        for (let i = -1; i < 7; i++) {
          g.fillStyle = gy(own[((j + 6) % 6) * 6 + ((i + 6) % 6)]);
          g.beginPath();
          g.ellipse(i * w + (j % 2 ? w / 2 : 0) + w / 2, j * h + h * 0.25, w * 0.47, h * 0.85, 0, 0, 7);
          g.fill();
        }
    }),
  }),
  pq: std({
    map: tex((g, s) => {
      const h = s / 6;
      for (let j = 0; j < 6; j++) {
        const o = rand() * s;
        for (let i = 0; i < 2; i++) {
          g.fillStyle = gy(0.84 + rand() * 0.16);
          g.fillRect(o + (i * s) / 2 - s, j * h, s / 2, h);
          g.fillRect(o + (i * s) / 2, j * h, s / 2, h);
          g.fillStyle = "rgba(0,0,0,.28)";
          g.fillRect((o + (i * s) / 2) % s, j * h, 1.5, h);
        }
        g.fillStyle = "rgba(0,0,0,.3)";
        g.fillRect(0, j * h, s, 1.5);
      }
    }, 0.5),
    roughness: 0.55,
  }),
  pv: std({ map: tex((g, s) => bricks(g, s, 6, 5, 0.7, 6), 0.8) }),
  mb: std({
    map: tex((g, s) => {
      speck(g, s, 60, 0.05);
      g.strokeStyle = "rgba(0,0,0,.16)";
      g.lineWidth = 2;
      g.strokeRect(0, 0, s, s);
    }, 0.5),
    roughness: 0.35,
  }),
  gr: std({
    map: tex((g, s) => {
      for (let i = 0; i < 34; i++) {
        const x = rand() * s,
          y = rand() * s,
          q = 5 + rand() * 4;
        g.fillStyle = rand() < 0.6 ? "rgba(0,40,20,.075)" : "rgba(255,255,255,.3)";
        g.beginPath();
        for (const a of [-1, 0, 1]) g.ellipse(x + a * q * 0.75, y + Math.abs(a) * q * 0.25, q * 0.36, q * 0.8, a * 0.5, 0, 7);
        g.fill();
      }
    }, 0.16),
    roughness: 1,
  }),
  on: bas(),
  tw: bas(),
  tw2: bas(),
  wi: bas({
    map: tex((g, s) => {
      const q = g.createLinearGradient(0, 0, 0, s);
      q.addColorStop(0, "#ffcf7a");
      q.addColorStop(0.6, "#ffe7ae");
      q.addColorStop(1, "#e8a659");
      g.fillStyle = q;
      g.fillRect(0, 0, s, s);
      g.fillStyle = "rgba(120,60,20,.35)";
      g.fillRect(s * 0.12, s * 0.62, s * 0.42, s * 0.38);
      g.fillRect(s * 0.68, s * 0.34, s * 0.2, s * 0.66);
      g.fillStyle = "#fff8dc";
      g.beginPath();
      g.arc(s * 0.33, s * 0.45, s * 0.09, 0, 7);
      g.fill();
      g.fillStyle = "rgba(255,245,225,.8)";
      g.fillRect(0, 0, s * 0.08, s);
      g.fillRect(s * 0.92, 0, s * 0.08, s);
    }),
  }),
  gs: std({ transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }),
  dm: std({ transparent: true, opacity: 0.62, roughness: 0.1, emissive: "#3a7a9a", emissiveIntensity: 0.35 }),
  po: bas({ map: tex(radial, 1, 128), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 }),
};

/**
 * All of that in one stuff, for what is welded (weld.js): the drawings above, one behind the other in a single sheaf, and each
 * point says which is its own. A whole house is then one stroke instead of one for each thing it is made of.
 */
const SHEAF = ["pl", "sn", "wv", "wh", "br", "st", "to", "ti", "pq", "pv", "mb", "gr", "wi"];
/** What shines by itself, whatever the light: its number, and the stuff whose colour makes it flicker. */
const LIT = { on: 61, tw: 60, tw2: 59 };
const SIDE = 256,
  WINDOW = SHEAF.length;
let one;
/** Null where the graphics card has no sheaves: things then stay as they are. */
export function allInOne() {
  if (one !== undefined) return one;
  if (typeof WebGL2RenderingContext == "undefined") return (one = null);
  const data = new Uint8Array(SIDE * SIDE * 4 * (SHEAF.length + 1)).fill(255);
  SHEAF.forEach((k, i) => {
    const c = MAT[k].map.image,
      d = c.getContext("2d").getImageData(0, 0, SIDE, SIDE).data,
      at = SIDE * SIDE * 4 * (i + 1);
    // From the bottom up, as the card reads a drawing.
    for (let y = 0; y < SIDE; y++) data.set(d.subarray(y * SIDE * 4, (y + 1) * SIDE * 4), at + (SIDE - 1 - y) * SIDE * 4);
  });
  const sheaf = new T.DataTexture2DArray(data, SIDE, SIDE, SHEAF.length + 1);
  Object.assign(sheaf, { format: T.RGBAFormat, type: T.UnsignedByteType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  const rough = [0.9, ...SHEAF.map((k) => MAT[k].roughness ?? 1)],
    metal = [0, ...SHEAF.map((k) => MAT[k].metalness ?? 0)];
  one = std();
  // The night club darkens what is painted, and that only (nightclub.js).
  one.userData.painted = { color: new T.Color(1, 1, 1) };
  const bent = one.onBeforeCompile,
    list = (l) => l.map((v) => v.toFixed(3)).join();
  one.onBeforeCompile = (s) => {
    bent(s);
    s.uniforms.uSheaf = { value: sheaf };
    s.uniforms.uPainted = { value: one.userData.painted.color };
    s.uniforms.uLit = { value: [MAT.wi, MAT.tw2, MAT.tw, MAT.on].map((m) => m.color) };
    s.vertexShader = "varying vec2 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvS=uv;");
    s.fragmentShader =
      `uniform highp sampler2DArray uSheaf;uniform vec3 uPainted;uniform vec3 uLit[4];varying vec2 vS;const float ROUGH[${rough.length}]=float[${rough.length}](${list(rough)});const float METAL[${metal.length}]=float[${metal.length}](${list(metal)});\n` +
      s.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.a=opacity;int stuff=int(vColor.a*63.+.5);\ndiffuseColor.rgb*=sRGBToLinear(texture(uSheaf,vec3(vS,float(stuff<59?stuff:0)))).rgb;\nif(stuff>0&&stuff<59)diffuseColor.rgb*=uPainted;\nbool lit=stuff==${WINDOW}||(stuff>58&&stuff<62);`)
        .replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", `if(lit)outgoingLight=diffuseColor.rgb*(stuff==${WINDOW}?uLit[0]:stuff==59?uLit[1]:stuff==60?uLit[2]:uLit[3]);\ngl_FragColor=vec4(outgoingLight,diffuseColor.a);`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=stuff==63?.32:stuff==62?.28:(stuff<59?ROUGH[stuff]:1.);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor=stuff==63?.45:stuff==62?0.:(stuff<59?METAL[stuff]:0.);");
  };
  one.customProgramCacheKey = () => "all";
  return one;
}
const KEYS = new Map(Object.entries(MAT).map(([k, m]) => [m, k]));
/** How something of this material is said in the single one: { code, scale } — `code` null: by its own points (matt, glazed, metal). Undefined: it can't be. */
export function stuffIn(material) {
  const k = KEYS.get(material);
  if (k == "m") return { code: null, scale: 1 };
  if (LIT[k]) return { code: LIT[k], scale: 1, lit: true };
  const i = SHEAF.indexOf(k);
  return i < 0 ? undefined : { code: i + 1, scale: material.map.repeat.x, lit: k == "wi" };
}
/** The fourth part of a colour, from « matt, glazed, metal » to the numbers of the single stuff. */
export const plainCode = (a) => (a > 54000 ? 0 : a > 32000 ? 62 : 63);
export const codeAlpha = (code) => Math.round((code / 63) * 65535);

const NOS = new Set(["on", "tw", "tw2", "wi", "gs", "po"]);

const HV =
  ROUND +
  "attribute float s;varying vec3 c;uniform float uS;uniform vec2 uB;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);if(uG.z>0.)m=viewMatrix*rolled(modelMatrix*vec4(position,1.));float bq=max(0.,-m.z-uB.x);m.y-=uB.y*bq*bq;gl_Position=projectionMatrix*m;gl_PointSize=s*uS/-m.z;}";

export const uS = { value: 800 };

export const uO = { value: 1 };

export const HALO = new T.ShaderMaterial({
  uniforms: { uS, uB, uG, uO },
  vertexShader: HV,
  fragmentShader: "varying vec3 c;uniform float uO;void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c*a*a*a*uO,1.);}",
  vertexColors: true,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
});

export const PUFF = new T.ShaderMaterial({
  uniforms: { uS, uB, uG, uA: { value: 0.9 } },
  vertexShader: HV,
  fragmentShader:
    "varying vec3 c;uniform float uA;void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(c,smoothstep(0.,.7,a)*uA);}",
  vertexColors: true,
  transparent: true,
  depthWrite: false,
});

const GEO = {};

export const base = (k, f) => {
  if (GEO[k]) return GEO[k];
  const g = f();
  return (GEO[k] = g.index ? g.toNonIndexed() : g);
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const nrm = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
};

/* des tableaux compacts, agrandis au besoin : quatre fois moins de mémoire que des listes */
/** The corners of a box, one triangle after the other: worked out in full for a model, or for a box turned inside out. */
function corners(x, y, z, w, d, h, ch) {
  const H = [w / 2, h / 2, d / 2],
    C = [x + w / 2, z + h / 2, y + d / 2],
    c = Math.min(ch, H[0] * 0.45, H[1] * 0.45, H[2] * 0.45),
    P = [],
    N = [],
    U = [],
    v = (s, a) => ({ q: [0, 1, 2].map((i) => C[i] + s[i] * (i == a ? H[i] : H[i] - c)), n: [0, 1, 2].map((i) => (i == a ? s[i] : 0)), a });
  const tri = (A, D, E) => {
      const o = [0, 1, 2].map((i) => A.n[i] + D.n[i] + E.n[i]);
      if (dot(crs(sub(D.q, A.q), sub(E.q, A.q)), o) < 0) [D, E] = [E, D];
      for (const t of [A, D, E]) {
        P.push(...t.q);
        N.push(...t.n);
        U.push(t.a == 0 ? t.q[2] : t.q[0], t.a == 1 ? t.q[2] : t.q[1]);
      }
    },
    S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const i = (a + 1) % 3,
      j = (a + 2) % 3;
    for (const s of S) {
      const m = (p, q) => {
          const o = [0, 0, 0];
          o[a] = s;
          o[i] = p;
          o[j] = q;
          return v(o, a);
        },
        A = m(-1, -1),
        D = m(1, -1),
        E = m(1, 1),
        F = m(-1, 1);
      tri(A, D, E);
      tri(A, E, F);
    }
    if (c > 0)
      for (const s of S)
        for (const t of S) {
          const m = (q, ax) => {
              const o = [0, 0, 0];
              o[a] = s;
              o[i] = t;
              o[j] = q;
              return v(o, ax);
            },
            A = m(-1, a),
            D = m(1, a),
            E = m(1, i),
            F = m(-1, i);
          tri(A, D, E);
          tri(A, E, F);
        }
  }
  if (c > 0) for (const a of S) for (const b of S) for (const d of S) tri(v([a, b, d], 0), v([a, b, d], 1), v([a, b, d], 2));
  return [P, N, U];
}
/** Every box has the same corners, wherever its sides are: for each, on which side it is and which way it faces. */
const boxModel = (ch) => {
  const [P, N] = corners(-1, -1, -1, 2, 2, 2, ch),
    n = P.length;
  return {
    side: Int8Array.from(P, Math.sign),
    faces: Int8Array.from(N),
    P: new Float32Array(n),
    N: Float32Array.from(N),
    U: new Float32Array((n / 3) * 2),
  };
};
let sharp = null;
let blunt = null;
/** Every cylinder of so many sides too, wide or thin, straight or pointed: there are thousands of them, hardly two alike. */
const rounds = {};
const roundModel = (n, top, low) => {
  const g = new T.CylinderGeometry(1, 1, 2, n).toNonIndexed(),
    { position, normal, uv } = g.attributes,
    keep = [];
  // A pointed end has no lid.
  for (let i = 0; i < position.count; i++) if (normal.getY(i) > 0.5 ? top : normal.getY(i) < -0.5 ? low : true) keep.push(i);
  const all = (a, size) => Float32Array.from(keep.flatMap((i) => Array.from({ length: size }, (_, k) => a.array[i * size + k])));
  return { at: all(position, 3), faces: all(normal, 3), U: all(uv, 2), P: new Float32Array(keep.length * 3), N: new Float32Array(keep.length * 3) };
};

const place = (o, k, n) => {
  let b = o[k];
  if (b && b.len + n <= b.cap) return b;
  const cap = Math.max(b ? b.cap * 2 : 600, (b ? b.len : 0) + n),
    q = {
      len: b ? b.len : 0,
      cap,
      p: new Float32Array(cap * 3),
      n: new Int8Array(cap * 4),
      c: new Uint16Array(cap * 4),
      u: MAT[k].map ? new Float32Array(cap * 2) : null,
    };
  if (b) for (const a of ["p", "n", "c", "u"]) if (b[a]) q[a].set(b[a]);
  return (o[k] = q);
};

/**
 * What is only ever seen from as high as the street: a cut edge or a curve that wouldn't fill one point of the screen is left
 * out. Nobody can tell, and there are thousands of them to build, to hand over and to draw.
 */
let distant = false;
export function fromAfar(make) {
  const was = distant;
  distant = true;
  try {
    return make();
  } finally {
    distant = was;
  }
}
const FAINT = 0.016;
const sidesOf = (n, r) => (distant && r < 0.2 ? Math.min(n, r < 0.08 ? 6 : r < 0.12 ? 7 : 8) : n);
/** Where a shape lies in what it is part of: only read while it is being added. */
const both = new T.Matrix4();
const stretched = new T.Matrix4();
export class Batch {
  constructor() {
    this.bk = {};
    this.hl = [];
    this.M = new T.Matrix4();
    this.dc = [];
  }
  at(x, y, z, r, s, f) {
    const o = this.M;
    this.M = o
      .clone()
      .multiply(new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromAxisAngle(UP, (-r * Math.PI) / 2), new T.Vector3(s, s, s)));
    f();
    this.M = o;
    return this;
  }
  mat(m, f) {
    const o = this.M;
    this.M = o.clone().multiply(m);
    f();
    this.M = o;
  }
  /** Where what is made of this stuff is kept. */
  pile(stuff) {
    return this.bk[SHINE[stuff] ? "m" : stuff];
  }
  raw(P, N, U, col, stuff) {
    const e = this.M.elements,
      l = linear(this.dye?.(col) ?? col),
      nv = P.length / 3,
      how = SHINE[stuff],
      k = how ? "m" : stuff,
      b = place(this.bk, k, nv),
      { p, n, c, u } = b,
      hu = !!MAT[k].map,
      cr = (l.r * 65535) | 0,
      cg = (l.g * 65535) | 0,
      cb = (l.b * 65535) | 0,
      ca = how ?? 65535,
      [e0, e1, e2, , e4, e5, e6, , e8, e9, e10, , e12, e13, e14] = e;
    let was0 = NaN,
      was1 = 0,
      was2 = 0,
      n0 = 0,
      n1 = 0,
      n2 = 0,
      s = b.len * 3,
      q = b.len * 4;
    for (let i = 0; i < P.length; i += 3, s += 3, q += 4) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      p[s] = e0 * x + e4 * y + e8 * z + e12;
      p[s + 1] = e1 * x + e5 * y + e9 * z + e13;
      p[s + 2] = e2 * x + e6 * y + e10 * z + e14;
      const f = N[i],
        g = N[i + 1],
        h = N[i + 2];
      // Three points in a row often face the same way.
      if (f !== was0 || g !== was1 || h !== was2) {
        const X = e0 * f + e4 * g + e8 * h,
          Y = e1 * f + e5 * g + e9 * h,
          Z = e2 * f + e6 * g + e10 * h,
          w = 127 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); // Far quicker than Math.hypot, and this runs for every point of the village
        was0 = f;
        was1 = g;
        was2 = h;
        n0 = (X * w) | 0;
        n1 = (Y * w) | 0;
        n2 = (Z * w) | 0;
      }
      n[q] = n0;
      n[q + 1] = n1;
      n[q + 2] = n2;
      c[q] = cr;
      c[q + 1] = cg;
      c[q + 2] = cb;
      c[q + 3] = ca;
    }
    if (hu) u.set(U, b.len * 2);
    b.len += nv;
  }
  box(x, y, z, w, d, h, col, k = "m", ch = 0.04) {
    const a = w / 2,
      b = h / 2,
      e = d / 2,
      cut = Math.min(ch, a * 0.45, b * 0.45, e * 0.45),
      c = distant && cut < FAINT ? 0 : cut;
    if (!(a > 0 && b > 0 && e > 0)) this.raw(...corners(x, y, z, w, d, h, ch), col, k);
    else {
      const { side, faces, P, N, U } = c > 0 ? (blunt ??= boxModel(0.1)) : (sharp ??= boxModel(0)),
        X = x + a,
        Y = z + b,
        Z = y + e;
      for (let i = 0, u = 0; i < P.length; i += 3, u += 2) {
        const p = (P[i] = X + side[i] * (faces[i] ? a : a - c)),
          q = (P[i + 1] = Y + side[i + 1] * (faces[i + 1] ? b : b - c)),
          r = (P[i + 2] = Z + side[i + 2] * (faces[i + 2] ? e : e - c));
        U[u] = faces[i] ? r : p;
        U[u + 1] = faces[i + 1] ? r : q;
      }
      this.raw(P, N, U, col, k);
    }
    return this;
  }
  geo(g, m, col, k) {
    const o = this.M;
    this.M = both.multiplyMatrices(o, m);
    this.raw(g.attributes.position.array, g.attributes.normal.array, g.attributes.uv.array, col, k);
    this.M = o;
  }
  cyl(x, y, z, a, b, h, col, k = "m", n = 14) {
    const { at, faces, P, N, U } = (rounds[n * 4 + (a > 0) + (b > 0) * 2] ??= roundModel(n, a > 0, b > 0)),
      // The more pointed, the more its side looks up.
      slope = (b - a) / h,
      out = 1 / Math.sqrt(1 + slope * slope),
      Y = z + h / 2;
    for (let i = 0; i < P.length; i += 3) {
      const up = at[i + 1] > 0,
        r = up ? a : b,
        lid = faces[i + 1];
      P[i] = x + at[i] * r;
      P[i + 1] = Y + (up ? h / 2 : -h / 2);
      P[i + 2] = y + at[i + 2] * r;
      N[i] = lid ? 0 : faces[i] * out;
      N[i + 1] = lid || slope * out;
      N[i + 2] = lid ? 0 : faces[i + 2] * out;
    }
    this.raw(P, N, U, col, k);
    return this;
  }
  sph(x, y, z, r, col, k = "m", sx = 1, sy = 1, sz = 1, sides = 12) {
    const n = sidesOf(sides, r * Math.max(sx, sy, sz));
    this.geo(
      base("s" + n, () => new T.SphereGeometry(1, n, Math.max(5, (n * 0.7) | 0))),
      stretched.set(r * sx, 0, 0, x, 0, r * sz, 0, z, 0, 0, r * sy, y, 0, 0, 0, 1),
      col,
      k,
    );
    return this;
  }
  cap(x, y, z, r, col, th = 0.5, tilt = 0, k = "m") {
    this.geo(
      base("d" + th, () => new T.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * th)),
      new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(tilt, 0, 0)), new T.Vector3(r, r, r)),
      col,
      k,
    );
    return this;
  }
  tor(x, y, z, r, t, col, rx = Math.PI / 2, k = "m", arc = Math.PI * 2, rz = 0) {
    this.geo(
      // A thin ring needs few sides, a small one few turns: nobody can tell, and there are hundreds of them.
      base("t" + [r, t, arc], () => new T.TorusGeometry(r, t, t < 0.07 ? 5 : 8, r > 1 ? 24 : Math.max(6, Math.ceil(((r < 0.12 ? 14 : r < 0.45 ? 18 : 24) * arc) / (Math.PI * 2))), arc)),
      new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz)), new T.Vector3(1, 1, 1)),
      col,
      k,
    );
    return this;
  }
  poly(pts, col, k = "m", uv) {
    const Q = pts.map((q) => [q[0], q[2], q[1]]),
      n = nrm(crs(sub(Q[1], Q[0]), sub(Q[2], Q[0]))),
      t = Math.abs(n[1]) > 0.98 ? [1, 0, 0] : nrm(crs([0, 1, 0], n)),
      b = crs(n, t),
      P = [],
      N = [],
      U = [];
    for (let i = 1; i < Q.length - 1; i++)
      for (const j of [0, i, i + 1]) {
        P.push(...Q[j]);
        N.push(...n);
        U.push(...(uv ? uv[j] : [dot(Q[j], t), dot(Q[j], b)]));
      }
    this.raw(P, N, U, col, k);
    return this;
  }
  slab(pts, h, col, k, side) {
    const lo = pts.map((q) => [q[0], q[1], q[2] - h]);
    this.poly(pts, col, k);
    this.poly(lo, side || col);
    pts.forEach((q, i) => {
      const j = (i + 1) % pts.length;
      this.poly([q, pts[j], lo[j], lo[i]], side || col);
    });
    return this;
  }
  pane(x, y, z, w, h, k = "wi", col = "#ffffff") {
    return this.poly(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y, z + h],
        [x, y, z + h],
      ],
      col,
      k,
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
  }
  pool(x, y, z, w, d, col) {
    return this.poly(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + d, z],
        [x, y + d, z],
      ],
      col,
      "po",
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
  }
  /** A rod from one point to another, six sides; its ends stay open. */
  rod(p, q, r, col, k = "m", n = 6) {
    const a = new T.Vector3(p[0], p[2], p[1]),
      d = new T.Vector3(q[0], q[2], q[1]).sub(a),
      l = d.length() || 1e-3;
    this.geo(
      base("r" + n, () => new T.CylinderGeometry(1, 1, 1, n, 1, true)),
      new T.Matrix4().compose(a.addScaledVector(d, 0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), new T.Vector3(r, l * 1.04, r)),
      col,
      k,
    );
    return this;
  }
  /** A tuft of leaves: eight faces, for those one plants by the hundred. */
  leaf(x, y, z, r, col, sx = 1, sy = 1, sz = 1) {
    this.geo(
      base("leaf", () => new T.OctahedronGeometry(1, 0)),
      new T.Matrix4().compose(new T.Vector3(x, z, y), new T.Quaternion().setFromEuler(new T.Euler(x * 7, z * 5, y * 9)), new T.Vector3(r * sx, r * sz, r * sy)),
      col,
      "m",
    );
    return this;
  }
  halo(x, y, z, s, col) {
    const v = new T.Vector3(x, z, y).applyMatrix4(this.M),
      l = linear(col);
    this.hl.push(v.x, v.y, v.z, s, l.r, l.g, l.b);
    return this;
  }
  bulb(x, y, z, i, r = 0.055, col) {
    const c = col || ["#ff4355", "#ffc933", "#3fe08a", "#5fb0ff"][i % 4];
    this.sph(x, y, z, r, c, i % 2 ? "tw" : "tw2", 1, 1, 1, 6);
    return this.halo(x, y, z, r * 9, shade(c, 0.55));
  }
  /** `flat`: written on the ground, when there are several (hopscotch). */
  decal(x, y, z, s, txt, flat = false) {
    this.dc.push([x, y, z, s, txt, flat, this.M]);
    return this;
  }
  group() {
    const G = new T.Group();
    for (const k in this.bk) {
      const b = this.bk[k],
        g = new T.BufferGeometry();
      for (const [n, a, q, z] of [
        ["position", b.p, 3],
        ["normal", b.n, 4, 1],
        ["color", b.c, 4, 1],
        ["uv", b.u, 2],
      ])
        if (a) g.setAttribute(n, new T.BufferAttribute(a.slice(0, b.len * q), q, !!z));
      const m = new T.Mesh(g, MAT[k]);
      m.castShadow = !NOS.has(k) && k != "dm";
      m.receiveShadow = !NOS.has(k);
      if (k == "po") m.renderOrder = 2;
      G.add(m);
    }
    if (this.hl.length) {
      const g = new T.BufferGeometry(),
        h = this.hl,
        a = [],
        s = [],
        c = [];
      for (let i = 0; i < h.length; i += 7) {
        a.push(h[i], h[i + 1], h[i + 2]);
        s.push(h[i + 3]);
        c.push(h[i + 4], h[i + 5], h[i + 6]);
      }
      g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
      g.setAttribute("s", new T.Float32BufferAttribute(s, 1));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      const p = new T.Points(g, HALO);
      p.renderOrder = 3;
      p.raycast = () => {};
      G.add(p);
    }
    if (this.dc.length > 1 && this.dc.every(([, , , , t]) => cellOf(t) >= 0)) {
      const P = [],
        U = [];
      for (const [x, y, z, s, t, flat, M] of this.dc) {
        const u = cellOf(t) % 8,
          v = 7 - Math.floor(cellOf(t) / 8);
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
          // Where the thing it is on was put.
          P.push(...new T.Vector3(x + (a - 0.5) * s, z + (flat ? 0 : (b - 0.5) * s), y - (flat ? (b - 0.5) * s : 0)).applyMatrix4(M).toArray());
          U.push((u + a) / 8, (v + b) / 8);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
      G.add(new T.Mesh(g, DM[SHEET]));
      return G;
    }
    for (const [x, y, z, s, t, , M] of this.dc) {
      const m = new T.Mesh(DG, dmat(t));
      m.position.set(x, z, y);
      m.scale.set(s, s, s);
      m.applyMatrix4(M);
      G.add(m);
    }
    return G;
  }
}

export const DG = new T.PlaneGeometry(1, 1);
/** Once on the graphics card, the shapes of `G` aren't kept here as well; but for the sheet all decals lie on, which serves again. */
export function handOver(G) {
  G.traverse((o) => {
    if (!o.geometry || o.geometry == DG) return;
    o.geometry.computeBoundingSphere();
    o.geometry.computeBoundingBox();
    for (const a of Object.values(o.geometry.attributes))
      a.onUpload(function () {
        this.array = null;
      });
  });
}

export const DM = {};

/** Several signs on one thing: drawn from one sheet, in one stroke. -1: it is full. */
const SHEET = "\n";
const cells = new Map();
function cellOf(t) {
  if (cells.has(t)) return cells.get(t);
  if (cells.size > 63) return -1;
  DM[SHEET] ??= bend(new T.MeshBasicMaterial({ map: Object.assign(new T.CanvasTexture(Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 })), { encoding: T.sRGBEncoding }), transparent: true }));
  const i = cells.size,
    { map } = DM[SHEET],
    g = map.image.getContext("2d");
  g.font = "92px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 70);
  map.needsUpdate = true;
  cells.set(t, i);
  return i;
}
const dmat = (t) =>
  DM[t] ||
  (DM[t] = bend(new T.MeshBasicMaterial({
    map: (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      g.font = "92px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t, 64, 70);
      const x = new T.CanvasTexture(c);
      x.encoding = T.sRGBEncoding;
      return x;
    })(),
    transparent: true,
  })));
