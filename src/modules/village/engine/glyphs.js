/** The signs painted in the temple of Sekhmet, each in a box one wide and one high, its foot at 0: `g` is already there. */
const line = (g, w = 0.07) => ((g.lineWidth = w), (g.lineCap = g.lineJoin = "round"), g);
const path = (g, pts, close) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, -y) : g.moveTo(x, -y)));
  if (close) g.closePath();
};
const disc = (g, x, y, r, q = r, a = 0) => {
  g.beginPath();
  g.ellipse(x, -y, r, q, a, 0, 7);
  g.fill();
};
export const GLYPHS = {
  ankh(g) {
    line(g, 0.1);
    g.beginPath();
    g.ellipse(0, -0.74, 0.13, 0.2, 0, 0, 7);
    g.stroke();
    path(g, [[0, 0.53], [0, 0.05]]);
    g.stroke();
    path(g, [[-0.25, 0.47], [0.25, 0.47]]);
    g.stroke();
  },
  eye(g) {
    line(g, 0.06);
    g.beginPath();
    g.moveTo(-0.45, -0.5);
    g.quadraticCurveTo(0, -0.88, 0.45, -0.5);
    g.quadraticCurveTo(0, -0.28, -0.45, -0.5);
    g.stroke();
    disc(g, 0, 0.54, 0.13);
    g.beginPath();
    g.moveTo(-0.46, -0.74);
    g.quadraticCurveTo(0, -1.08, 0.48, -0.72);
    g.stroke();
    path(g, [[-0.05, 0.36], [-0.1, 0.08]]);
    g.stroke();
    g.beginPath();
    g.moveTo(0.1, -0.36);
    g.bezierCurveTo(0.2, 0, 0.52, -0.04, 0.42, -0.24);
    g.stroke();
  },
  sun(g) {
    disc(g, 0, 0.74, 0.2);
    line(g, 0.035);
    for (let i = -3; i <= 3; i++) {
      const [x, y] = [Math.sin(i * 0.27), -Math.cos(i * 0.27)];
      path(g, [[x * 0.27, 0.74 + y * 0.27], [x * 0.66, 0.74 + y * 0.66]]);
      g.stroke();
      disc(g, x * 0.69, 0.74 + y * 0.69, 0.035);
    }
  },
  lotus(g) {
    for (let i = -3; i <= 3; i++) {
      g.save();
      g.translate(0, -0.42);
      g.rotate(i * 0.36);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(0.12, -0.26, 0, -0.5);
      g.quadraticCurveTo(-0.12, -0.26, 0, 0);
      g.fill();
      g.restore();
    }
    line(g, 0.055);
    path(g, [[0, 0.42], [0, 0.03]]);
    g.stroke();
  },
  flame(g) {
    g.beginPath();
    g.moveTo(0, -0.98);
    g.bezierCurveTo(0.06, -0.7, 0.36, -0.6, 0.31, -0.28);
    g.bezierCurveTo(0.27, -0.05, 0.1, 0, 0, 0);
    g.bezierCurveTo(-0.13, 0, -0.33, -0.07, -0.31, -0.32);
    g.bezierCurveTo(-0.29, -0.52, -0.16, -0.52, -0.17, -0.7);
    g.bezierCurveTo(-0.05, -0.62, -0.02, -0.8, 0, -0.98);
    g.fill();
  },
  cobra(g) {
    line(g, 0.085);
    g.beginPath();
    g.moveTo(0.34, -0.06);
    g.bezierCurveTo(-0.35, -0.02, -0.36, -0.28, 0.02, -0.28);
    g.bezierCurveTo(0.26, -0.3, 0.1, -0.5, 0.04, -0.72);
    g.stroke();
    disc(g, 0.05, 0.62, 0.14, 0.22);
    disc(g, -0.03, 0.86, 0.1, 0.07);
  },
  water(g) {
    line(g, 0.06);
    for (const y of [0.25, 0.5, 0.75]) {
      path(g, Array.from({ length: 9 }, (_, i) => [-0.4 + i * 0.1, y + (i % 2 ? 0.07 : -0.07)]));
      g.stroke();
    }
  },
  lioness(g) {
    // Seated, from the side, the sun on her head.
    disc(g, 0.17, 0.2, 0.25, 0.2);
    g.beginPath();
    g.moveTo(0.36, -0.12);
    g.quadraticCurveTo(0.3, -0.52, -0.02, -0.66);
    g.lineTo(-0.24, -0.6);
    g.quadraticCurveTo(-0.28, -0.32, -0.2, -0.02);
    g.lineTo(-0.36, 0);
    g.lineTo(-0.36, 0.0);
    g.lineTo(0.42, 0);
    g.closePath();
    g.fill();
    disc(g, -0.17, 0.7, 0.13);
    disc(g, -0.29, 0.66, 0.075, 0.055);
    disc(g, -0.08, 0.81, 0.045);
    disc(g, -0.17, 0.94, 0.1);
    line(g, 0.05);
    g.beginPath();
    g.moveTo(0.38, -0.05);
    g.bezierCurveTo(0.62, -0.05, 0.52, -0.42, 0.45, -0.5);
    g.stroke();
  },
};
export const glyph = (g, name, x, y, s, col) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = g.strokeStyle = col;
  GLYPHS[name](g);
  g.restore();
};

/** Her arms, for the banner: the lioness face on, her hair, the sun and its cobra. Drawn around 0,0, 47 of radius. */
export function lionessArms(g, { field, gold, ink, sun }) {
  const fill = (c, f) => {
    g.fillStyle = c;
    g.beginPath();
    f();
    g.fill();
  };
  const two = (f) => {
    for (const s of [-1, 1]) f(s);
  };
  fill(gold, () => g.arc(0, -29, 13.4, 0, 7));
  fill(sun, () => g.arc(0, -29, 10.8, 0, 7));
  // The hair, black and gold, down to the ring.
  two((s) => {
    fill(gold, () => {
      g.moveTo(s * 6, -20);
      g.bezierCurveTo(s * 30, -21, s * 32, -2, s * 36, 22);
      g.lineTo(s * 31, 32);
      g.lineTo(s * 13, 34);
      g.lineTo(s * 16, 8);
    });
    fill(ink, () => {
      g.moveTo(s * 6, -18.4);
      g.bezierCurveTo(s * 28.5, -19, s * 30, -2, s * 34, 21.5);
      g.lineTo(s * 30, 30.4);
      g.lineTo(s * 14.6, 32.2);
      g.lineTo(s * 17.5, 8);
    });
    g.strokeStyle = gold;
    g.lineWidth = 1.7;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(s * (18 - i * 0.4), -8 + i * 6);
      g.lineTo(s * (27.5 + i * 1.1), -12 + i * 6);
      g.stroke();
    }
  });
  // Ears, head, muzzle.
  two((s) => {
    fill(gold, () => g.ellipse(s * 15.5, -15, 7, 7.4, 0, 0, 7));
    fill(ink, () => g.ellipse(s * 15.8, -14.4, 4, 4.5, 0, 0, 7));
  });
  fill(ink, () => {
    g.moveTo(-20, -8);
    g.bezierCurveTo(-20, -21, 20, -21, 20, -8);
    g.bezierCurveTo(21, 8, 15, 14, 11, 22);
    g.quadraticCurveTo(0, 32, -11, 22);
    g.bezierCurveTo(-15, 14, -21, 8, -20, -8);
  });
  fill(gold, () => {
    g.moveTo(-18.4, -8);
    g.bezierCurveTo(-18, -18.6, 18, -18.6, 18.4, -8);
    g.bezierCurveTo(19, 7, 13.6, 13, 9.8, 21);
    g.quadraticCurveTo(0, 29.6, -9.8, 21);
    g.bezierCurveTo(-13.6, 13, -19, 7, -18.4, -8);
  });
  // The long nose, in light and shade.
  fill("rgba(255,244,205,.6)", () => {
    g.moveTo(-3.6, -14);
    g.lineTo(3.6, -14);
    g.lineTo(5, 8);
    g.lineTo(-5, 8);
  });
  two((s) => {
    fill(ink, () => {
      g.moveTo(s * 4.2, -1.6);
      g.quadraticCurveTo(s * 9.5, -9, s * 15.6, -5.6);
      g.lineTo(s * 24, -7.4);
      g.lineTo(s * 15, -2.4);
      g.quadraticCurveTo(s * 10, 1.6, s * 4.2, -1.6);
    });
    fill(sun, () => g.ellipse(s * 10, -3.6, 2.5, 2.3, 0, 0, 7));
    fill(ink, () => g.ellipse(s * 10, -3.6, 0.9, 2.1, 0, 0, 7));
    g.strokeStyle = ink;
    g.lineWidth = 1.7;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(s * 7, 0.6);
    g.lineTo(s * 9.6, 10);
    g.stroke();
    g.beginPath();
    g.moveTo(0, 14.6);
    g.quadraticCurveTo(s * 3, 19.6, s * 7.6, 15.6);
    g.stroke();
    g.beginPath();
    g.moveTo(s * 5, -9.6);
    g.lineTo(s * 14.4, -12.2);
    g.stroke();
    for (const [x, y] of [[8, 11.6], [10.6, 10], [9.8, 13.4]]) fill(ink, () => g.arc(s * x, y, 0.65, 0, 7));
  });
  fill(ink, () => {
    g.moveTo(-5.6, 7.4);
    g.quadraticCurveTo(0, 5.6, 5.6, 7.4);
    g.quadraticCurveTo(3.4, 12.4, 0, 13.2);
    g.quadraticCurveTo(-3.4, 12.4, -5.6, 7.4);
  });
  g.fillRect(-0.7, 12, 1.4, 3.4);
  // The cobra on her brow, the collar.
  fill(gold, () => g.ellipse(0, -20, 3, 5.4, 0, 0, 7));
  fill(ink, () => g.ellipse(0, -21, 1.2, 2.2, 0, 0, 7));
  for (const [r, c] of [[15.5, gold], [13.4, field], [11.4, gold], [9.4, ink]])
    fill(c, () => {
      g.ellipse(0, 27.5, r, r * 0.86, 0, 0.18, Math.PI - 0.18);
      g.quadraticCurveTo(0, 29.5, r * 0.98, 30);
    });
}
/** Her arms on a shield, 160 by 190, `k` times larger: the lioness under her sun, and what she holds: fire, healing, war. */
export function sekhmetShield(k = 1) {
  const c = document.createElement("canvas");
  c.width = 160 * k;
  c.height = 190 * k;
  const g = c.getContext("2d");
  g.scale(k, k);
  const [red, gold, ink, sun] = ["#8f1022", "#e8b23c", "#17121a", "#f2401f"];
  const cut = (m) => {
    g.beginPath();
    g.moveTo(m, 6 + m);
    g.quadraticCurveTo(40, 14 + m, 80, 2 + m);
    g.quadraticCurveTo(120, 14 + m, 160 - m, 6 + m);
    g.lineTo(160 - m, 96);
    g.bezierCurveTo(160 - m, 146 - m * 0.5, 116, 170 - m, 80, 188 - m * 1.15);
    g.bezierCurveTo(44, 170 - m, m, 146 - m * 0.5, m, 96);
    g.closePath();
  };
  for (const [m, col] of [[1, ink], [3.5, gold], [6.5, ink], [13, gold], [15, red]]) {
    g.fillStyle = col;
    cut(m);
    g.fill();
  }
  g.save();
  cut(15);
  g.clip();
  const q = g.createRadialGradient(80, 78, 6, 80, 84, 96);
  q.addColorStop(0, "rgba(255,128,44,.6)");
  q.addColorStop(1, "rgba(30,0,10,.42)");
  g.fillStyle = q;
  g.fillRect(0, 0, 160, 190);
  // The rays of the sun behind her.
  g.fillStyle = "rgba(232,178,60,.2)";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    g.beginPath();
    g.moveTo(80, 54);
    g.lineTo(80 + Math.cos(a - 0.05) * 160, 54 + Math.sin(a - 0.05) * 160);
    g.lineTo(80 + Math.cos(a + 0.05) * 160, 54 + Math.sin(a + 0.05) * 160);
    g.fill();
  }
  // The point of the shield, black: her three signs.
  g.fillStyle = ink;
  g.fillRect(0, 128, 160, 70);
  g.fillStyle = gold;
  g.fillRect(0, 126.4, 160, 2);
  g.restore();
  g.save();
  g.translate(80, 82);
  g.scale(1.12, 1.12);
  lionessArms(g, { field: red, gold, ink, sun });
  g.restore();
  glyph(g, "flame", 50, 151, 18, gold);
  glyph(g, "ankh", 80, 165, 27, gold);
  g.save();
  g.translate(110, 142);
  g.strokeStyle = gold;
  g.lineCap = "round";
  g.lineWidth = 2.1;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 7, 9);
    g.lineTo(-s * 1, -1);
    g.quadraticCurveTo(-s * 11, -5, -s * 5, -11);
    g.stroke();
  }
  g.restore();
  return c;
}
/** Her banner: red between two black bands, gold everywhere else. 128 by 256, `k` times larger. */
export function sekhmetBanner(k = 1) {
  const c = document.createElement("canvas");
  c.width = 128 * k;
  c.height = 256 * k;
  const g = c.getContext("2d");
  g.scale(k, k);
  const cut = (m) => {
    g.beginPath();
    g.moveTo(m, m * 0.5);
    g.lineTo(128 - m, m * 0.5);
    g.lineTo(128 - m, 252 - m * 1.3);
    g.lineTo(64, 212 - m);
    g.lineTo(m, 252 - m * 1.3);
    g.closePath();
  };
  const [red, gold, ink, sun] = ["#8f1022", "#e8b23c", "#17121a", "#f2401f"];
  for (const [m, col] of [[0, ink], [5, gold], [7.5, ink], [15, gold], [17, red]]) {
    g.fillStyle = col;
    cut(m);
    g.fill();
  }
  // Small flames in the black band.
  for (let i = 0; i < 17; i++) for (const x of [11.2, 116.8]) glyph(g, "flame", x, 24 + i * 12.6, 8, gold);
  const q = g.createRadialGradient(64, 104, 8, 64, 110, 96);
  q.addColorStop(0, "rgba(255,120,40,.5)");
  q.addColorStop(1, "rgba(30,0,10,.35)");
  g.fillStyle = q;
  cut(17);
  g.fill();
  g.strokeStyle = gold;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(64, 108, 44.5, 0, 7);
  g.stroke();
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(64, 108, 41.8, 0, 7);
  g.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832;
    g.fillStyle = gold;
    g.beginPath();
    g.arc(64 + Math.cos(a) * 47.6, 108 + Math.sin(a) * 47.6, 1.1, 0, 7);
    g.fill();
  }
  g.save();
  g.translate(64, 111);
  g.scale(0.94, 0.94);
  lionessArms(g, { field: red, gold, ink, sun });
  g.restore();
  // The three she is: fire, healing, war under the same sun.
  glyph(g, "flame", 36, 190, 20, gold);
  glyph(g, "ankh", 64, 197, 23, gold);
  g.save();
  g.translate(92, 180);
  g.strokeStyle = gold;
  g.lineCap = "round";
  g.lineWidth = 2;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 7, 9);
    g.lineTo(-s * 1, -1);
    g.quadraticCurveTo(-s * 11, -5, -s * 5, -11);
    g.stroke();
  }
  g.restore();
  glyph(g, "sun", 64, 50, 25, gold);
  const f = g.createLinearGradient(0, 0, 128, 0);
  for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, i % 2 ? "rgba(0,0,0,.17)" : "rgba(255,255,255,.08)");
  g.fillStyle = f;
  cut(0);
  g.fill();
  return c;
}
