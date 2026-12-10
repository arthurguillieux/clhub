/**
 * Shoot'Em Up !'s pictures: a French garden dressed for a country wedding, drawn as SVG and turned into images
 * once, so the canvas only has to place them. Layers go from the back to the front, people slipping between them.
 */
import type { Kind } from "@/modules/arcade/domain/shoot";

const W = 480;
const H = 640;

type Pt = [number, number, number];
type Flower = [number, number, number, string];
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PAL = {
  buis: "#3b5a33", buisHi: "#57794a", buisLo: "#2c4527", gravier: "#e9ddc2", pierre: "#f2e9d8",
  ciel1: "#c9e0ea", ciel2: "#f8e6cf", pelouse1: "#9cba76", pelouse2: "#7d9e59", or: "#b98a3e",
  rose: "#e5aaa6", peche: "#f2c59c", creme: "#fbf6ec", encre: "#2f3d2b", sauge: "#6f8f5e",
};

const face = (smile = true) =>
  `<circle cx="-5" cy="-65" r="1.7" fill="#3a2a22"/><circle cx="5" cy="-65" r="1.7" fill="#3a2a22"/>` +
  (smile ? `<path d="M-5 -58.5 Q0 -54 5 -58.5" fill="none" stroke="#7a3d32" stroke-width="1.6" stroke-linecap="round"/>`
         : `<path d="M-4 -57.5 H4" stroke="#7a3d32" stroke-width="1.6" stroke-linecap="round"/>`) +
  `<circle cx="-8.5" cy="-60" r="3" fill="#ef9d93" opacity=".45"/><circle cx="8.5" cy="-60" r="3" fill="#ef9d93" opacity=".45"/>`;
const torso = (fill: string) => `<path d="M-28 70 L-27 -26 Q-25 -44 0 -46 Q25 -44 27 -26 L28 70Z" fill="${fill}"/>`;
const head = (skin: string) => `<rect x="-5" y="-54" width="10" height="10" fill="${skin}"/><circle cx="0" cy="-64" r="14" fill="${skin}"/>`;
const flowers = (pts: Flower[]) => pts.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * 0.38}" fill="#fff" opacity=".55"/>`).join("");
const leaves = (pts: Pt[]) => pts.map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.4" fill="#8fa98a" transform="rotate(${a} ${x} ${y})"/>`).join("");

const PEOPLE = {
  mariee: () => {
    const skin = "#f3d0b4";
    return `<path d="M-3 -80 Q-38 -58 -36 40 L36 40 Q38 -58 3 -80Z" fill="#fff" opacity=".5"/>` +
      torso("#fbf8f1") + `<path d="M-16 -44 L0 -24 L16 -44" fill="none" stroke="#e6dccb" stroke-width="2"/>` +
      `<path d="M-22 -40 q4 6 0 12 M22 -40 q-4 6 0 12" stroke="#efe6d6" stroke-width="2" fill="none"/>` +
      head(skin) + `<path d="M-14.5 -63 Q-16 -81 0 -81 Q16 -81 14.5 -63 Q9 -75 0 -74 Q-9 -75 -14.5 -63Z" fill="#7a5236"/><circle cx="0" cy="-83" r="7" fill="#7a5236"/>` +
      flowers([[-10, -84, 2.6, "#fff"], [-6, -87, 2.2, PAL.rose]]) + face() +
      `<path d="M-24 -30 Q-14 -10 -4 -14 M24 -30 Q14 -10 4 -14" stroke="${skin}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
      leaves([[-12, -12, -30], [12, -12, 30], [0, -4, 90], [-8, -2, -60]]) +
      flowers([[-6, -16, 5, PAL.rose], [5, -17, 5.5, "#fff"], [0, -10, 5, PAL.peche], [-9, -8, 3.5, "#fff"], [9, -9, 4, PAL.rose]]);
  },
  marie: () => {
    const skin = "#dcaa86";
    return torso("#33405c") + `<path d="M-9 -46 L0 -20 L9 -46Z" fill="#fff"/><path d="M-10 -45 L-3 -20 L-16 -30Z M10 -45 L3 -20 L16 -30Z" fill="#26304a"/>` +
      `<path d="M-6 -47 L0 -44 L6 -47 L6 -41 L0 -44 L-6 -41Z" fill="#c48a6e"/>` +
      leaves([[-16, -34, -40]]) + flowers([[-13, -36, 3.4, "#fff"]]) +
      head(skin) + `<path d="M-14.5 -63 Q-15 -80 1 -80 Q15 -79 14.5 -64 Q10 -72 -2 -71 Q-9 -70 -14.5 -63Z" fill="#3a2b24"/>` + face();
  },
  temoin: () => {
    const skin = "#f0c7a6";
    return `<path d="M-15 -70 Q-20 -40 -14 -34 L14 -34 Q20 -40 15 -70Z" fill="#d6ac63"/>` +
      torso(skin) + `<path d="M-27 -24 Q0 -34 27 -24 L28 70 L-28 70Z" fill="#d9a6a3"/><path d="M-18 -42 V-28 M18 -42 V-28" stroke="#d9a6a3" stroke-width="2.4"/>` +
      head(skin) + `<path d="M-14.5 -62 Q-16 -81 0 -80 Q16 -81 14.5 -62 Q8 -73 0 -72 Q-8 -73 -14.5 -62Z" fill="#d6ac63"/>` +
      leaves([[-12, -76, -20], [12, -76, 20]]) + flowers([[-8, -78, 2.6, "#fff"], [-2, -80, 2.8, PAL.peche], [5, -79, 2.6, "#fff"], [10, -77, 2.2, PAL.rose]]) + face();
  },
  tante: () => {
    const skin = "#e9bf9f";
    return torso("#7f9fc9") + [[-14, -20], [6, -30], [14, -6], [-4, 2], [-18, 14], [10, 18]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" opacity=".8"/>`).join("") +
      head(skin) + `<path d="M-14 -62 Q-16 -77 0 -77 Q16 -77 14 -62 Q16 -56 13 -52 L-13 -52 Q-16 -56 -14 -62Z" fill="#a08a7c" opacity=".9"/>` + face() +
      `<ellipse cx="0" cy="-74" rx="33" ry="7.5" fill="#efdcb4"/><path d="M-15 -74 Q-15 -93 0 -93 Q15 -93 15 -74Z" fill="#efdcb4"/><rect x="-15" y="-80" width="30" height="5" fill="#7f9fc9"/>` +
      leaves([[18, -82, -40]]) + flowers([[13, -80, 5, PAL.rose], [20, -76, 3.4, "#fff"]]);
  },
  oncle: () => {
    const skin = "#e2b08e";
    return torso("#d8c6a0") + `<path d="M-8 -46 L0 -24 L8 -46Z" fill="#fff"/><path d="M-2 -44 L2 -44 L3 -24 L0 -20 L-3 -24Z" fill="#8aa27a"/>` +
      head(skin) + `<path d="M-14.5 -60 Q-15 -70 -10 -72 M14.5 -60 Q15 -70 10 -72" stroke="#b8b2aa" stroke-width="5" fill="none" stroke-linecap="round"/>` +
      face() + `<circle cx="-5" cy="-65" r="4.6" fill="none" stroke="#3a2a22" stroke-width="1.2"/><circle cx="5" cy="-65" r="4.6" fill="none" stroke="#3a2a22" stroke-width="1.2"/><path d="M-0.5 -65 H0.5" stroke="#3a2a22"/>` +
      `<path d="M-6 -60 Q0 -63 6 -60 Q0 -58 -6 -60Z" fill="#b8b2aa"/>`;
  },
  enfant: () => {
    const skin = "#f4d3b8";
    return torso("#fffaf2") + head(skin) + `<path d="M-15 -58 Q-17 -81 0 -80 Q17 -81 15 -58 Q13 -70 0 -70 Q-13 -70 -15 -58Z" fill="#8c5b3a"/>` +
      leaves([[-14, -74, -30], [14, -74, 30]]) + flowers([[-9, -77, 2.8, PAL.rose], [-2, -80, 3, "#fff"], [5, -79, 2.8, PAL.peche], [11, -76, 2.6, "#fff"]]) + face();
  },
  serveur: () => {
    const skin = "#e5b693";
    const flute = (x: number) => `<path d="M${x - 3.5} -150 L${x + 3.5} -150 L${x + 1.6} -134 L${x + 0.6} -134 L${x + 0.6} -124 L${x + 3} -122 L${x - 3} -122 L${x - 0.6} -124 L${x - 0.6} -134 L${x - 1.6} -134Z" fill="#fff" opacity=".85"/><path d="M${x - 3} -145 L${x + 3} -145 L${x + 1.4} -135 L${x - 1.4} -135Z" fill="#f2d27a"/>`;
    return `<path d="M20 -36 Q30 -70 26 -112" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="26" cy="-114" r="5" fill="${skin}"/>` +
      `<ellipse cx="26" cy="-121" rx="26" ry="4.5" fill="#cfd5d9"/><ellipse cx="26" cy="-122" rx="22" ry="2.6" fill="#eef1f3"/>` +
      flute(14) + flute(26) + flute(38) +
      torso("#fff") + `<path d="M-27 -26 Q-25 -42 -10 -44 L-3 -20 L-3 70 L-28 70Z M27 -26 Q25 -42 10 -44 L3 -20 L3 70 L28 70Z" fill="#23232b"/>` +
      `<circle cx="0" cy="-8" r="1.6" fill="#888"/><circle cx="0" cy="6" r="1.6" fill="#888"/>` +
      `<path d="M-7 -47 L0 -44 L7 -47 L7 -41 L0 -44 L-7 -41Z" fill="#111"/>` +
      head(skin) + `<path d="M-14.5 -62 Q-16 -80 2 -80 Q16 -79 14.5 -63 Q6 -74 -4 -70 Q-11 -69 -14.5 -62Z" fill="#1d1a19"/>` + face(false);
  },
};

function hedge(x1: number, x2: number, top: number, h: number, seed: number) {
  const r = rng(seed);
  let s = `<ellipse cx="${(x1 + x2) / 2}" cy="${top + h + 2}" rx="${(x2 - x1) / 2 + 4}" ry="${h * 0.12 + 2}" fill="#1f3019" opacity=".35"/>`;
  s += `<rect x="${x1}" y="${top}" width="${x2 - x1}" height="${h}" rx="${Math.min(10, h / 3)}" fill="${PAL.buis}"/>`;
  s += `<rect x="${x1}" y="${top}" width="${x2 - x1}" height="${h * 0.32}" rx="${Math.min(10, h / 3)}" fill="${PAL.buisHi}"/>`;
  s += `<rect x="${x1}" y="${top + h * 0.72}" width="${x2 - x1}" height="${h * 0.28}" rx="${Math.min(8, h / 4)}" fill="${PAL.buisLo}" opacity=".7"/>`;
  const n = Math.round(((x2 - x1) * h) / 90);
  for (let i = 0; i < n; i++) {
    const x = x1 + 4 + r() * (x2 - x1 - 8), y = top + 3 + r() * (h - 6), rr = 0.8 + r() * (h / 26);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${r() > 0.5 ? "#6d9257" : "#2a4224"}" opacity=".5"/>`;
  }
  return s;
}
function ifTree(x: number, base: number, s: number) {
  return `<g transform="translate(${x} ${base}) scale(${s})"><ellipse cx="0" cy="2" rx="16" ry="4" fill="#1f3019" opacity=".3"/><rect x="-3" y="-8" width="6" height="10" fill="#6b5038"/>` +
    `<path d="M0 -92 C10 -70 22 -30 20 -12 Q0 -2 -20 -12 C-22 -30 -10 -70 0 -92Z" fill="${PAL.buis}"/><path d="M0 -92 C10 -70 22 -30 20 -12 Q8 -8 2 -9 C8 -40 6 -70 0 -92Z" fill="${PAL.buisHi}"/></g>`;
}
function orangeTub(x: number, base: number, s: number) {
  const o = [[-14, -58], [10, -66], [-2, -78], [16, -48], [-18, -42], [4, -50]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.6" fill="#f0a23c"/>`).join("");
  return `<g transform="translate(${x} ${base}) scale(${s})"><ellipse cx="0" cy="2" rx="26" ry="5" fill="#1f3019" opacity=".35"/>` +
    `<rect x="-3" y="-40" width="6" height="16" fill="#6b5038"/><circle cx="0" cy="-58" r="28" fill="#55804a"/><circle cx="-8" cy="-66" r="16" fill="#6a9558"/>${o}` +
    `<rect x="-22" y="-26" width="44" height="28" fill="#f6f2ea"/><rect x="-22" y="-26" width="44" height="28" fill="none" stroke="#5e7d66" stroke-width="2.4"/>` +
    `<path d="M-22 -26 L22 2 M22 -26 L-22 2" stroke="#5e7d66" stroke-width="1.4" opacity=".6"/><circle cx="-22" cy="-29" r="3.4" fill="#5e7d66"/><circle cx="22" cy="-29" r="3.4" fill="#5e7d66"/></g>`;
}
function broderie(cx: number, cy: number, s: number, flip = false) {
  return `<g transform="translate(${cx} ${cy}) scale(${flip ? -s : s} ${s * 0.32})" fill="none" stroke="#6a8b4b" stroke-width="5" stroke-linecap="round">` +
    `<path d="M-60 0 C-60 -30 -20 -30 -20 0 C-20 18 -40 18 -40 4"/><path d="M60 0 C60 -30 20 -30 20 0 C20 18 40 18 40 4"/><path d="M-20 0 C-10 -24 10 -24 20 0"/><circle cx="0" cy="8" r="7"/></g>`;
}
function fountain(cx: number, cy: number, s: number) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})"><ellipse cx="0" cy="0" rx="54" ry="13" fill="#e9dfcd"/><ellipse cx="0" cy="-1" rx="48" ry="10" fill="#a6ccd2"/><ellipse cx="-14" cy="-3" rx="14" ry="2.4" fill="#e6f4f6" opacity=".8"/>` +
    `<rect x="-4" y="-26" width="8" height="25" fill="#efe6d6"/><ellipse cx="0" cy="-26" rx="15" ry="4" fill="#efe6d6"/>` +
    `<path d="M0 -28 Q-3 -58 0 -64 Q3 -58 0 -28" fill="#fff" opacity=".9"/><path d="M0 -60 Q-18 -54 -20 -30 M0 -60 Q18 -54 20 -30" stroke="#fff" stroke-width="2.2" fill="none" opacity=".75"/></g>`;
}
function guirlande(y1: number, y2: number, sag: number) {
  let s = `<path d="M-10 ${y1} Q240 ${sag} 490 ${y2}" stroke="#5a4636" stroke-width="1.6" fill="none"/>`;
  for (let i = 1; i < 16; i++) {
    const t = i / 16, x = (1 - t) * (1 - t) * -10 + 2 * (1 - t) * t * 240 + t * t * 490, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * sag + t * t * y2;
    s += `<circle cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" r="11" fill="url(#bulbglow)"/><path d="M${x.toFixed(1)} ${y.toFixed(1)} v4" stroke="#5a4636" stroke-width="1.6"/><circle cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" r="4" fill="#fff4c9"/>`;
  }
  return s + leaves([[6, y1 + 4, 30], [14, y1 + 8, -20], [470, y2 + 4, -30], [462, y2 + 9, 20]]);
}
function arch(x1: number, x2: number, base: number, top: number) {
  const mid = (x1 + x2) / 2;
  return `<path d="M${x1} ${base} V${top + 30} Q${mid} ${top - 18} ${x2} ${top + 30} V${base}" fill="none" stroke="#efe6d8" stroke-width="6"/>` +
    `<path d="M${x1} ${top + 50} h3 M${x1} ${top + 80} h3 M${x2 - 3} ${top + 60} h3" stroke="#6b5a4a" stroke-width="1.5"/>` +
    `<path d="M${x1} ${top + 26} Q${mid} ${top + 52} ${x2} ${top + 26} L${x2} ${top + 40} Q${mid + 10} ${top + 60} ${x1 + 10} ${top + 70}Z" fill="#fbf7ef" opacity=".75"/>` +
    leaves([[x1 - 4, top + 26, -60], [x1 + 6, top + 14, -30], [x1 + 14, top + 6, -10], [x1 - 2, top + 40, -80], [x2 + 4, top + 26, 60], [x2 - 6, top + 14, 30], [x2 + 2, top + 40, 80]]) +
    flowers([[x1, top + 22, 6, PAL.rose], [x1 + 9, top + 12, 5, "#fff"], [x1 - 6, top + 32, 4.5, PAL.peche], [x1 + 4, top + 34, 3.5, "#fff"], [x2, top + 22, 6, "#fff"], [x2 - 9, top + 13, 4.6, PAL.rose], [x2 + 5, top + 33, 4, PAL.peche]]);
}

const DEFS = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.ciel1}"/><stop offset="1" stop-color="${PAL.ciel2}"/></linearGradient>
<linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.pelouse1}"/><stop offset="1" stop-color="${PAL.pelouse2}"/></linearGradient>
<linearGradient id="allee" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe5cf"/><stop offset="1" stop-color="#e0d0ad"/></linearGradient>
<radialGradient id="sun" cx=".78" cy=".2" r=".6"><stop offset="0" stop-color="#fff3d6" stop-opacity=".95"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>
<radialGradient id="bulbglow"><stop offset="0" stop-color="#ffe7a1" stop-opacity=".8"/><stop offset="1" stop-color="#ffe7a1" stop-opacity="0"/></radialGradient>
<radialGradient id="vignette" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#2a2014" stop-opacity="0"/><stop offset="1" stop-color="#2a2014" stop-opacity=".35"/></radialGradient>
<filter id="soft"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#2a2014" flood-opacity=".28"/></filter>
</defs>`;

function chateau() {
  let s = `<path d="M0 228 C40 200 70 214 100 202 C130 188 160 206 200 198 C250 188 290 206 330 196 C370 188 410 208 480 200 V232 H0Z" fill="#a8bea2" opacity=".85"/>`;
  s += `<path d="M126 228 V196 L140 182 H340 L354 196 V228Z" fill="#8994a1"/><rect x="128" y="196" width="224" height="34" fill="${PAL.pierre}"/>`;
  s += `<path d="M206 196 V176 L240 160 L274 176 V196Z" fill="${PAL.pierre}"/><path d="M206 176 L240 160 L274 176Z" fill="#e5d9c2"/><circle cx="240" cy="172" r="4" fill="#c9b897"/>`;
  for (let i = 0; i < 9; i++) { const x = 136 + i * 24; if (i === 4) continue; s += `<path d="M${x} 226 V206 a5 5 0 0 1 10 0 V226Z" fill="#b7cad1"/><path d="M${x + 5} 203 V226" stroke="${PAL.pierre}" stroke-width="1"/>`; }
  s += `<path d="M232 226 V200 a8 8 0 0 1 16 0 V226Z" fill="#a9bec7"/><rect x="128" y="227" width="224" height="3" fill="#d8ccb3"/>`;
  s += `<rect x="160" y="176" width="6" height="10" fill="#8994a1"/><rect x="314" y="176" width="6" height="10" fill="#8994a1"/>`;
  return s;
}


const svg = (viewBox: string, width: number, height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}">${DEFS}${body}</svg>`;

/** A whole-screen layer, drawn at twice its size so it stays sharp on a phone. */
const layer = (body: string) => svg(`0 0 ${W} ${H}`, W * 2, H * 2, body);

function backdrop() {
  let s = `<rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${W}" height="300" fill="url(#sun)"/>`;
  s += `<g opacity=".7" filter="url(#soft)"><ellipse cx="90" cy="80" rx="46" ry="12" fill="#fff"/><ellipse cx="120" cy="72" rx="30" ry="12" fill="#fff"/><ellipse cx="330" cy="130" rx="40" ry="9" fill="#fff"/></g>`;
  s += chateau();
  s += `<rect y="228" width="${W}" height="${H - 228}" fill="url(#lawn)"/>`;
  s += `<path d="M228 228 H252 L318 ${H} H162Z" fill="url(#allee)"/>`;
  const r = rng(7);
  for (let i = 0; i < 160; i++) {
    const t = r(), y = 228 + t * (H - 228), half = 12 + t * 66;
    s += `<circle cx="${(240 + (r() * 2 - 1) * half).toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.4 + t).toFixed(1)}" fill="#c8b48c" opacity=".55"/>`;
  }
  s += broderie(150, 244, 0.55) + broderie(330, 244, 0.55, true) + broderie(100, 335, 0.9) + broderie(380, 335, 0.9, true);
  s += ifTree(212, 238, 0.32) + ifTree(268, 238, 0.32) + ifTree(140, 232, 0.28) + ifTree(340, 232, 0.28);
  return s;
}

/** back → far people → farHedges → mid people → midHedges → near people → nearHedges, then the garland on top. */
export const LAYERS = {
  back: () => layer(backdrop()),
  farHedges: () => layer(hedge(24, 206, 252, 18, 11) + hedge(274, 456, 252, 18, 12) + fountain(240, 300, 0.95) + ifTree(168, 312, 0.55) + ifTree(312, 312, 0.55) + arch(36, 136, 376, 286)),
  midHedges: () => layer(hedge(-10, 186, 372, 36, 13) + hedge(294, 490, 372, 36, 14)),
  nearHedges: () => layer(hedge(-14, 196, 508, 82, 15) + hedge(284, 494, 508, 82, 16) + orangeTub(212, 608, 0.9) + orangeTub(268, 608, 0.9)),
  garland: () => layer(guirlande(24, 18, 92) + `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`),
};

/** A person's sprite box, around the point that sits just under their hedge's top. */
export const SPRITE = { x: -70, y: -160, w: 140, h: 240 };

const figure = (kind: Kind) =>
  kind === "couple" ? `<g transform="translate(-24 0)">${PEOPLE.mariee()}</g><g transform="translate(26 2)">${PEOPLE.marie()}</g>` : PEOPLE[kind]();

export const sprite = (kind: Kind) => svg(`${SPRITE.x} ${SPRITE.y} ${SPRITE.w} ${SPRITE.h}`, SPRITE.w * 3, SPRITE.h * 3, figure(kind));

/** The same person as an album picture: head and shoulders in front of the garden. */
export const portrait = (kind: Kind) =>
  svg("-54 -104 108 104", 216, 208, `<rect x="-54" y="-104" width="108" height="104" fill="#cfe2e6"/><rect x="-54" y="-46" width="108" height="46" fill="${PAL.pelouse1}"/>` +
    ifTree(-38, -42, 0.4) + ifTree(38, -42, 0.4) + `<g transform="translate(0 ${kind === "serveur" ? 14 : -4}) scale(${kind === "couple" ? 0.8 : 0.9})">${figure(kind)}</g>` + hedge(-60, 60, kind === "serveur" ? -8 : -18, 22, 31));

export const dataUrl = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
