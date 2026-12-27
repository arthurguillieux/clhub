import * as T from "three";
import { rand } from "./bricks";
import { world } from "./state";

/** What burns: molten rock and flames, drawn by the graphics card from one small tile of noise. `clock` runs with the page, `heat` with what happens. */
export const fireClock = { value: 0 };
export const fireHeat = { value: 0 };
let tile = null;
/** Four octaves of soft noise that joins at its edges; a second one, elsewhere, in the green. */
function noise() {
  if (tile) return tile;
  const n = 256,
    d = new Uint8Array(n * n * 4);
  world.seed = 91;
  const f = [new Float32Array(n * n), new Float32Array(n * n)];
  for (const a of f)
    for (const [cells, k] of [[4, 0.5], [8, 0.27], [16, 0.15], [32, 0.08]]) {
      const g = Array.from({ length: cells * cells }, () => rand());
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const [u, v] = [(x / n) * cells, (y / n) * cells],
            [i, j] = [u | 0, v | 0],
            [p, q] = [u - i, v - j].map((t) => t * t * (3 - 2 * t)),
            at = (c, r) => g[(c % cells) + (r % cells) * cells];
          a[y * n + x] += k * ((at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q);
        }
    }
  for (const a of f) {
    let [lo, hi] = [1, 0];
    for (const v of a) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
    for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo);
  }
  for (let i = 0; i < n * n; i++) d.set([f[0][i] * 255, f[1][i] * 255, 0, 255], i * 4);
  tile = new T.DataTexture(d, n, n, T.RGBAFormat);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  return tile;
}
const still = (m) => ((m.raycast = () => {}), (m.userData.molten = true), m);

/**
 * Molten rock along a strip `w` wide and `l` long, that runs down its length: dark plates that part on gold.
 * `fall`: it hangs, bulges and tears into threads at its sides.
 */
export function lava(w, l, { speed = 0.1, fall = false, seed = 0 } = {}) {
  const g = new T.PlaneGeometry(w, l, fall ? 14 : 1, fall ? 24 : 1);
  if (fall) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2),
        v = 0.5 - p.getY(i) / l;
      // It leaves the lip, leans out and widens towards the bottom.
      p.setX(i, p.getX(i) * (0.72 + v * v * 0.4));
      p.setZ(i, Math.sqrt(Math.max(0, 1 - u * u)) * 0.4 + Math.sin(Math.min(1, v * 2.2) * 1.57) * 0.35);
    }
  }
  const m = new T.ShaderMaterial({
    uniforms: { t: fireClock, hot: fireHeat, n: { value: noise() }, size: { value: new T.Vector2(w, l) }, run: { value: speed }, seed: { value: seed } },
    defines: fall ? { FALL: 1 } : {},
    transparent: fall,
    depthWrite: !fall,
    toneMapped: false,
    vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      uniform float t,hot,run,seed;uniform sampler2D n;uniform vec2 size;varying vec2 q;
      void main(){
        vec2 p=vec2(q.x*size.x,q.y*size.y+seed*3.7);
        float side=min(q.x,1.-q.x)*size.x,k;
        #ifdef FALL
          vec2 a=vec2(p.x*.34,p.y*.045+t*run);
          float w=texture2D(n,a*.7).r;
          float s=texture2D(n,a+vec2(w*.10,0.)).r*.62+texture2D(n,vec2(p.x*.95+w*.12,p.y*.08+t*run*1.7)).g*.38;
          k=smoothstep(.22,.80,s);
          float rag=texture2D(n,vec2(p.y*.10+t*run*1.3,q.x>.5?.31:.77)).r;
          float edge=smoothstep(.02+rag*.20,.10+rag*.30,side);
          if(edge<.02)discard;
          k*=.35+.65*smoothstep(0.,.55,side);
          k=k*.92+.16*smoothstep(.22,0.,q.y);
        #else
          p.y+=t*run*2.2;
          vec2 a=p*.13;
          vec2 w=vec2(texture2D(n,a+vec2(t*.006,0.)).r,texture2D(n,a+vec2(.4,-t*.008)).g)-.5;
          float c=texture2D(n,p*.17+w*.30).r;
          float e=texture2D(n,p*.46+w*.42+vec2(0.,t*.012)).g;
          // Plates: where the two noises cross their middle, the crust is open.
          float v=min(abs(c-.5)*3.4,abs(e-.5)*4.2+.10);
          k=1.-smoothstep(.0,.62,v);
          k=k*.86+.30*smoothstep(.52,.9,c);
          k*=.45+.55*smoothstep(0.,.42,side);
        #endif
        k=clamp(k*(1.+hot*.22)+.03*sin(t*1.7+p.y),0.,1.);
        vec3 col=mix(vec3(.075,.018,.022),vec3(.50,.035,.012),smoothstep(.04,.30,k));
        col=mix(col,vec3(.98,.22,.025),smoothstep(.26,.58,k));
        col=mix(col,vec3(1.,.58,.10),smoothstep(.54,.80,k));
        col=mix(col,vec3(1.,.93,.62),smoothstep(.80,1.,k));
        #ifdef FALL
          gl_FragColor=vec4(col,edge);
        #else
          gl_FragColor=vec4(col,1.);
        #endif
      }`,
  });
  return still(new T.Mesh(g, m));
}

/**
 * Flames that always face whoever looks: one drawing for all of them. Each is [x, y, z, width, height]; the eye turns
 * around them, their feet stay where they are. `near`: that much closer to the eye than what wears them.
 */
export function flames(list, { soft = 1, near = 0 } = {}) {
  const n = list.length,
    [P, U, S] = [new Float32Array(n * 12), new Float32Array(n * 8), new Float32Array(n * 12)],
    I = [];
  world.seed = 57;
  list.forEach(([x, y, z, w, h], i) => {
    const s = rand() * 10;
    [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].forEach(([u, v], j) => {
      P.set([x, z, y], (i * 4 + j) * 3);
      U.set([u, v], (i * 4 + j) * 2);
      S.set([w, h, s], (i * 4 + j) * 3);
    });
    I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(P, 3));
  g.setAttribute("uv", new T.BufferAttribute(U, 2));
  g.setAttribute("size", new T.BufferAttribute(S, 3));
  g.setIndex(I);
  const m = new T.ShaderMaterial({
    uniforms: { t: fireClock, hot: fireHeat, n: { value: noise() }, soft: { value: soft }, near: { value: near } },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec3 size;uniform float hot,near;varying vec2 q;varying float s,r;
      void main(){
        q=uv;s=size.z;r=size.y/size.x;
        vec4 c=modelViewMatrix*vec4(position,1.);
        vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),x=normalize(cross(up,-c.xyz));
        c.xyz-=normalize(c.xyz)*near;
        c.xyz+=x*uv.x*size.x*(1.+hot*.18)+up*uv.y*size.y*(1.+hot*(hot<0.?1.12:.55));
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader: `
      uniform float t,soft;uniform sampler2D n;varying vec2 q;varying float s,r;
      void main(){
        float y=q.y,x=q.x*2.;
        // The body sways, more and more towards its tip.
        x+=(texture2D(n,vec2(s*.13+.2,y*.22*r*.5-t*.23)).r-.5)*1.25*y;
        float a=texture2D(n,vec2(q.x*.42+s,y*.20*r-t*.40)).r,b=texture2D(n,vec2(q.x*.95+s*1.7,y*.42*r-t*.72)).g;
        float w=mix(a,b,.42);
        // A drop: round at the foot, drawn to a point; the noise bites into it from above.
        float body=.80*pow(max(0.,1.-y),.72)*smoothstep(-.07,.15,y)+.03;
        float d=1.-abs(x)/max(body,.001);
        float k=d*.95+(w-.52)*(1.1+y*2.3)-y*.18;
        float f=smoothstep(0.,.20*soft,k)*smoothstep(0.,.05,y);
        if(f<.004)discard;
        float core=k*(1.35-y*.95);
        vec3 col=mix(vec3(.62,.03,.02),vec3(1.,.20,.02),smoothstep(.02,.26,core));
        col=mix(col,vec3(1.,.56,.06),smoothstep(.24,.52,core));
        col=mix(col,vec3(1.,.92,.55),smoothstep(.50,.92,core));
        gl_FragColor=vec4(col*f,f*.62);
      }`,
  });
  const o = still(new T.Mesh(g, m));
  o.frustumCulled = false;
  o.renderOrder = 3;
  return o;
}
