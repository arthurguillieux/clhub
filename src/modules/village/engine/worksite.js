import * as T from "three";
import { clamp, shade } from "./bricks";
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
export function emptyRoom(outline, { w = 5.6, h = 5, d = 6.5, tone = "#4a6fb0", n = 0, temple = false, look = temple ? "TEMPLE" : null, out = null, pics = null, salon = false, along = 0, guest = null } = {}) {
  const m = new T.ShaderMaterial({
    uniforms: { eye: { value: new T.Vector3() }, size: { value: new T.Vector3(w, h, d) }, tone: { value: new T.Color(tone) }, n: { value: n }, tools: { value: left() }, ...(pics && { pics: { value: pics.map }, hung: { value: pics.n } }), ...(guest && { guest: { value: guest } }), ...(out && { sky: { value: new T.Color(out.sky) }, dusk: { value: new T.Color(out.far) }, ground: { value: new T.Color(out.ground) }, road: { value: new T.Color(out.road) } }) },
    defines: { ...(look && { [look]: 1 }), ...(salon && { SALON: 1 }), ...(along && { ALONG: along + "." }), ...(guest && { GUEST: 1 }) },
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: "varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      uniform vec3 eye,size,tone;uniform float n;uniform sampler2D tools;varying vec3 q;uniform vec3 sky,dusk,ground,road;uniform sampler2D pics;uniform float hung;uniform sampler2D guest;
      // The founders' portraits stand upright, what hangs in a room of the museum lies.
      #ifdef ALONG
        // Upright on the wall one walks along, as large as they are.
        #define wide (size.z/(hung+1.))
        const vec2 h=vec2(1.05,1.40);const float level=2.55;const float odd=2.;const float bright=1.2;
      #elif defined(SALON)
        const float wide=1.72;const vec2 h=vec2(.62,.47);const float level=1.74;const float odd=1.5;const float bright=.8;
      #else
        const float wide=1.36;const vec2 h=vec2(.45,.60);const float level=1.78;const float odd=2.;const float bright=1.35;
      #endif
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
        #elif defined(BOOKS)
          // The library: books up to the ceiling on both sides, the blue carpet, and far away the pipes of the organ.
          vec3 gold=vec3(.86,.62,.24);
          float lum=.34;
          if(t==k.y&&v.y<0.){
            col=vec3(.24,.13,.07)*(.85+.3*r1(floor(p.x*2.6)+9.));
            col=mix(col,vec3(.08,.14,.36),step(abs(p.x),1.05));
            col=mix(col,gold,step(abs(abs(p.x)-.95),.035));
          }else if(t==k.y){
            col=vec3(.05,.09,.24);
            col=mix(col,gold*.8,step(.94,max(fract(p.x*.7+.5),fract(p.z*.7))));
          }else if(t==k.z){
            col=vec3(.07,.10,.24);
            float i=floor(p.x*3.6),x=abs(fract(p.x*3.6)-.5),top=4.6-abs(p.x)*.75;
            if(p.y>1.3&&p.y<top)col=mix(vec3(.30,.17,.05),gold*1.35,smoothstep(.5,.12,x))*(.82+.18*step(.5,fract(i*.5)));
            else if(p.y<=1.3)col=vec3(.26,.14,.07)*(1.-.4*step(.93,fract(p.x*1.4)));
            lum=.75;
          }else{
            // Eight shelves; each book has its width, its height and its cloth.
            float row=floor(p.y*1.55),y=fract(p.y*1.55),i=floor(p.z*7.5+r1(row+(v.x>0.?40.:0.))),u=fract(p.z*7.5+r1(row+(v.x>0.?40.:0.))),r=r1(i+row*31.+(v.x>0.?7.:0.));
            vec3 cloth=r<.38?vec3(.13,.23,.52):r<.58?vec3(.40,.10,.13):r<.76?vec3(.12,.30,.24):r<.9?vec3(.52,.36,.18):vec3(.74,.66,.50);
            col=vec3(.10,.05,.03);
            if(y>.10&&y<.70+.22*r1(i*1.7+row))col=cloth*(.72+.5*u*(1.-u)*2.)*(1.-.6*step(.93,u));
            if(abs(y-.30)<.02&&r>.3)col=gold*.9;
            col=mix(col,vec3(.33,.18,.09),step(y,.10));
            col=mix(col,gold*.75,step(.955,fract(p.z*.42)));
          }
          vec3 warm=vec3(0.);
          for(int i=0;i<4;i++){
            vec3 c=vec3(0.,3.5,-size.z*(float(i)+.6)*.24),to=c-p;
            lum+=.80/(1.+dot(to,to)*.24);
            float near=dot(c-q,v);
            if(near>0.){vec3 o=q+v*near-c;warm+=vec3(1.,.66,.28)*(.016/(.010+dot(o,o)*2.2));}
          }
          gl_FragColor=vec4(clamp(col*lum*vec3(1.14,1.,.86)+min(warm,vec3(.85)),0.,1.),1.);
        #elif defined(GALLERY)
          // The founders' corridor as it is: their portraits side by side, the red carpet, the candles between them. ALONG: one looks down it from one end, the portraits on the left (1) or on the right (-1).
          vec3 gold=vec3(.80,.56,.20);
          if(t==k.y&&v.y<0.){
            float b=floor(p.z*3.6);
            col=vec3(.42,.24,.13)*(.82+.30*r1(b+4.+floor(p.x*.8+r1(b)*3.)*7.))*(1.-.45*step(.94,fract(p.z*3.6)));
            float c=abs(p.z+size.z*.52);
            #ifdef ALONG
            c=abs(p.x);
            #elif defined(SALON)
            c=max(c,abs(p.x)-1.3);
            #endif
            col=mix(col,vec3(.60,.08,.15),step(c,.62));
            col=mix(col,gold,step(abs(c-.56),.03));
          }else if(t==k.y)col=vec3(.20,.12,.08);
          else{
            float u=t==k.z?p.x:p.z;
            // Damask above, wood below.
            vec2 d=vec2(fract(u*2.4+.5*step(.5,fract(p.y*1.2)))-.5,fract(p.y*2.4)-.5);
            col=tone*(1.+.35*smoothstep(.20,.12,length(d*vec2(1.5,1.))));
            col=mix(col,vec3(.27,.15,.09)*(1.-.35*step(.92,fract(u*2.2))),step(p.y,.74));
            col=mix(col,vec3(.36,.20,.12),step(abs(p.y-.77),.04));
            #ifdef ALONG
            // At the other end, a tall doorway and the light of the halls.
            if(t==k.z){
              float m=max(abs(p.x)-.85,p.y-3.1);
              col=m<0.?vec3(1.35,1.02,.62)*(.75+.25*p.y/3.1):m<.16?gold*1.2:col;
            }
            if(t==k.x&&p.x*ALONG<0.){
              float n=hung,x=(ALONG>0.?-p.z:size.z+p.z)-wide*.5,i=clamp(floor(x/wide),0.,n-1.);
            #else
            if(t==k.z){
              float n=hung,x=p.x+wide*n*.5,i=clamp(floor(x/wide),0.,n-1.);
            #endif
              vec2 f=vec2(x-(i+.5)*wide,p.y-level);
              float m=max(abs(f.x)-h.x,abs(f.y)-h.y);
              if(m<0.)col=texture2D(pics,vec2((i+f.x/(2.*h.x)+.5)/n,f.y/(2.*h.y)+.5)).rgb*bright;
              else if(m<.13)col=gold*(m<.03?.45:.85+.5*smoothstep(.07,.0,abs(m-.075)));
              else col*=.72+.28*smoothstep(.13,.42,m);
            }
          }
          float lum=.52;
          vec3 warm=vec3(0.);
          for(int i=0;i<5;i++){
            #ifdef ALONG
            vec3 c=vec3(-ALONG*(size.x*.5-.2),2.9,-size.z*(float(i)+.5)*.2),to=c-p;
            #else
            vec3 c=vec3((float(i)-odd)*wide,1.85,-size.z+.16),to=c-p;
            #endif
            lum+=.42/(1.+dot(to,to)*1.1);
            float near=dot(c-q,v);
            if(near>0.){vec3 o=q+v*near-c;warm+=vec3(1.,.62,.24)*(.012/(.008+dot(o,o)*3.));}
          }
          col=col*lum*vec3(1.12,1.,.86)+min(warm,vec3(.9));
          #ifdef GUEST
          {
            float z=-size.z*.62,s=(z-q.z)/v.z;
            vec3 o=q+v*s;
            // On his block.
            if(max(abs(o.x),abs(o.y-.24)*2.2)<.53)col=vec3(.36,.25,.16)*(o.y>.36?vec3(.75,1.7,.6):vec3(1.));
            vec2 u=vec2(o.x/1.15+.5,(o.y-.48)/2.3);
            if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 c=texture2D(guest,u);col=mix(col,c.rgb,step(.5,c.a));}
          }
          #endif
          gl_FragColor=vec4(clamp(col,0.,1.),1.);
        #elif defined(WOMEN)
          // The corridor of the women, as one is about to walk into it: their pictures on both sides, lit one by one, the violet carpet, and the last frame at the very end.
          vec3 gold=vec3(.86,.64,.24);
          float step1=size.z/6.4,x=-p.z-step1*.2,i=clamp(floor(x/step1),0.,5.),at=x-(i+.5)*step1;
          if(t==k.y&&v.y<0.){
            float b=floor(p.x*3.)+floor(p.z*1.5)*7.;
            col=vec3(.25,.14,.11)*(.85+.3*r1(b));
            float c=abs(p.x);
            col=mix(col,gold,step(c,1.22));
            col=mix(col,vec3(.17,.06,.24),step(c,1.15));
            col=mix(col,vec3(.38,.13,.46),step(c,.92));
            col=mix(col,gold,step(abs(c-.95),.02));
            vec2 m=vec2(p.x,mod(p.z,1.75)-.87);
            col=mix(col,gold,step(length(m),.32)*step(.27,length(m-vec2(.14,0.))));
          }else if(t==k.y)col=vec3(.11,.06,.15);
          else{
            float u=t==k.z?p.x:p.z;
            col=mix(vec3(.13,.07,.21),vec3(.33,.16,.37),smoothstep(size.y,size.y*.45,p.y));
            vec2 d=vec2(fract(u*1.2+.5*step(.5,fract(p.y*.7)))-.5,fract(p.y*1.4)-.5);
            col+=vec3(.12,.08,.04)*step(abs(length(d)-.2),.035)*step(d.x,.08);
            col=mix(col,vec3(.17,.08,.11)*(1.-.4*step(.93,fract(u*1.1))),step(p.y,1.));
            col=mix(col,gold,step(abs(p.y-1.03),.035)+step(abs(p.y-size.y+.12),.10));
            vec2 f=t==k.z?vec2(p.x,p.y-2.9):vec2(at,p.y-2.75),half2=t==k.z?vec2(1.05,1.4):vec2(1.32,.99);
            float m=max(abs(f.x)-half2.x,abs(f.y)-half2.y);
            if(m<0.){
              if(t==k.z)col=vec3(.55,.21,.68)*(.72+.3*sin(p.x*24.+sin(p.y*3.)*.6));
              else{
                float r=step(0.,p.x),s=f.x/(2.*half2.x);
                col=texture2D(pics,vec2((i*2.+r+mix(s,-s,r)+.5)/hung,f.y/(2.*half2.y)+.5)).rgb*1.25;
              }
            }else if(m<.2)col=gold*(m<.04?.5:.8+.5*smoothstep(.09,.0,abs(m-.11)));
            else col*=.65+.35*smoothstep(.2,.55,m);
          }
          // A lamp above each picture, a candle between two.
          vec3 to=vec3(size.x*.5-abs(p.x)-.4,3.9-p.y,at);
          float lum=.46+.85/(1.+dot(to,to)*.42);
          vec2 e=vec2(step1*.5-abs(at),p.y-2.75);
          vec3 warm=t==k.x?vec3(1.,.60,.24)*(.035/(.03+dot(e,e))):vec3(0.);
          vec3 last=vec3(0.,2.6,-size.z+1.)-p;
          lum+=.9/(1.+dot(last,last)*.3);
          col=(col*lum+min(warm,vec3(.8)))*mix(1.,.72,smoothstep(6.,size.z,-p.z));
          gl_FragColor=vec4(clamp(col,0.,1.),1.);
        #elif defined(HALL)||defined(ROOM)
          float u=t==k.z?p.x:p.z;
          vec3 gold=vec3(.84,.62,.26);
          #ifdef HALL
          // The great hall: its chequered floor, the red carpet that leads there, a tall window full of colours.
          if(t==k.y&&v.y<0.){
            vec2 c=vec2(p.x+p.z,p.x-p.z)*.55;
            col=mix(vec3(.90,.86,.78),vec3(.76,.66,.52),mod(floor(c.x)+floor(c.y),2.));
            col=mix(col,vec3(.72,.12,.20),step(abs(p.x),.72));
            col=mix(col,gold,step(abs(abs(p.x)-.66),.03));
          }else{
            col=vec3(.86,.79,.67)*(1.-.10*step(.95,fract(p.y*1.3))-.10*step(.97,fract(u*.7+step(.5,fract(p.y*.65))*.5)));
            float x=abs(t==k.z?abs(p.x)-1.15:mod(u,2.2)-1.1),top=3.5-x*x*2.2;
            if(x<.46&&p.y>.9&&p.y<top){
              vec2 q2=vec2(u*5.+.5*step(.5,fract(p.y*2.5)),p.y*5.);
              float r=r1(floor(q2.x)+floor(q2.y)*17.);
              col=mix(vec3(.16,.38,.66),mix(vec3(.20,.60,.52),vec3(.96,.72,.28),step(.62,r)),step(.34,r))*1.25;
              col*=1.-.6*step(.90,max(fract(q2.x),fract(q2.y)));
            }else if(x<.56&&p.y>.8&&p.y<top+.12)col=vec3(.97,.93,.85);
          }
          float lum=.98;
          #else
          // Another room of the museum: parquet, a carpet, frames on a coloured wall.
          if(t==k.y&&v.y<0.){
            float b=floor(p.x*3.4);
            col=vec3(.74,.52,.32)*(.86+.22*r1(b+floor(p.z*.7+r1(b)*3.)*7.))*(1.-.25*step(.95,fract(p.x*3.4)));
            col=mix(col,vec3(.62,.20,.27),step(abs(p.x),1.5)*step(abs(p.z+size.z*.55),1.1));
          }else{
            col=tone*(1.04+.04*step(.5,fract(u*3.)));
            col=mix(col,tone*.68,step(p.y,.62));
            col=mix(col,gold,step(abs(p.y-.65),.035));
            float i=floor(u/1.5+.5),x=u-i*1.5;
            vec2 f=vec2(abs(x)/(.42+.10*r1(i)),abs(p.y-1.85)/(.40+.14*r1(i+3.)));
            float m=max(f.x,f.y);
            if(m<1.)col=m>.86?gold:mix(vec3(.93,.90,.82),mix(vec3(.35,.55,.72),vec3(.85,.52,.36),r1(i+8.)),smoothstep(-.3,.3,sin(x*7.+i)*.18+1.80-p.y+r1(i)*.2));
          }
          float lum=.80;
          #endif
          vec3 to=vec3(0.,size.y*.8,-size.z*.5)-p;
          lum=lum*.62+.75/(1.+dot(to,to)*.16);
          gl_FragColor=vec4(clamp(col*lum*vec3(1.06,.98,.88),0.,1.),1.);
        #elif defined(OUTSIDE)
          // The village: the road goes away between the trees.
          if(v.y<0.&&k.y>0.){
            vec3 g=q+v*k.y;
            float away=smoothstep(4.,34.,-g.z),w=1.35+.12*sin(g.z*1.3);
            col=mix(ground,road*(.92+.12*r1(floor(g.x*1.6)+floor(g.z*1.2)*7.)),smoothstep(w+.12,w-.12,abs(g.x)));
            col=mix(col,dusk,away*.85);
          }else{
            col=mix(dusk,sky,smoothstep(.0,.55,v.y));
          }
          for(int i=2;i>=0;i--){
            float z=-7.-float(i)*5.,s=(z-q.z)/v.z;
            vec3 o=q+v*s;
            float cell=floor(o.x/2.3),x=mod(o.x,2.3)-1.15,h=2.4+2.2*r1(cell+float(i)*13.),y=o.y/h;
            if(abs(o.x)>2.2&&y>0.&&y<1.){
              float r=(1.-y)*(.72+.28*fract(y*3.2)*-1.+.28);
              vec3 c=mix(vec3(.10,.30,.24),ground,step(.62,fract(y*3.2))*.55);
              col=mix(col,mix(c,dusk,.18+float(i)*.22),smoothstep(r*1.1+.03,r*1.1-.03,abs(x))*step(.10,y));
            }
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
  o.onBeforeRender = (_, __, camera) => {
    const eye = m.uniforms.eye.value.copy(o.worldToLocal(spot.setFromMatrixPosition(camera.matrixWorld)));
    // A long corridor is seen as whoever is about to walk into it sees it: from up there, one would only see its carpet.
    if (look == "WOMEN") eye.set(clamp(eye.x * 0.12, -0.9, 0.9), 2.3 + clamp(eye.y * 0.03, 0, 0.5), clamp(eye.z * 0.25, 2.8, 4.5));
    if (along) eye.set(clamp(eye.x * 0.12, -0.7, 0.7) + along * 0.5, 2.1 + clamp(eye.y * 0.03, 0, 0.5), clamp(eye.z * 0.25, 2.6, 4.5));
  };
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
