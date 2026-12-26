import * as T from "three";
import { Batch } from "./bricks";

/** The animals that belong to nobody. Each looks towards +y, its feet on the ground; `userData` holds what moves. */

const part = (draw, x = 0, y = 0, z = 0) => {
  const b = new Batch();
  draw(b);
  const g = b.group();
  g.position.set(x, z, y);
  g.traverse((m) => (m.castShadow = false));
  return g;
};
/** Its body in a group of its own, to bend it without its shadow. */
const whole = (parts, moving) => {
  const G = new T.Group(),
    I = new T.Group();
  I.add(...parts);
  G.add(I);
  // Easier to touch than it is big.
  const around = new T.Mesh(new T.SphereGeometry(0.75, 8, 6), new T.MeshBasicMaterial({ visible: false }));
  around.position.y = 0.4;
  G.add(around);
  G.userData = { I, ...moving };
  return G;
};
const eyes = (b, x, y, z, r = 0.026) => {
  for (const s of [-1, 1]) b.sph(s * x, y, z, r, "#14121c", "gl", 1, 0.8, 1.1, 7).sph(s * x + 0.008, y + r * 0.8, z + r * 0.35, r * 0.32, "#ffffff", "on", 1, 1, 1, 5);
};

export function fox() {
  const F = "#e2702a",
    W = "#fff3e4",
    D = "#4a2a22";
  const body = part((b) => b.sph(0, 0, 0.42, 0.17, F, "m", 0.9, 1.75, 1, 14).sph(0, 0.24, 0.4, 0.14, W, "m", 0.85, 0.75, 1.1, 10));
  const head = part(
    (b) => {
      b.sph(0, 0, 0, 0.155, F, "m", 1.05, 0.95, 0.9, 14).sph(0, 0.1, -0.05, 0.1, W, "m", 1.15, 0.9, 0.7, 10).sph(0, 0.19, -0.045, 0.055, F, "m", 0.9, 1.4, 0.75, 8).sph(0, 0.265, -0.035, 0.026, "#14121c", "gl", 1, 1, 1, 6);
      for (const s of [-1, 1]) b.poly([[s * 0.04, -0.01, 0.1], [s * 0.15, -0.02, 0.06], [s * 0.12, -0.03, 0.27]], F).poly([[s * 0.055, 0.004, 0.105], [s * 0.135, -0.006, 0.08], [s * 0.115, -0.018, 0.21]], D);
      eyes(b, 0.062, 0.128, 0.035);
    },
    0,
    0.36,
    0.62,
  );
  const legs = [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]].map(([x, y]) => part((b) => b.cyl(0, 0, -0.32, 0.03, 0.045, 0.34, D, "m", 7), x, y, 0.34));
  const tail = part((b) => b.sph(0, -0.18, 0, 0.115, F, "m", 0.9, 1.7, 0.9, 10).sph(0, -0.4, 0.02, 0.085, W, "m", 0.9, 1.5, 0.9, 9), 0, -0.26, 0.46);
  return whole([body, head, ...legs, tail], { head, legs, tail });
}

export function hedgehog() {
  const body = part((b) => {
    b.sph(0, -0.02, 0.16, 0.2, "#6d4f38", "m", 0.95, 1.2, 0.85, 12);
    for (let i = 0; i < 46; i++) {
      const u = 1 - i / 46,
        r = Math.sqrt(1 - u * u),
        a = i * 2.4,
        [x, y, z] = [Math.cos(a) * r, Math.sin(a) * r, u];
      if (y > 0.72) continue;
      b.poly([[x * 0.17 - 0.02, y * 0.21, 0.16 + z * 0.15], [x * 0.17 + 0.02, y * 0.21, 0.16 + z * 0.15], [x * 0.28, y * 0.33 - 0.03, 0.17 + z * 0.27]], i % 3 ? "#4a3426" : "#c9ad86");
    }
  });
  const head = part(
    (b) => {
      b.sph(0, 0, 0, 0.1, "#dcb68c", "m", 1, 1.25, 0.9, 10).sph(0, 0.135, 0, 0.026, "#14121c", "gl", 1, 1, 1, 6);
      for (const s of [-1, 1]) b.sph(s * 0.075, -0.03, 0.07, 0.034, "#b98d63", "m", 1, 0.6, 1, 6);
      eyes(b, 0.045, 0.085, 0.03, 0.018);
    },
    0,
    0.2,
    0.13,
  );
  const legs = [[-0.09, 0.12], [0.09, 0.12], [-0.09, -0.12], [0.09, -0.12]].map(([x, y]) => part((b) => b.sph(0, 0, -0.04, 0.035, "#b98d63", "m", 1, 1.3, 0.8, 6), x, y, 0.06));
  return whole([body, head, ...legs], { head, legs });
}

export function owl() {
  const body = part((b) => {
    b.sph(0, 0, 0.24, 0.17, "#8a6a4c", "m", 1, 0.95, 1.4, 12).sph(0, 0.07, 0.22, 0.13, "#ead9bd", "m", 0.95, 0.85, 1.35, 10);
    for (const s of [-1, 1]) b.sph(s * 0.15, -0.01, 0.23, 0.09, "#6d5138", "m", 0.5, 1, 2, 8).sph(s * 0.06, 0.1, 0.01, 0.03, "#e0a13a", "m", 1, 1.4, 0.7, 6);
    for (let i = 0; i < 6; i++) b.sph(((i % 3) - 1) * 0.06, 0.175 - (i > 2) * 0.01, 0.28 - (i > 2) * 0.09, 0.012, "#a5855f", "m", 1, 0.6, 1.6, 5);
  });
  const lids = part((b) => {
    for (const s of [-1, 1]) b.sph(s * 0.075, 0.13, 0.03, 0.062, "#a5855f", "m", 1, 0.6, 1, 9);
  });
  const head = part(
    (b) => {
      b.sph(0, 0, 0, 0.18, "#8a6a4c", "m", 1.08, 0.95, 0.9, 13);
      for (const s of [-1, 1])
        b.sph(s * 0.078, 0.1, 0.02, 0.085, "#ead9bd", "m", 1, 0.55, 1.05, 10)
          .sph(s * 0.075, 0.138, 0.03, 0.052, "#ffd23a", "on", 1, 0.5, 1, 9)
          .sph(s * 0.075, 0.158, 0.03, 0.03, "#14121c", "m", 1, 0.5, 1, 8)
          .poly([[s * 0.05, 0.03, 0.12], [s * 0.15, 0.02, 0.1], [s * 0.16, 0, 0.27]], "#6d5138");
      b.poly([[-0.03, 0.15, 0], [0.03, 0.15, 0], [0, 0.185, -0.08]], "#e0a13a");
    },
    0,
    0.01,
    0.56,
  );
  head.add(lids);
  lids.visible = false;
  return whole([body, head], { head, lids });
}

export function duck(i = 0) {
  const drake = i % 2 == 0;
  const body = part((b) =>
    b
      .sph(0, 0, 0.08, 0.17, drake ? "#cfc9be" : "#a5815a", "m", 0.9, 1.45, 0.75, 11)
      .sph(0, 0.14, 0.1, 0.12, drake ? "#7a4a34" : "#b8946a", "m", 1, 1, 0.9, 9)
      .sph(0, -0.24, 0.14, 0.07, drake ? "#2b2a30" : "#8a6844", "m", 0.8, 1.2, 0.9, 7),
  );
  const head = part((b) => (b.cyl(0, 0, -0.1, 0.05, 0.07, 0.14, drake ? "#f4f0e6" : "#a5815a", "m", 8).sph(0, 0.01, 0.09, 0.085, drake ? "#1f7a55" : "#a5815a", "gl", 0.95, 1.05, 1, 10).sph(0, 0.105, 0.07, 0.045, "#f0b73a", "m", 0.9, 1.3, 0.5, 7), eyes(b, 0.055, 0.06, 0.11, 0.015)), 0, 0.2, 0.24);
  return whole([body, head], { head });
}

/** The one of the arcade, on the run: a stick over its shoulder, and all it owns in a cloth. */
export function turkey() {
  const B = "#7a4a2c",
    R = "#d9343f",
    Y = "#f0a83a";
  const body = part((b) => {
    b.sph(0, 0, 0.42, 0.25, B, "m", 1, 1.2, 1, 14).sph(0, 0.1, 0.4, 0.19, "#96603a", "m", 1, 1, 1, 10);
    for (let i = 0; i < 9; i++) {
      const a = 0.35 + (i / 8) * 2.44;
      b.sph(Math.cos(a) * 0.32, -0.22, 0.5 + Math.sin(a) * 0.32, 0.12, i % 2 ? "#b8743a" : "#8f5530", "m", 0.75, 0.25, 1.35, 8).sph(Math.cos(a) * 0.42, -0.21, 0.5 + Math.sin(a) * 0.43, 0.05, "#f2d9a8", "m", 1, 0.4, 1, 6);
    }
  });
  const head = part(
    (b) => {
      b.cyl(0, 0, -0.2, 0.05, 0.08, 0.24, "#c9705f", "m", 8).sph(0, 0.01, 0.08, 0.09, "#d98270", "m", 1, 1.05, 1, 10);
      b.poly([[-0.035, 0.08, 0.09], [0.035, 0.08, 0.09], [0, 0.2, 0.055]], Y).poly([[-0.035, 0.08, 0.05], [0, 0.2, 0.055], [0.035, 0.08, 0.05]], Y).sph(0.02, 0.12, 0, 0.03, R, "gl", 1, 1, 2, 7);
      eyes(b, 0.05, 0.07, 0.11, 0.022);
    },
    0,
    0.26,
    0.68,
  );
  const wings = [-1, 1].map((s) => part((b) => b.sph(s * 0.05, -0.02, -0.08, 0.13, "#5f3820", "m", 0.4, 1.25, 1, 8), s * 0.23, 0, 0.5));
  const legs = [-1, 1].map((s) => part((b) => (b.cyl(0, 0, -0.2, 0.02, 0.025, 0.22, Y, "m", 6), b.box(-0.05, -0.03, -0.22, 0.1, 0.15, 0.025, Y, "m", 0.01)), s * 0.1, 0, 0.23));
  const pack = part((b) => {
    b.slab([[0.13, 0.42, 0.62], [0.17, 0.42, 0.62], [0.17, -0.5, 0.88], [0.13, -0.5, 0.88]], 0.035, "#8a5a35");
    b.sph(0.15, -0.5, 0.74, 0.15, R, "m", 1, 1, 0.9, 10).sph(0.15, -0.5, 0.88, 0.05, R, "m", 1.6, 1, 0.8, 6);
    for (let i = 0; i < 7; i++) b.sph(0.15 + Math.cos(i * 0.9) * 0.13, -0.5 + Math.sin(i * 0.9) * 0.13, 0.74 + ((i % 3) - 1) * 0.05, 0.022, "#fff4e6", "m", 1, 1, 1, 5);
  });
  return whole([body, head, pack, ...wings, ...legs], { head, legs, wings });
}

/** The other one of the arcade: it lands on a roof, and never stays. */
export function pigeon() {
  const G = "#8a94a8";
  const body = part((b) => {
    b.sph(0, 0, 0.2, 0.14, G, "m", 0.95, 1.45, 0.95, 12).sph(0, 0.13, 0.27, 0.1, "#5f7f8a", "gl", 1, 1, 1, 9);
    b.slab([[-0.06, -0.15, 0.2], [0.06, -0.15, 0.2], [0.09, -0.4, 0.16], [-0.09, -0.4, 0.16]], 0.03, "#5a6275");
    for (const s of [-1, 1]) b.cyl(s * 0.05, 0, 0, 0.014, 0.014, 0.1, "#e2705a", "m", 5);
  });
  const head = part((b) => (b.sph(0, 0, 0, 0.085, "#76809a", "m", 1, 1.05, 1, 10).poly([[-0.022, 0.07, 0.01], [0.022, 0.07, 0.01], [0, 0.16, -0.015]], "#3b3540").sph(0, 0.085, 0.022, 0.024, "#f4f0ea", "m", 1, 0.8, 0.7, 6), eyes(b, 0.055, 0.045, 0.02, 0.02)), 0, 0.17, 0.4);
  const wings = [-1, 1].map((s) => part((b) => b.slab([[0, 0.13, 0], [s * 0.34, 0.03, 0], [s * 0.36, -0.12, 0], [0, -0.18, 0]], 0.025, "#9aa4b8").slab([[s * 0.2, 0.05, 0.004], [s * 0.26, 0.04, 0.004], [s * 0.27, -0.13, 0.004], [s * 0.21, -0.14, 0.004]], 0.004, "#4a5164"), s * 0.09, 0, 0.27));
  return whole([body, head, ...wings], { head, wings });
}
