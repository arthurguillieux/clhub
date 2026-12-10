/**
 * À l'antenne !'s pictures: the studio lot at night, drawn as SVG and turned into bitmaps once, so the canvas
 * only has to place them. Sprites are one cell high (48×40 a cell) and face right.
 */
export const CW = 48;
export const CH = 40;
const W = CW * 9;
const H = CH * 13;

const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}">${body}</svg>`;
const grad = (id: string, from: string, to: string, across = false) => `<linearGradient id="${id}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const shadow = (cx: number, rx: number, cy = 36) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="3.4" fill="#000" opacity=".38"/>`;
const wheel = (cx: number, cy: number, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#15151d"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="#9aa1b5"/><circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="#2a2a36"/>`;
const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");

const voiturette = svg(96, 40, `<defs>${grad("c", "#ffd978", "#e09a24")}${grad("r", "#fffaf0", "#d9d2c2")}</defs>${shadow(48, 44)}
  <path d="M30 6h42q4 0 4 3v2H27V9q0-3 3-3z" fill="url(#r)"/><path d="M32 11l-3 14M70 11l3 14M51 11v13" stroke="#c9c4b6" stroke-width="1.6"/>
  <rect x="33" y="18" width="9" height="9" rx="3" fill="#5b4636"/>
  <circle cx="61" cy="17" r="5" fill="#efbf98"/><path d="M56 16q1-6 7-5l5 3h-7z" fill="#3d6fb6"/><rect x="55" y="21" width="12" height="8" rx="3" fill="#3f9b78"/>
  <path d="M8 24q0-4 5-4h17l4 6h38l4-5h8q7 1 8 8v3q0 3-4 3H11q-4 0-3-4z" fill="url(#c)"/>
  <path d="M12 29h74" stroke="#fff" stroke-width="1" opacity=".55"/><path d="M74 21l-4-8" stroke="#7a7f90" stroke-width="1.5"/>
  <rect x="86" y="26" width="5" height="4" rx="2" fill="#fffbe0"/><path d="M91 28l5-4v8z" fill="#fff6c0" opacity=".35"/><rect x="7" y="26" width="4" height="4" rx="1" fill="#e2483f"/>
  ${wheel(23, 33, 6)}${wheel(75, 33, 6)}`);

const camera = svg(48, 40, `<defs>${grad("b", "#6d7488", "#343949")}${grad("l", "#2b2f3c", "#0e1016")}</defs>${shadow(22, 17)}
  <path d="M21 22v10M21 26L9 34M21 26l12 8" stroke="#b7bdcc" stroke-width="2.4" stroke-linecap="round" fill="none"/>${wheel(9, 35, 2.8)}${wheel(21, 35, 2.8)}${wheel(33, 35, 2.8)}
  <rect x="7" y="8" width="25" height="16" rx="3.5" fill="url(#b)"/><rect x="10" y="3" width="11" height="6" rx="2" fill="#2b2f3c"/><rect x="10" y="12" width="13" height="8" rx="1.5" fill="#1b1e27"/><path d="M12 14h6M12 17h9" stroke="#6fd6ff" stroke-width="1"/>
  <rect x="31" y="11" width="8" height="10" rx="1.5" fill="url(#l)"/><path d="M39 9l6-2v18l-6-2z" fill="#171a22"/><ellipse cx="44" cy="16" rx="2.2" ry="7" fill="#7fd4ff"/><ellipse cx="43.5" cy="13" rx=".8" ry="2.4" fill="#fff" opacity=".8"/>
  <circle cx="27" cy="7" r="2.4" fill="#ff4d5e"/><circle cx="27" cy="7" r="4.6" fill="#ff4d5e" opacity=".25"/>`);

const perchman = svg(48, 40, `<defs>${grad("s", "#6fae6a", "#3d6e41")}</defs>${shadow(18, 12)}
  <path d="M15 28l-3 8M21 28l4 8" stroke="#2c3350" stroke-width="4" stroke-linecap="round"/>
  <path d="M10 20q0-6 8-6t8 6l-1 10H11z" fill="url(#s)"/>
  <circle cx="18" cy="10" r="6.4" fill="#e6b18a"/><path d="M11.6 10q-.4-8 6.4-7.4t6.4 6q-4 1-7-2-2 3-5.8 3.4z" fill="#4a3022"/>
  <path d="M11 10q1-9 8-8.6t6.600 8.600" stroke="#20222c" stroke-width="1.8" fill="none"/><rect x="9.600" y="8" width="3" height="6" rx="1.500" fill="#20222c"/>
  <circle cx="21" cy="10" r=".9" fill="#2a1c15"/>
  <path d="M8 24L40 7" stroke="#d4d8e4" stroke-width="1.8" stroke-linecap="round"/><path d="M14 22l9-1" stroke="#e6b18a" stroke-width="3" stroke-linecap="round"/>
  <g transform="rotate(-28 40 7)"><ellipse cx="40" cy="7" rx="8" ry="5.4" fill="#55565f"/>${times(9, (i) => `<path d="M${33 + i * 1.700} ${3 + (i % 3)}l-1.4 -2M${33 + i * 1.700} ${11 - (i % 3)}l-1.4 2" stroke="#6d6f7a" stroke-width=".8"/>`)}</g>`);

const chariot = svg(48, 40, `${shadow(24, 21)}
  <path d="M5 6h38M7 6v27M41 6v27M7 31h34" stroke="#c7ccda" stroke-width="2" stroke-linecap="round" fill="none"/>
  ${[["#e0568f", "#a8306a", 11], ["#5aa9e6", "#2f6f9f", 18], ["#f2c14e", "#b07f1f", 25], ["#8cc474", "#557f43", 32]]
    .map(([a, b, x]) => `<path d="M${x} 6v2M${(x as number) - 4} 12l4-4 4 4" stroke="#dfe3ee" stroke-width="1" fill="none"/><path d="M${(x as number) - 3} 11h6l2 17q-5 3-10 0z" fill="${a}"/><path d="M${x} 13v15" stroke="${b}" stroke-width="1.200"/>`)
    .join("")}
  ${wheel(9, 35, 3)}${wheel(39, 35, 3)}`);

const malle = svg(48, 40, `<defs>${grad("m", "#454b5e", "#242836")}</defs>${shadow(24, 21)}
  <rect x="5" y="9" width="38" height="23" rx="2.500" fill="url(#m)"/><rect x="5" y="9" width="38" height="23" rx="2.500" fill="none" stroke="#c3c9d8" stroke-width="2.200"/><path d="M5 17h38" stroke="#c3c9d8" stroke-width="1.400"/>
  ${[[5, 9], [43, 9], [5, 32], [43, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#e8ebf3"/><circle cx="${x}" cy="${y}" r="1" fill="#6b7183"/>`).join("")}
  <rect x="12" y="14.500" width="5" height="6" rx="1" fill="#e8ebf3"/><rect x="31" y="14.500" width="5" height="6" rx="1" fill="#e8ebf3"/>
  <g transform="rotate(-6 24 26)"><rect x="15" y="22" width="19" height="7" rx="1" fill="#ff8ad4"/><path d="M18 25.500h13" stroke="#5b1440" stroke-width="1.600" stroke-dasharray="3 1.500"/></g>
  ${wheel(11, 35, 2.800)}${wheel(37, 35, 2.800)}`);

const praticable = (len: number) => {
  const w = len * CW;
  return svg(w, 40, `<defs>${grad("p", "#e3b57e", "#b9834f")}${grad("f", "#d9deea", "#7d8396")}</defs><ellipse cx="${w / 2}" cy="36" rx="${w / 2 - 6}" ry="4" fill="#000" opacity=".4"/>
  <rect x="2" y="4" width="${w - 4}" height="27" rx="4" fill="url(#f)"/><rect x="4.500" y="6" width="${w - 9}" height="21" rx="2.500" fill="url(#p)"/>
  ${times(3, (i) => `<path d="M5 ${11 + i * 5.200}h${w - 10}" stroke="#8d5c31" stroke-width=".7" opacity=".55"/>`)}
  ${times(len * 2 - 1, (i) => `<path d="M${CW / 2 * (i + 1) + (i % 2 ? 3 : -3)} ${6 + (i % 3) * 5.200}v5.200" stroke="#8d5c31" stroke-width=".8" opacity=".6"/>`)}
  ${times(len, (i) => `<path d="M${i * CW + 20} 14l8 6m0-6l-8 6" stroke="#fff35c" stroke-width="2" opacity=".75"/>`)}
  <path d="M4.500 7h${w - 9}" stroke="#fff" stroke-width="1" opacity=".45"/>
  ${[7, w - 7].map((x) => `<circle cx="${x}" cy="8.500" r="1.300" fill="#5d6274"/><circle cx="${x}" cy="28.500" r="1.300" fill="#5d6274"/>`).join("")}
  ${wheel(12, 33.500, 3)}${wheel(w - 12, 33.500, 3)}`);
};

const runnerSvg = (back: boolean) =>
  svg(48, 40, `<defs>${grad("h", "#ffa6dd", "#d84fa4")}</defs>${shadow(24, 12, 37)}
  <path d="M19 31l-2 6M29 31l2 6" stroke="#252a45" stroke-width="4.600" stroke-linecap="round"/>
  <path d="M13 24q0-7 11-7t11 7l-1.500 9h-19z" fill="url(#h)"/>
  <path d="M14 24l-4 6M34 24l3 5" stroke="#d84fa4" stroke-width="4" stroke-linecap="round"/><circle cx="10" cy="30.500" r="2" fill="#f4c7a0"/>
  ${back ? "" : `<path d="M20 18l4 8 4-8" stroke="#29e0ff" stroke-width="1.200" fill="none"/><rect x="20.500" y="25" width="7" height="6" rx="1" fill="#fff"/><path d="M22 28h4" stroke="#d84fa4" stroke-width="1"/>`}
  <circle cx="24" cy="12" r="8.400" fill="#f4c7a0"/>
  ${
    back
      ? `<path d="M15.600 13q-1-10 8.400-10t8.400 10q-2 6-8.400 6t-8.400-6z" fill="#6a4330"/><path d="M20 7q4-2 8 0" stroke="#8a5c42" stroke-width="1" fill="none"/>`
      : `<path d="M15.500 12q-.5-9 8.500-9t8.500 8q-5 1-9-3-2.5 3.500-8 4z" fill="#6a4330"/><circle cx="21" cy="12.500" r="1.200" fill="#2a1c15"/><circle cx="27.500" cy="12.500" r="1.200" fill="#2a1c15"/><path d="M21.500 16q2.500 2 5 0" stroke="#9a4f3c" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="19" cy="15" r="1.600" fill="#f08c80" opacity=".5"/><circle cx="29.500" cy="15" r="1.600" fill="#f08c80" opacity=".5"/>`
  }
  <path d="M14.500 12q0-11 9.500-11t9.500 11" stroke="#f4f6ff" stroke-width="2" fill="none"/><rect x="12.500" y="9.500" width="4.600" height="7" rx="2.200" fill="#f4f6ff"/><rect x="31" y="9.500" width="4.600" height="7" rx="2.200" fill="#f4f6ff"/>
  ${back ? "" : `<path d="M15 16q1 4 6 3.500" stroke="#f4f6ff" stroke-width="1.200" fill="none"/>`}
  <g transform="rotate(8 37 27)"><rect x="30.500" y="22.500" width="13" height="9.500" rx="1.500" fill="#161826"/><rect x="32.500" y="24" width="9" height="3.500" rx=".6" fill="#fff"/><circle cx="34.500" cy="29.800" r="1" fill="#9aa1b5"/><circle cx="39.500" cy="29.800" r="1" fill="#9aa1b5"/></g>`);

function backdrop() {
  const set = CH; // rows 1 to 5
  const regie = CH * 6;
  const road = CH * 7;
  const loges = CH * 12;
  return svg(W, H, `<defs>${grad("sol", "#3c0c24", "#671a3a")}${grad("rue", "#262838", "#1c1e2a")}${grad("tapis", "#3d4166", "#2d3050")}${grad("bois", "#7a5238", "#563725")}
    <radialGradient id="halo"><stop offset="0" stop-color="#ffe3b0" stop-opacity=".30"/><stop offset="1" stop-color="#ffe3b0" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${CH}" fill="#0c0c14"/>
  <rect y="${set}" width="${W}" height="${CH * 5}" fill="url(#sol)"/>
  ${times(13, (i) => `<path d="M${216 + (i - 6) * 26} ${set}L${216 + (i - 6) * 62} ${regie}" stroke="#ff9ab8" stroke-width=".7" opacity=".13"/>`)}
  ${times(5, (i) => `<path d="M0 ${set + i * CH + CH}h${W}" stroke="#ff9ab8" stroke-width=".7" opacity=".1"/>`)}
  ${[[70, 90], [215, 160], [355, 100], [130, 205], [330, 200]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="76" ry="42" fill="url(#halo)"/>`).join("")}
  <path d="M0 ${set + 1}h${W}" stroke="#ff4d8d" stroke-width="2" opacity=".6"/>
  <rect y="${regie}" width="${W}" height="${CH}" fill="url(#tapis)"/>
  ${times(9, (i) => `<g transform="translate(${i * CW + 7} ${regie + 7})" opacity=".8"><rect width="34" height="18" rx="2" fill="#12131f"/><rect x="2" y="2" width="30" height="12" fill="${["#2c6f8f", "#6a3f8a", "#8a5a2c", "#2f7a55"][i % 4]}"/><path d="M4 11l7-6 5 4 7-7 7 6" stroke="#fff" stroke-width=".8" fill="none" opacity=".6"/><path d="M4 21h26" stroke="#9aa1b5" stroke-width="2" stroke-dasharray="3 2.500"/></g>`)}
  <path d="M0 ${regie + 1}h${W}M0 ${road - 1}h${W}" stroke="#a7aede" stroke-width="2" opacity=".5"/>
  <rect y="${road}" width="${W}" height="${CH * 5}" fill="url(#rue)"/>
  ${times(160, (i) => `<circle cx="${(i * 97) % W}" cy="${road + ((i * 53) % (CH * 5))}" r="${0.5 + (i % 3) * 0.25}" fill="#fff" opacity=".07"/>`)}
  ${times(4, (i) => `<path d="M0 ${road + (i + 1) * CH}h${W}" stroke="#f4d35e" stroke-width="1.600" stroke-dasharray="14 11" opacity=".38"/>`)}
  <path d="M-4 ${road + 52}C90 ${road + 20} 150 ${road + 112} 240 ${road + 84}S380 ${road + 130} 440 ${road + 108}" stroke="#08080c" stroke-width="3" fill="none" opacity=".55"/>
  <path d="M-4 ${road + 162}C110 ${road + 190} 200 ${road + 130} 300 ${road + 166}S400 ${road + 150} 440 ${road + 170}" stroke="#08080c" stroke-width="2.200" fill="none" opacity=".5"/>
  <rect y="${loges}" width="${W}" height="${CH}" fill="url(#bois)"/>
  ${times(16, (i) => `<path d="M${i * 28 + 6} ${loges}v${CH}" stroke="#2f1d12" stroke-width="1" opacity=".5"/>`)}
  <path d="M0 ${loges + 2}h${W}" stroke="#2f1d12" stroke-width="3"/>
  ${times(18, (i) => `<circle cx="${i * 24 + 12}" cy="${loges + 3}" r="2.400" fill="#fff2bd"/><circle cx="${i * 24 + 12}" cy="${loges + 3}" r="6" fill="#ffe08a" opacity=".18"/>`)}`);
}

export const LOOKS = {
  backdrop: { w: W, h: H, markup: backdrop },
  voiturette: { w: 96, h: CH, markup: () => voiturette },
  camera: { w: CW, h: CH, markup: () => camera },
  perchman: { w: CW, h: CH, markup: () => perchman },
  chariot: { w: CW, h: CH, markup: () => chariot },
  malle: { w: CW, h: CH, markup: () => malle },
  praticable2: { w: CW * 2, h: CH, markup: () => praticable(2) },
  praticable3: { w: CW * 3, h: CH, markup: () => praticable(3) },
  praticable4: { w: CW * 4, h: CH, markup: () => praticable(4) },
  face: { w: CW, h: CH, markup: () => runnerSvg(false) },
  back: { w: CW, h: CH, markup: () => runnerSvg(true) },
};
export type Look = keyof typeof LOOKS;

/** Each picture drawn once into its own bitmap, at the screen's density. */
export function loadArt(density: number): Partial<Record<Look, HTMLCanvasElement>> {
  const art: Partial<Record<Look, HTMLCanvasElement>> = {};
  for (const [name, look] of Object.entries(LOOKS) as [Look, (typeof LOOKS)[Look]][]) {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = look.w * density;
      c.height = look.h * density;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      art[name] = c;
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(look.markup())}`;
  }
  return art;
}
