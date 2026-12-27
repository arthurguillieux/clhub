import * as T from "three";
import { shade } from "./bricks";
import { ogive, strip } from "./greathall";

/** A room that is still being built, seen from its doorway: bare boards, a wall half painted, a ladder. Nothing of it stands: the picture is worked out for each eye, so that it turns as one walks by. */

let tools = null;
/** What the workers left, at two depths: against the back wall (left half), in the middle of the room (right half). */
function left() {
  if (tools) return tools;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d"),
    box = (x, y, w, h, col) => ((g.fillStyle = col), g.fillRect(x, 512 - y - h, w, h)),
    line = (col, wide, ...p) => {
      g.strokeStyle = col;
      g.lineWidth = wide;
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, 512 - y) : g.moveTo(x, 512 - y)));
      g.stroke();
    };
  // The ladder leans on the wall, a paint pot hangs from it.
  line("#8a5f34", 13, [84, 4], [142, 372]);
  line("#8a5f34", 13, [168, 4], [196, 372]);
  for (let i = 0; i < 9; i++) line("#b98650", 9, [92 + i * 6.2, 38 + i * 38], [172 + i * 3.1, 38 + i * 38]);
  line("#3a3340", 4, [178, 232], [190, 206], [204, 232]);
  box(174, 178, 36, 32, "#d9dde4");
  box(174, 200, 36, 10, "#ffffff");
  // Rolls of paper, boards that wait.
  for (const [x, w, h, col] of [[352, 20, 230, "#a87842"], [378, 24, 268, "#c4935a"], [408, 18, 206, "#96683a"], [430, 26, 250, "#b9874e"]]) box(x, 4, w, h, col);
  // In front: a table on its trestles, the plans on it.
  for (const x of [600, 748]) {
    line("#7d5630", 10, [x, 118], [x - 26, 4]);
    line("#7d5630", 10, [x, 118], [x + 26, 4]);
  }
  box(566, 116, 218, 13, "#c99a5f");
  g.fillStyle = "#2f63b8";
  g.beginPath();
  g.moveTo(612, 512 - 131);
  g.lineTo(720, 512 - 131);
  g.lineTo(742, 512 - 146);
  g.lineTo(634, 512 - 146);
  g.fill();
  line("#dbe8ff", 2, [640, 137], [716, 137]);
  box(752, 129, 15, 26, "#f0e6d2");
  // Something under a sheet, and a carton where somebody sleeps.
  g.fillStyle = "#e4dccb";
  g.beginPath();
  g.moveTo(846, 508);
  g.bezierCurveTo(852, 380, 858, 330, 896, 322);
  g.bezierCurveTo(930, 300, 962, 330, 970, 372);
  g.bezierCurveTo(986, 420, 990, 470, 1000, 508);
  g.fill();
  for (const [x, y] of [[880, 360], [916, 344], [950, 380]]) line("rgba(120,104,84,.4)", 5, [x, 512 - y], [x - 10, 92], [x - 16, 6]);
  const t = new T.CanvasTexture(c);
  t.generateMipmaps = false;
  t.minFilter = T.LinearFilter;
  return (tools = t);
}

const spot = new T.Vector3();
/** The opening itself: `outline` as [x, height] pairs; the room behind is `w` wide, `h` high, `d` deep, its walls being painted in `tone`. `n` changes where the painter stopped. */
export function emptyRoom(outline, { w = 5.6, h = 5, d = 6.5, tone = "#4a6fb0", n = 0, temple = false } = {}) {
  const m = new T.ShaderMaterial({
    uniforms: { eye: { value: new T.Vector3() }, size: { value: new T.Vector3(w, h, d) }, tone: { value: new T.Color(tone) }, n: { value: n }, tools: { value: left() } },
    defines: temple ? { TEMPLE: 1 } : {},
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: "varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      uniform vec3 eye,size,tone;uniform float n;uniform sampler2D tools;varying vec3 q;
      float r1(float v){return fract(sin(v*127.1+n*3.7)*43758.55);}
      // The edge a roller leaves.
      float edge(float u){float i=floor(u*3.2);return mix(r1(i),r1(i+1.),smoothstep(.42,.58,fract(u*3.2)))*.55;}
      vec3 wall(float u,float z,float full){
        vec3 bare=vec3(.80,.74,.65)*(1.-.05*step(.985,fract(z*1.1))-.05*step(.985,fract(u*.62+step(.5,fract(z*.55))*.5)));
        float top=size.y*(.40+.34*full)+edge(u);
        vec3 fresh=tone*(.96+.06*step(.5,fract(u*1.6)));
        return mix(bare,fresh,1.-smoothstep(top,top+.03,z));
      }
      void main(){
        vec3 v=normalize(q-eye);
        v.z=min(v.z,-.0008);
        vec3 far=vec3(v.x>0.?size.x*.5:-size.x*.5,v.y>0.?size.y:0.,-size.z),k=(far-q)/v;
        float t=min(k.x,min(k.y,k.z));
        vec3 p=q+v*t,col;
        #ifdef TEMPLE
          // Black stone and gold, two fires, and at the far end the sun.
          float g=0.;
          vec3 fire=vec3(1.,.50,.18);
          if(t==k.y&&v.y<0.){
            col=vec3(.12,.07,.10)*(1.+.3*step(.97,fract(p.x*.8))+.3*step(.97,fract(p.z*.8)));
            g=step(abs(abs(p.x)-.85),.03);
            col+=vec3(.34,.05,.08)*step(abs(p.x),.78);
          }else if(t==k.y)col=vec3(.07,.04,.07);
          else{
            float u=t==k.z?p.x:p.z;
            col=mix(vec3(.30,.06,.09),vec3(.13,.07,.11),step(1.1,p.y));
            g=max(step(abs(p.y-1.1),.035),step(abs(p.y-size.y+.35),.05));
            g=max(g,step(.94,fract(u*.9))*step(p.y,1.1)*step(.2,p.y));
          }
          col=mix(col,vec3(.92,.66,.22),g);
          float lum=.30;
          for(int i=0;i<2;i++){vec3 f=vec3(i==0?-1.9:1.9,1.5,-size.z+1.1)-p;lum+=.9/(1.+dot(f,f)*.55);}
          col*=lum*vec3(1.25,.92,.74);
          if(t==k.z){float r=length(p.xy-vec2(0.,2.75));col=mix(col,vec3(1.,.36,.10),smoothstep(.72,.68,r));col=mix(col,vec3(.95,.70,.24),step(abs(r-.76),.06));col+=fire*.35/(.4+r*r*2.2);}
          for(int i=0;i<2;i++){
            vec3 f=vec3(i==0?-1.9:1.9,1.5,-size.z+1.1);
            float near=dot(f-q,v);vec3 o=q+v*near-f;
            col+=fire*(.10/(.05+dot(o,o)*2.4));
          }
          gl_FragColor=vec4(clamp(col,0.,1.),1.);
        #else
        if(t==k.y&&v.y<0.){
          float b=floor(p.x*2.6);
          col=vec3(.60,.43,.27)*(.84+.24*r1(b+9.))*(1.-.5*step(.955,fract(p.x*2.6)))*(1.-.35*step(.985,fract(p.z*.32+r1(b))));
          // A sheet on the floor, some drops of the colour.
          vec2 s=abs(p.xz-vec2(.5,-size.z*.62));
          if(s.x<1.35+.1*sin(p.z*5.)&&s.y<.95+.08*sin(p.x*6.))col=mix(vec3(.86,.83,.76),tone,step(.90,r1(floor(p.x*7.)+floor(p.z*7.)*13.))*.8);
        }else if(t==k.y)col=vec3(.58,.52,.46)*(1.-.45*step(.86,fract(p.z*.9)));
        else if(t==k.z){
          col=wall(p.x+4.,p.y,0.);
          // A tall window, still without its glass: the evening in it.
          float x=abs(p.x+.55),top=3.55-x*x*1.6;
          if(x<.78&&p.y>1.35&&p.y<top){
            col=mix(vec3(.96,.62,.44),vec3(.20,.24,.52),smoothstep(1.3,3.5,p.y));
            col=mix(col,vec3(.30,.20,.13),max(step(x,.035),step(abs(p.y-2.3),.035)));
          }else if(x<.90&&p.y>1.24&&p.y<top+.14)col=vec3(.90,.84,.73);
        }else col=wall(p.z+(v.x>0.?20.:0.),p.y,v.x>0.?1.:.3)*(v.x>0.?.86:.95);
        // One bare bulb on its wire lights all of it.
        vec3 bulb=vec3(.35,size.y*.70,-size.z*.45),to=bulb-p;
        float lum=.24+1.35/(1.+dot(to,to)*.17);
        lum*=.55+.45*min(1.,min(min(size.x*.5-abs(p.x),p.z+size.z)*1.6+(t==k.y?0.:1.),1.));
        // What stands in it, from the back to the front.
        for(int i=0;i<2;i++){
          float z=i==0?-size.z+.12:-size.z*.50,s=(z-q.z)/v.z;
          vec3 o=q+v*s;
          vec2 u=vec2(o.x/size.x+.5,o.y/(size.x*.9));
          if(s<t+.2&&u.x>.005&&u.x<.995&&u.y>0.&&u.y<.99){
            vec4 c=texture2D(tools,vec2(u.x*.5+(i==0?0.:.5),u.y));
            vec3 g=bulb-o;
            col=mix(col,c.rgb*(.34+1.2/(1.+dot(g,g)*.2))/max(lum,.1),c.a);
          }
        }
        col*=lum*vec3(1.06,.96,.82);
        float wire=length(cross(v,bulb-q)),near=dot(bulb-q,v);
        if(near>0.)col+=vec3(1.,.78,.42)*(smoothstep(.10,.05,wire)+.10/(.06+wire*wire*5.)*.32);
        // Under the arch, the thickness of the wall keeps some of the light.
        gl_FragColor=vec4(clamp(col,0.,1.),1.);
        #endif
      }`,
  });
  const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)))), m);
  o.onBeforeRender = (_, __, camera) => m.uniforms.eye.value.copy(o.worldToLocal(spot.setFromMatrixPosition(camera.matrixWorld)));
  return o;
}

/** In front of it: two posts and their rope, the sign, a cone, a pot of that colour. `W`: how wide the doorway is. */
export function barrier(b, W, tone) {
  for (const s of [-1, 1]) {
    b.cyl(s * W * 0.5, 0.85, 0, 0.2, 0.24, 0.07, "#3a3340", "me", 16).cyl(s * W * 0.5, 0.85, 0.07, 0.04, 0.04, 0.98, "#d9b25a", "me", 10).sph(s * W * 0.5, 0.85, 1.1, 0.085, "#e6c56c", "me", 1, 1, 1, 12);
  }
  const rope = (t) => [-W * 0.5 + W * t, 0.85, 1.0 - Math.sin(t * Math.PI) * 0.3];
  for (let i = 0; i < 12; i++) b.rod(rope(i / 12), rope((i + 1) / 12), 0.035, i % 2 ? "#ffcf33" : "#2a2118", "m", 7);
  // The sign hangs from the rope.
  for (const s of [-1, 1]) b.rod([s * 0.42, 0.86, 0.74], [s * 0.42, 0.9, 0.62], 0.012, "#3a3340", "me", 5);
  b.box(-0.6, 0.88, 0.2, 1.2, 0.05, 0.44, "#ffcf33", "m", 0.03);
  for (let i = 0; i < 5; i++) b.poly([[-0.58 + i * 0.24, 0.935, 0.22], [-0.47 + i * 0.24, 0.935, 0.22], [-0.35 + i * 0.24, 0.935, 0.62], [-0.46 + i * 0.24, 0.935, 0.62]], "#2a2118");
  b.cyl(W * 0.5 + 0.5, 1.0, 0, 0.19, 0.19, 0.04, "#e8632a", "m", 14).cyl(W * 0.5 + 0.5, 1.0, 0.04, 0.035, 0.14, 0.46, "#e8632a", "m", 14).cyl(W * 0.5 + 0.5, 1.0, 0.2, 0.082, 0.105, 0.1, "#fbf6ea", "m", 14);
  b.cyl(-W * 0.5 - 0.5, 0.8, 0, 0.17, 0.14, 0.28, "#8d97a6", "me", 14).cyl(-W * 0.5 - 0.5, 0.8, 0.23, 0.15, 0.15, 0.03, tone, "m", 14).rod([-W * 0.5 - 0.44, 0.8, 0.24], [-W * 0.5 - 0.24, 0.86, 0.6], 0.02, "#c99a5f", "wv", 6);
}
/** A pointed doorway on such a room, as high as those of the Agora. */
export function worksite(b, W, high, tone) {
  const arch = ogive(W, high * 0.58, high);
  // The leaves of its door haven't come yet: only the hinges.
  for (const s of [-1, 1]) for (const z of [0.5, 1.6]) b.box(s * W * 0.5 - 0.05, 0.05, z, 0.1, 0.12, 0.14, "#3a3340", "me", 0.02);
  strip(b, [-W / 2, 0.02], [W / 2, 0.02], 0.05, 0.16, shade("#c99a5f", 0.8), "wv");
  barrier(b, W, tone);
  return arch;
}
