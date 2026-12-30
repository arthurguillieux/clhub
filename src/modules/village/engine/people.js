import * as T from "three";
import { COATS } from "../domain/catalog";
import { CAPUCHIN, CLOTH_COLORS, colorBelow, EYES, FURS, HAIR_COLORS, PLAIN_LOOK, SEKHMET, SKINS } from "../domain/look";
import { Batch, shade } from "./bricks";
import { capuchin } from "./capuchin";
import { sekhmet } from "./sekhmet";

const lightFur = (o) => (o.fu == 5 || o.fu == 4 ? "#ffffff" : "#fff1da");

const skinOf = (o) => (o.es ? FURS[o.fu] : SKINS[o.sk]);

/* ---- personnages ---- */
const hair = (b, o, h) => {
  const s = SKINS[o.sk],
    top = () => b.cap(0, -0.015, 1.45, 0.315, h, 0.47, -0.38);
  switch (o.hs) {
    case 10:
      return;
    case 9:
      b.cap(0, -0.01, 1.45, 0.297, shade(s, 0.72), 0.36, -0.25);
      return;
    case 1:
      top();
      b.sph(0, -0.15, 1.28, 0.27, h, "m", 1.08, 0.62, 1.25)
        .sph(-0.25, -0.03, 1.27, 0.09, h, "m", 1, 1, 2)
        .sph(0.25, -0.03, 1.27, 0.09, h, "m", 1, 1, 2);
      return;
    case 2:
      top();
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * 6.28,
          q = i % 2 ? 0.26 : 0.17;
        b.sph(Math.cos(a) * q, Math.sin(a) * q * 0.9 - 0.05, 1.62 + (q < 0.2 ? 0.1 : 0) - (Math.sin(a) < 0 ? 0.1 : 0), 0.12, h, "m", 1, 1, 1, 8);
      }
      return;
    case 3:
      top();
      b.sph(0, -0.1, 1.38, 0.31, h, "m", 1.04, 0.8, 0.92);
      for (const x of [-1, 1]) b.box(x * 0.27 - 0.07, -0.14, 1.2, 0.14, 0.28, 0.34, h, "m", 0.06);
      b.box(-0.2, 0.2, 1.6, 0.4, 0.1, 0.09, h, "m", 0.04);
      return;
    case 4:
      top();
      b.sph(0, -0.12, 1.83, 0.13, h).tor(0, -0.11, 1.75, 0.085, 0.025, "#e8404d");
      return;
    case 5:
      top();
      b.tor(0, -0.31, 1.58, 0.06, 0.03, "#e8404d", 0)
        .sph(0, -0.4, 1.5, 0.11, h)
        .sph(0, -0.42, 1.33, 0.1, h, "m", 0.9, 0.8, 1.6)
        .sph(0, -0.4, 1.14, 0.06, h, "m", 0.8, 0.8, 1.5);
      return;
    case 6:
      top();
      for (const x of [-1, 1]) {
        for (let i = 0; i < 5; i++) b.sph(x * (0.28 + i * 0.008), 0.03, 1.32 - i * 0.095, 0.066 - i * 0.004, h, "m", 1, 1, 0.95, 8);
        b.tor(x * 0.31, 0.03, 0.88, 0.035, 0.018, "#e8404d");
      }
      return;
    case 7:
      for (let i = 0; i < 26; i++) {
        const z = 1 - ((i + 0.5) / 26) * 1.25,
          q = Math.sqrt(Math.max(0, 1 - z * z)),
          a = i * 2.4;
        const y = Math.sin(a) * q;
        if (y > 0.45 && z < 0.55) continue;
        b.sph(Math.cos(a) * q * 0.34, y * 0.33 - 0.04, 1.55 + z * 0.3, 0.15, h, "m", 1, 1, 1, 8);
      }
      return;
    case 8:
      b.cap(0, -0.01, 1.45, 0.297, shade(s, 0.72), 0.36, -0.25);
      for (let i = 0; i < 7; i++)
        b.at(0, 0.17 - i * 0.075, 1.69 - Math.abs(i - 2) ** 2 * 0.012, 0, 1, () => b.cyl(0, 0, 0, 0.02, 0.055, 0.2, h, "m", 6));
      return;
    default:
      top();
  }
};

const hatOf = (b, o) => {
  const c = CLOTH_COLORS[o.hk];
  switch (o.ht) {
    case 1:
      b.cap(0, -0.01, 1.5, 0.335, c, 0.5, -0.15)
        .tor(0, -0.01, 1.55, 0.315, 0.055, shade(c, 1.35), Math.PI / 2 - 0.15)
        .sph(0, -0.05, 1.87, 0.09, shade(c, 1.35));
      return;
    case 2:
      b.cap(0, -0.01, 1.5, 0.335, "#d02f3d", 0.5, -0.15)
        .tor(0, -0.01, 1.55, 0.315, 0.06, "#ffffff", Math.PI / 2 - 0.15)
        .sph(0.06, -0.08, 1.86, 0.13, "#d02f3d")
        .sph(0.17, -0.14, 1.88, 0.1, "#d02f3d")
        .sph(0.28, -0.17, 1.8, 0.085, "#ffffff");
      return;
    case 3:
      b.cap(0, 0, 1.5, 0.335, c, 0.5, -0.1).sph(0, 0.3, 1.56, 0.2, shade(c, 0.85), "m", 1, 0.9, 0.14).sph(0, 0, 1.84, 0.03, shade(c, 0.7));
      return;
    case 4:
      b.sph(0.05, -0.02, 1.72, 0.36, c, "m", 1, 1, 0.3).cyl(0.05, -0.02, 1.8, 0.015, 0.02, 0.07, c, "m", 6);
      return;
    case 5:
      b.cyl(0, 0, 1.6, 0.47, 0.47, 0.035, c, "m", 24)
        .cyl(0, 0, 1.62, 0.23, 0.28, 0.26, c, "m", 20)
        .cyl(0, 0, 1.63, 0.285, 0.29, 0.06, shade(c, 0.6), "m", 20);
      return;
    case 6:
      b.tor(0, 0, 1.5, 0.32, 0.022, "#8a5a30", 0, "m", Math.PI);
      for (const x of [-1, 1])
        b.box(x * 0.15 - 0.02, -0.02, 1.76, 0.04, 0.04, 0.3, "#8a5a30", "m", 0.015)
          .box(x * 0.15 + (x < 0 ? -0.13 : 0.01), -0.02, 1.9, 0.12, 0.04, 0.04, "#8a5a30", "m", 0.015)
          .box(x * 0.15 + (x < 0 ? -0.13 : 0.09), -0.02, 1.9, 0.04, 0.04, 0.12, "#8a5a30", "m", 0.015);
      return;
    case 7:
      b.tor(0, 0, 1.46, 0.335, 0.028, "#2b2b3a", 0, "m", Math.PI);
      for (const x of [-1, 1]) b.sph(x * 0.32, 0, 1.43, 0.1, c, "gl", 0.55, 1, 1);
      return;
    case 8:
      b.cyl(0, 0, 1.65, 0.23, 0.21, 0.13, "#ffcc33", "me", 16);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        b.cyl(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 1.76, 0, 0.055, 0.14, "#ffcc33", "me", 5);
      }
  }
};

const SW = [0.88, 1, 1.17];

const tail = (b, o) => {
  const c = FURS[o.fu],
    l = lightFur(o);
  switch (o.es) {
    case 1:
    case 6:
    case 7:
      b.sph(0, -0.3, 0.62, 0.09, o.es == 6 ? "#35323c" : c);
      return;
    case 2:
      for (let i = 0; i < 9; i++) b.sph(Math.sin(i * 0.5) * 0.1, -0.3 - i * 0.045, 0.6 + i * i * 0.009, 0.055, i > 6 ? l : c, "m", 1, 1, 1, 8);
      return;
    case 3:
      for (let i = 0; i < 5; i++) b.sph(0, -0.3 - i * 0.03, 0.62 + i * 0.07, 0.07 - i * 0.006, c, "m", 1, 1, 1, 8);
      return;
    case 4:
      b.sph(0, -0.32, 0.62, 0.12, l);
      return;
    case 5:
      b.sph(0, -0.42, 0.62, 0.16, c, "m", 0.9, 1.5, 0.95).sph(0, -0.62, 0.7, 0.11, l, "m", 0.9, 1.3, 1);
      return;
    case 8:
      for (let i = 0; i < 9; i++) b.sph(Math.sin(i * 0.7) * 0.05, -0.28 - i * 0.05, 0.56 + i * 0.03, 0.028, "#f0a5ae", "m", 1, 1, 1, 7);
      return;
    case 9:
      b.sph(0, -0.4, 0.66, 0.16, c, "m", 0.9, 1, 1.3).sph(0, -0.46, 0.92, 0.17, c, "m", 0.9, 1, 1.2).sph(0, -0.38, 1.1, 0.12, l);
      return;
    case 11:
    case 12:
      b.sph(0, -0.32, 0.6, 0.1, c, "m", 1, 1.2, 0.6);
  }
};

const animalHead = (b, o) => {
  const c = FURS[o.fu],
    l = lightFur(o),
    d = shade(c, 0.72),
    k = "#2b2530",
    p = "#f59aa6",
    x = [1, 2, 3, 4, 5].includes(o.ht) ? 1.22 : 1,
    two = (f) => {
      f(-1);
      f(1);
    },
    e = EYES[o.ye],
    es = o.es;
  b.sph(0, 0, 1.44, 0.3, es == 6 ? "#fbf8f2" : c, "m", 1.06, 0.96, 0.95, 22);
  if (es == 1 || es == 6)
    two((s) =>
      b
        .sph(s * 0.215 * x, -0.03, 1.68, 0.105, es == 6 ? "#35323c" : c, "m", 1, 0.6, 1)
        .sph(s * 0.215 * x, 0.025, 1.68, 0.065, es == 6 ? "#55505e" : l, "m", 1, 0.5, 1),
    );
  if (es == 7) two((s) => b.sph(s * 0.3, -0.03, 1.6, 0.16, c, "m", 1, 0.5, 1).sph(s * 0.3, 0.04, 1.59, 0.1, "#f7d3d6", "m", 1, 0.4, 1));
  if (es == 8) two((s) => b.sph(s * 0.27, -0.04, 1.68, 0.165, c, "m", 1, 0.35, 1).sph(s * 0.27, 0.01, 1.68, 0.11, p, "m", 1, 0.35, 1));
  if ([2, 5, 9].includes(es)) {
    const f = es == 5;
    two((s) => {
      const q = (z, r, h, m, y) =>
        b.mat(
          new T.Matrix4().compose(
            new T.Vector3(s * 0.19 * x, z, y),
            new T.Quaternion().setFromEuler(new T.Euler(0, 0, -s * 0.28)),
            new T.Vector3(1, 1, 0.55),
          ),
          () => b.cyl(0, 0, 0, 0.012, r, h, m, "m", 12),
        );
      q(1.6, 0.115, f ? 0.25 : 0.21, f ? c : c, -0.02);
      q(1.61, 0.07, f ? 0.17 : 0.14, f ? k : p, 0.03);
    });
  }
  if (es == 3) two((s) => b.sph(s * 0.3, -0.01, 1.44, 0.12, d, "m", 0.45, 0.85, 1.65));
  if (es == 4) two((s) => b.sph(s * 0.115 * x, -0.04, 1.92, 0.08, c, "m", 1, 0.6, 2.9).sph(s * 0.115 * x, 0.008, 1.9, 0.045, p, "m", 1, 0.5, 3.6));
  if (o.mk == 1 && es != 6) b.sph(0, 0.045, 1.4, 0.265, l, "m", 1, 0.96, 0.92, 18);
  if (o.mk == 2)
    for (const [X, Y, Z, r] of [
      [0.16, 0.16, 1.62, 0.085],
      [-0.22, -0.05, 1.58, 0.09],
      [-0.05, -0.2, 1.64, 0.1],
      [0.27, -0.02, 1.36, 0.07],
    ])
      b.sph(X, Y, Z, r, d);
  if (o.mk == 3) for (const X of [-0.09, 0, 0.09]) b.sph(X, 0.175, 1.645, 0.03, d, "m", 0.7, 1, 2.1, 8);
  if (es == 6) two((s) => b.sph(s * 0.125, 0.215, 1.47, 0.082, "#35323c", "m", 0.95, 0.7, 1.2));
  if (es == 12) b.sph(-0.085, 0.09, 1.41, 0.21, "#ffffff").sph(0.085, 0.09, 1.41, 0.21, "#ffffff");
  if (es == 5) two((s) => b.sph(s * 0.15, 0.13, 1.33, 0.15, l, "m", 1, 0.9, 0.75));
  const fr = es == 10,
    ez = fr ? 1.67 : 1.475,
    ey = fr ? 0.2 : 0.262,
    ex = fr ? 0.15 : 0.12;
  if (fr) two((s) => b.sph(s * 0.15, 0.09, 1.66, 0.115, c).sph(s * 0.15, 0.135, 1.67, 0.088, "#ffffff"));
  if (o.ex == 1) two((s) => b.tor(s * ex, ey + 0.03, ez - 0.015, 0.036, 0.012, es == 6 ? "#ffffff" : k, 0, "m", Math.PI));
  else if (o.ex == 4) two((s) => b.tor(s * ex, ey + 0.03, ez + 0.01, 0.036, 0.012, es == 6 ? "#ffffff" : k, 0, "m", Math.PI, Math.PI));
  else {
    const g = o.ex == 3 ? 1.22 : 1;
    two((s) => {
      if (es == 6) b.sph(s * ex, ey + 0.012, ez, 0.045 * g, "#ffffff", "gl", 0.9, 0.5, 1.25);
      b.sph(s * ex, ey + 0.017, ez, 0.037 * g, k, "gl", 0.9, 0.6, 1.35);
      if (o.ye) b.sph(s * ex, ey + 0.03, ez - 0.008, 0.025 * g, e, "gl", 0.9, 0.5, 1.3);
      b.sph(s * ex - 0.01, ey + 0.038, ez + 0.02, 0.0125, "#ffffff", "on", 1, 0.6, 1, 6);
    });
  }
  two((s) => b.sph(s * 0.2, 0.2, 1.375, 0.042, "#ff9d9d", "m", 1, 0.5, 0.7));
  const mth = (y, z) =>
    o.ex == 2
      ? b.box(-0.035, y, z, 0.07, 0.015, 0.012, k, "m", 0.004)
      : o.ex == 0
        ? b.tor(0, y, z + 0.012, 0.038, 0.009, k, 0, "m", Math.PI, Math.PI)
        : b.sph(0, y, z - 0.01, 0.036, "#a8444c", "m", 1, 0.4, o.ex == 3 ? 1.2 : 0.8);
  if (es == 11 || es == 12) {
    b.sph(0, 0.31, 1.385, es == 11 ? 0.105 : 0.07, "#ffa52e", "m", es == 11 ? 1.25 : 0.9, es == 11 ? 1.05 : 1.3, 0.42);
    if (o.ex == 1 || o.ex == 3) b.sph(0, 0.3, 1.35, 0.075, "#e07f1c", "m", 1, 1, 0.4);
    if (es == 11) b.sph(0, -0.02, 1.75, 0.06, c, "m", 0.7, 1, 1.4).sph(0.03, -0.07, 1.77, 0.05, c, "m", 0.7, 1.2, 1.2);
  } else if (fr) {
    mth(0.285, 1.4);
    b.box(-0.12, 0.262, 1.405, 0.24, 0.02, 0.012, d, "m", 0.004);
  } else {
    const lg = es == 5 ? 0.2 : es == 3 ? 0.13 : 0.09,
      z = 1.365,
      w = es == 7 ? 0 : [0, 0.13, 0.1, 0.125, 0.095, 0.09, 0.125, 0, 0.085, 0.095][es];
    if (w) b.sph(0, 0.235, z, w, l, "m", 1.12, (lg / w) * 1.05, 0.78);
    const y = w ? 0.235 + lg * 1.05 : 0.285;
    if (es == 7) b.sph(0, 0.29, 1.42, 0.058, k, "gl", 0.95, 0.7, 1.5)
    else b.sph(0, y - 0.005, z + w * 0.42, es == 1 || es == 6 || es == 3 ? 0.04 : 0.028, [2, 4, 8].includes(es) ? "#f07f8f" : k, "gl", 1.35, 0.8, 0.9);
    mth(y - 0.012, z - 0.03);
    if (es == 4 || es == 9) b.box(-0.024, y - 0.02, z - 0.075, 0.048, 0.02, 0.04, "#ffffff", "m", 0.006);
    if (es == 2 || es == 8)
      two((s) => {
        for (const q of [0, 1]) b.box(s > 0 ? 0.15 : -0.31, 0.225, 1.37 + q * 0.03, 0.16, 0.008, 0.007, k, "m", 0.002);
      });
  }
};

const humanHead = (b, o) => {
  const s = skinOf(o),
    h = HAIR_COLORS[o.hc];
  const e = EYES[o.ye];
  if (o.es) animalHead(b, o);
  else {
    b.sph(0, 0, 1.44, 0.29, s, "m", 1, 0.96, 1, 20);
    if (o.ex == 1) for (const x of [-1, 1]) b.tor(x * 0.1, 0.272, 1.45, 0.035, 0.011, "#1b1826", 0, "m", Math.PI);
    else if (o.ex == 4) for (const x of [-1, 1]) b.tor(x * 0.11, 0.268, 1.47, 0.04, 0.011, "#1b1826", 0, "m", Math.PI, Math.PI);
    else
      for (const x of [-1, 1]) {
        const g = o.ex == 3 ? 1.25 : 1;
        b.sph(x * 0.11, 0.25, 1.46, 0.042 * g, "#1b1826", "gl", 0.85, 0.7, 1.4);
        if (o.ye) b.sph(x * 0.11, 0.268, 1.45, 0.028 * g, e, "gl", 0.85, 0.5, 1.4);
        b.sph(x * 0.11 - 0.01, 0.28, 1.484, 0.0135, "#ffffff", "on", 1, 0.6, 1, 6);
      }
    for (const x of [-1, 1]) {
      b.sph(x * 0.19, 0.2, 1.375, 0.042, "#ff9d9d", "m", 1, 0.5, 0.7)
        .box(
          x * 0.11 - 0.042,
          0.245,
          1.55 + (o.ex == 3 ? 0.03 : 0),
          0.084,
          0.02,
          0.015,
          shade(o.hs == 10 || o.hc == 7 ? "#8a8a92" : h, 0.8),
          "m",
          0.006,
        )
        .sph(x * 0.17, 0.215, 1.38, 0.045, shade(s, 0.9))
        .sph(x * 0.285, 0, 1.43, 0.05, s);
    }
    b.sph(0, 0.285, 1.41, 0.032, shade(s, 0.93));
    if (o.ex == 2) b.box(-0.045, 0.262, 1.335, 0.09, 0.02, 0.013, "#7a2f2f", "m", 0.005);
    else if (o.ex == 3) b.sph(0, 0.262, 1.325, 0.032, "#7a2f2f", "m", 1, 0.5, 1.1);
    else if (o.ex == 1) b.sph(0, 0.25, 1.335, 0.06, "#7a2f2f", "m", 1, 0.45, 0.6).box(-0.045, 0.262, 1.34, 0.09, 0.02, 0.018, "#ffffff", "m", 0.004);
    else b.tor(0, 0.258, 1.365, 0.055, 0.011, "#7a2f2f", 0.15, "m", Math.PI, Math.PI);
    if (o.ba) {
      const f = shade(h, 0.92);
      if (o.ba != 3 || 1) if (o.ba == 1 || o.ba >= 3) for (const x of [-1, 1]) b.sph(x * 0.05, 0.276, 1.372, 0.045, f, "m", 1.25, 0.5, 0.5, 8);
      if (o.ba == 2) b.sph(0, 0.235, 1.24, 0.06, f, "m", 0.9, 0.8, 1.2);
      if (o.ba >= 3) {
        for (let i = 0; i < 9; i++) {
          const a = 0.35 + (i / 8) * 2.44;
          b.sph(Math.cos(a) * 0.215, Math.sin(a) * 0.2 + 0.02, 1.27 - Math.sin(a) * 0.03, 0.085, f, "m", 1, 1, 1, 8);
        }
        if (o.ba == 4) b.sph(0, 0.2, 1.12, 0.13, f, "m", 1.05, 0.65, 1.25);
      }
    }
    hair(b, o, h);
  }
  hatOf(b, o);
  if (o.gl) {
    const sun = o.gl == 3;
    for (const x of [-1, 1])
      if (o.gl == 2)
        b.box(x * 0.108 - 0.085, 0.285, 1.395, 0.17, 0.018, 0.13, "#1b1826", "gl", 0.01).box(
          x * 0.108 - 0.066,
          0.293,
          1.412,
          0.132,
          0.018,
          0.096,
          "#cfe4f2",
          "gl",
          0.005,
        );
      else {
        b.tor(x * 0.105, 0.295, 1.46, 0.08, 0.014, "#1b1826", 0);
        if (sun) b.sph(x * 0.105, 0.292, 1.46, 0.077, "#1d1a2a", "gl", 1, 0.16, 1);
      }
    if (o.gl == 2) for (const x of [-1, 1]) b.sph(x * 0.108, 0.312, 1.46, 0.034, e, "gl", 1, 0.3, 1);
    b.box(-0.03, 0.292, 1.458, 0.06, 0.02, 0.016, "#1b1826", "m", 0);
  }
};

const HK = 1.46;

const HZ = -0.9;

const BZ = 0.72;

const torso = (b, o) => {
  tail(b, o);
  const k = CLOTH_COLORS[o.co],
    k2 = CLOTH_COLORS[o.k2],
    w = SW[o.si],
    dr = o.to == 4,
    z0 = dr ? 0.24 : 0.5,
    r0 = (dr ? 0.36 : 0.27) * w,
    rt = 0.2 * w,
    H = 1.1 - z0,
    ra = (z) => rt + ((r0 - rt) * (1.1 - z)) / H,
    F = (z) => ra(z) + 0.006;
  b.cyl(0, 0, z0, rt, r0, H, k, "m", 20)
    .sph(0, 0, 1.1, rt, k, "m", 1.12, 1, 0.55)
    .tor(0, 0, z0 + 0.03, r0 - 0.012, 0.03, shade(k, 0.75));
  if (o.mo == 1) for (const z of [0.6, 0.76, 0.92]) b.cyl(0, 0, z, F(z + 0.07), F(z), 0.07, k2, "m", 20);
  if (o.mo == 2) {
    for (const z of [0.66, 0.9]) b.cyl(0, 0, z, F(z + 0.03), F(z), 0.03, k2, "m", 20);
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628;
      b.sph(Math.cos(a) * (F(0.8) + 0.002), Math.sin(a) * (F(0.8) + 0.002), 0.8, 0.026, k2, "m", 1, 1, 1, 6);
    }
  }
  if (o.to == 1) {
    b.box(-0.02, F(0.6) - 0.05, z0 + 0.06, 0.04, 0.05, 0.5, shade(k, 0.8), "m", 0.01);
    for (const x of [-1, 1]) b.box(x * 0.07 - 0.06, 0.12, 1.1, 0.12, 0.12, 0.06, shade(k, 1.2), "m", 0.02);
    for (const z of [0.62, 0.78, 0.94]) b.sph(0, F(z) + 0.008, z, 0.018, k2);
  }
  if (o.to == 2) {
    b.cyl(0, 0.03, z0 - 0.01, rt * 0.92, r0 * 0.96, H - 0.02, k2, "m", 20);
    for (const x of [-1, 1]) b.box(x * 0.13 * w - 0.07, F(0.8) - 0.1, z0, 0.14, 0.12, 0.56, shade(k, 0.92), "m", 0.04);
  }
  if (o.to == 3) {
    b.tor(0, -0.09, 1.15, 0.18, 0.075, shade(k, 0.85), 1.2);
    for (const x of [-1, 1]) b.cyl(x * 0.06, F(0.9) + 0.01, 0.9, 0.01, 0.01, 0.17, k2, "m", 6);
    b.box(-0.13, F(0.62) - 0.04, 0.56, 0.26, 0.06, 0.15, shade(k, 0.85), "m", 0.03);
  }
  if (o.to == 5) {
    const j = CLOTH_COLORS[11];
    b.cyl(0, 0, 0.49, F(0.72) + 0.008, F(0.5) + 0.012, 0.25, j, "m", 20).box(-0.13, F(0.8) - 0.06, 0.7, 0.26, 0.08, 0.26, j, "m", 0.02);
    for (const x of [-1, 1])
      b.box(x * 0.1 - 0.025, F(1) - 0.05, 0.94, 0.05, 0.07, 0.2, j, "m", 0.01).sph(x * 0.1, F(0.92) + 0.025, 0.92, 0.02, "#ffd76a", "me");
  }
  if (o.to == 0) b.tor(0, 0, 1.13, 0.13, 0.035, shade(k, 0.8));
  if (o.bt == 2 && !dr) b.cyl(0, 0, 0.27, r0 * 0.98, r0 * 1.4, 0.28, CLOTH_COLORS[colorBelow(o.bc)], "m", 20);
  if (o.ac == 1) b.tor(0, 0, 1.14, 0.21, 0.07, k2).box(0.08, 0.2, 0.78, 0.13, 0.07, 0.36, k2, "m", 0.03);
  if (o.ac == 2)
    b.sph(0, F(1.06) + 0.02, 1.09, 0.03, k2)
      .sph(-0.065, F(1.06) + 0.01, 1.09, 0.06, k2, "m", 1.1, 0.5, 0.8)
      .sph(0.065, F(1.06) + 0.01, 1.09, 0.06, k2, "m", 1.1, 0.5, 0.8);
  if (o.ac == 3) {
    const strap = shade(k2, 0.8);
    b.box(-0.24, -0.44 * w, 0.6, 0.48, 0.24, 0.54, k2, "m", 0.08).box(-0.16, -0.49 * w, 0.64, 0.32, 0.08, 0.22, strap, "m", 0.03);
    // From behind the neck, over the shoulders, down the chest and back under the arms.
    for (const x of [-1, 1]) {
      const on = (u, z) => [x * Math.sin(u) * (ra(z) + 0.012), Math.cos(u) * (ra(z) + 0.012), z],
        way = [[x * 0.12, -0.19 * w, 1.04], [x * 0.13, -0.1 * w, 1.17], [x * 0.135, 0, 1.2], [x * 0.135, 0.1 * w, 1.17], on(0.62, 1.06), on(0.62, 0.96), on(0.68, 0.86), on(0.85, 0.78), on(1.2, 0.72), on(1.7, 0.68), on(2.4, 0.66)];
      way.forEach((p, i) => i && b.rod(way[i - 1], p, 0.028, strap));
    }
  }
  if (o.ac == 4) {
    b.box(-0.11, F(0.8) + 0.01, 0.74, 0.22, 0.1, 0.15, "#26242b", "gl", 0.02).cyl(0, 0, 0, 0.001, 0.001, 0.001, "#26242b");
    b.sph(0, F(0.8) + 0.12, 0.81, 0.055, "#4a5a78", "gl").box(0.04, F(0.8) + 0.02, 0.88, 0.05, 0.05, 0.03, "#e8404d", "gl", 0.01);
    for (const x of [-1, 1]) b.box(x * 0.1 - 0.012, F(0.95), 0.86, 0.024, 0.03, 0.26, "#26242b", "m", 0.005);
  }
  if (o.ac == 5)
    for (let i = 0; i < 9; i++) {
      const a = 0.4 + (i / 8) * 2.34;
      b.sph(Math.cos(a) * (rt + 0.03), Math.sin(a) * (rt + 0.03), 1.05 - Math.sin(a) * 0.06, 0.024, "#ffd76a", "me", 1, 1, 1, 7);
    }
};

const leg = (b, o) => {
  const q = CLOTH_COLORS[colorBelow(o.bc)],
    s = skinOf(o),
    bare = o.bt == 2 || o.to == 4,
    sh1 = o.bt == 1 && !bare;
  b.box(-0.085, -0.09, -0.44, 0.17, 0.18, 0.46, bare || sh1 ? s : q, "m", 0.05);
  if (sh1) b.box(-0.1, -0.11, -0.2, 0.2, 0.22, 0.22, q, "m", 0.04);
  b.box(-0.1, -0.11, -0.52, 0.2, 0.29, 0.13, CLOTH_COLORS[colorBelow(o.sc)], "m", 0.05).box(
    -0.105,
    -0.115,
    -0.52,
    0.21,
    0.3,
    0.035,
    "#efe9dc",
    "m",
    0.012,
  );
};

const arm = (b, o) => {
  const k = CLOTH_COLORS[o.co],
    bare = o.to == 4;
  b.sph(0, 0, -0.03, 0.095, k).cyl(0, 0, -0.4, 0.085, 0.07, 0.38, bare ? skinOf(o) : k);
  if (bare) b.cyl(0, 0, -0.16, 0.1, 0.09, 0.15, k);
  if (o.mo == 1 && !bare) b.cyl(0, 0, -0.26, 0.088, 0.085, 0.07, CLOTH_COLORS[o.k2]);
  b.sph(0, 0.01, -0.44, 0.09, skinOf(o));
};

const whole = (o) => ({ ...PLAIN_LOOK, ...o });

export const buildVillager = (b, o0) => {
  const o = whole(o0);
  b.at(0, 0, HZ, 0, HK, () => humanHead(b, o));
  b.at(0, 0, 0, 0, BZ, () => {
    torso(b, o);
    for (const s of [-1, 1]) {
      b.at(s * 0.12, 0, 0.52, 0, 1, () => leg(b, o));
      b.at(s * (0.2 * SW[o.si] + 0.07), 0, 1.08, 0, 1, () => arm(b, o));
    }
  });
};

export function villager(o0) {
  if (o0.es == SEKHMET) return sekhmet(o0);
  if (o0.es == CAPUCHIN) return capuchin(o0);
  const o = whole(o0),
    G = new T.Group(),
    I = new T.Group(),
    mk = (f) => {
      const b = new Batch();
      f(b);
      return b.group();
    },
    L = [],
    A = [];
  const C = new T.Group();
  C.scale.set(0.84, BZ, 0.84);
  const head = mk((b) => b.at(0, 0, HZ, 0, HK, () => humanHead(b, o)));
  I.add(C, head);
  C.add(mk((b) => torso(b, o)));
  for (const s of [-1, 1]) {
    const l = mk((b) => leg(b, o)),
      a = mk((b) => arm(b, o));
    l.position.set(s * 0.12, 0.52, 0);
    a.position.set(s * (0.2 * SW[o.si] + 0.07), 1.08, 0);
    a.rotation.z = s * 0.13;
    L.push(l);
    A.push(a);
    C.add(l, a);
  }
  G.add(I);
  const q = [0.9, 1, 1.09][o.ta];
  I.scale.set(q > 1 ? 1 : q, q, q > 1 ? 1 : q);
  // Where the right eye is, in the head: across, up, forward.
  const eye = (o.es == 10 ? [0.15, 1.67, 0.2] : [0.115, 1.47, 0.262]).map((v, i) => v * HK + (i == 1 ? HZ : 0));
  G.userData = { I, L, A, torso: C, head, eye };
  return G;
}

/** The professor of the southern road: a white coat down to his knees, round glasses, and hair no comb ever saw. */
const PROFESSOR = { es: 0, sk: 1, hc: 7, hs: 10, ye: 3, ex: 3, ba: 1, gl: 1, to: 2, co: 9, k2: 1, bc: 8, sc: 8, ta: 2, si: 0, ac: 2 };
export function professor() {
  const g = villager(PROFESSOR),
    { torso: C, I } = g.userData,
    coat = new Batch(),
    hair = new Batch(),
    white = CLOTH_COLORS[9];
  // Its tails, open in front.
  for (let i = 0; i < 9; i++) {
    const a = 0.62 + (i / 8) * (Math.PI * 2 - 1.24);
    coat.mat(new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationX(-0.13)), () => coat.box(-0.105, 0.225, 0.2, 0.21, 0.035, 0.4, shade(white, i % 2 ? 0.97 : 1), "m", 0.012));
  }
  // A pocket and its pens.
  coat.box(-0.2, 0.225, 0.78, 0.11, 0.03, 0.1, shade(white, 0.9), "m", 0.01).box(-0.18, 0.235, 0.84, 0.02, 0.02, 0.09, "#e8404d", "m", 0.004).box(-0.145, 0.235, 0.84, 0.02, 0.02, 0.08, "#3f7fe0", "m", 0.004);
  C.add(coat.group());
  hair.at(0, 0, HZ, 0, HK, () => {
    const lock = (u, v, long, thick) => {
      // Around the head, but for the face.
      const n = new T.Vector3(Math.sin(u) * Math.cos(v), Math.sin(v), Math.cos(u) * Math.cos(v)),
        turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n.clone().add(new T.Vector3(0, 0.35, 0)).normalize());
      const at = new T.Vector3(0, 1.45, 0).addScaledVector(n, 0.24);
      hair.mat(new T.Matrix4().compose(at, turn, new T.Vector3(1, 1, 1)), () => hair.cyl(0, 0, 0, 0.004, thick, long, i++ % 3 ? "#f1f1f6" : "#d9dbe4", "m", 6));
    };
    let i = 0;
    for (const [v, count, long] of [[-0.25, 9, 0.2], [0.15, 11, 0.24], [0.55, 11, 0.25], [0.95, 8, 0.24], [1.35, 4, 0.22]])
      for (let k = 0; k < count; k++) {
        const u = (k / count) * Math.PI * 2 + v,
          front = Math.cos(u) * Math.cos(v);
        if (front > (v < 0.3 ? 0.15 : 0.62)) continue;
        lock(u, v, long * (0.8 + ((i * 7) % 5) * 0.13), 0.085);
      }
    hair.cap(0, -0.02, 1.45, 0.3, "#e9e9f0", 0.42, -0.5);
  });
  I.add(hair.group());
  return g;
}

/* the dog: head and muzzle of a border collie, longer legs; main colour, highlights, dark parts */
export function dogModel(coat = 0) {
  const [DN, DN2, DN3] = COATS[coat] ?? COATS[0];
  const G = new T.Group(),
    I = new T.Group(),
    L = [],
    mk = (f) => {
      const b = new Batch();
      f(b);
      return b.group();
    };
  I.add(
    mk((b) => {
      b.sph(0, 0.2, 0.7, 0.2, DN, "m", 0.82, 1.15, 1.08, 18)
        .sph(0, 0.04, 0.73, 0.17, DN, "m", 0.82, 1.5, 0.92, 16)
        .sph(0, -0.24, 0.75, 0.15, DN3, "m", 0.86, 1.35, 0.92, 16)
        .sph(0, -0.4, 0.7, 0.14, DN, "m", 0.95, 0.95, 1.15, 14);
      b.sph(0, 0.36, 0.72, 0.11, DN2, "m", 0.8, 0.6, 1.2, 12);
      b.mat(
        new T.Matrix4().compose(new T.Vector3(0, 0.9, 0.38), new T.Quaternion().setFromEuler(new T.Euler(0.62, 0, 0)), new T.Vector3(1, 1, 1)),
        () => b.cyl(0, 0, -0.2, 0.085, 0.13, 0.4, DN, "m", 14),
      );
      b.mat(
        new T.Matrix4().compose(new T.Vector3(0, 0.95, 0.415), new T.Quaternion().setFromEuler(new T.Euler(0.62, 0, 0)), new T.Vector3(1, 1, 1)),
        () => b.tor(0, 0, 0, 0.115, 0.024, "#e0303d"),
      );
      b.sph(0, 0.53, 0.83, 0.035, "#ffd76a", "me");
    }),
  );
  const C = mk((b) => {
    b.sph(0, 0, 0, 0.135, DN, "m", 0.92, 1.05, 0.92, 16)
      .sph(0, 0.15, -0.035, 0.082, DN, "m", 0.8, 1.75, 0.72, 14)
      .sph(0, 0.1, 0.02, 0.075, DN2, "m", 0.75, 1.3, 0.6, 12)
      .sph(0, 0.292, -0.02, 0.032, "#0a0a0d", "gl", 1.1, 0.8, 0.85, 10);
    for (const s of [-1, 1]) {
      b.sph(s * 0.066, 0.098, 0.045, 0.027, "#c98a35", "gl", 0.9, 0.8, 1.05, 10)
        .sph(s * 0.068, 0.118, 0.046, 0.015, "#0a0a0d", "m", 1, 0.7, 1.1, 8)
        .sph(s * 0.06, 0.128, 0.056, 0.007, "#ffffff", "on", 1, 1, 1, 6);
      b.poly(
        [
          [s * 0.035, -0.02, 0.1],
          [s * 0.125, -0.03, 0.06],
          [s * 0.1, 0.01, 0.25],
        ],
        DN2,
      )
        .poly(
          [
            [s * 0.125, -0.03, 0.06],
            [s * 0.035, -0.02, 0.1],
            [s * 0.09, -0.055, 0.25],
          ],
          DN,
        )
        .poly(
          [
            [s * 0.1, 0.01, 0.25],
            [s * 0.09, -0.055, 0.25],
            [s * 0.125, 0.09, 0.2],
          ],
          DN2,
        )
        .poly(
          [
            [s * 0.09, -0.055, 0.25],
            [s * 0.1, 0.01, 0.25],
            [s * 0.125, 0.09, 0.2],
          ],
          DN,
        );
    }
  });
  C.position.set(0, 1.1, 0.55);
  I.add(C);
  const Q = mk((b) => {
    let y = 0,
      z = 0;
    for (let i = 0; i < 7; i++) {
      b.sph(0, -y, -z, [0.05, 0.056, 0.062, 0.066, 0.06, 0.045, 0.026][i], i > 5 ? DN2 : DN, "m", 0.9, 1.35, 1, 10);
      y += 0.075;
      z += 0.062 - i * 0.014;
    }
  });
  Q.position.set(0, 0.77, -0.5);
  I.add(Q);
  for (const [x, z, a] of [
    [-0.085, 0.24, 1],
    [0.085, 0.24, 1],
    [-0.09, -0.4, 0],
    [0.09, -0.4, 0],
  ]) {
    const l = mk((b) => {
      if (a) b.sph(0, 0, -0.06, 0.075, DN, "m", 0.75, 1, 1.7, 12).cyl(0, 0, -0.6, 0.027, 0.045, 0.46, DN, "m", 10);
      else {
        const bent = new T.Matrix4().compose(new T.Vector3(0, -0.25, -0.035), new T.Quaternion().setFromEuler(new T.Euler(0.36, 0, 0)), new T.Vector3(1, 1, 1));
        b.sph(0, 0.01, -0.06, 0.105, DN, "m", 0.7, 1.15, 1.5, 12);
        b.mat(bent, () => b.cyl(0, 0, -0.12, 0.03, 0.055, 0.26, DN, "m", 10));
        b.cyl(0, -0.07, -0.6, 0.024, 0.032, 0.27, DN, "m", 10);
      }
      b.sph(0, a ? 0.025 : -0.045, -0.62, 0.042, DN2, "m", 0.95, 1.4, 0.7, 10);
    });
    l.position.set(x, 0.65, z);
    L.push(l);
    I.add(l);
  }
  I.scale.setScalar(0.95);
  G.add(I);
  G.userData = { I, L, A: [], C, Q };
  return G;
}

export { humanHead };
