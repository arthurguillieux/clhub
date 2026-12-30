/** The arms of the capuchin: sewn in gold on wine and violet, his head under its beret, his tail that curls both ways. A canvas of 128 by 256, `k` times. */
const GOLD = "#e2b04a",
  INK = "#170b16",
  WINE = "#8a2348";
const { cos, sin, PI } = Math;
const two = (f) => (f(-1), f(1));

function head(g) {
  const fill = (c, f) => {
    g.fillStyle = c;
    g.beginPath();
    f();
    g.fill();
  };
  const draw = (w, f, c = INK) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    f();
    g.stroke();
  };
  g.lineCap = "round";
  // The ruff of his cheeks: a ring of pointed locks.
  const locks = (rx, ry, n, deep, y) => {
    for (let i = 0; i <= n * 2; i++) {
      const a = -PI / 2 + (i / (n * 2)) * PI * 2,
        k = i % 2 ? 1 : 1 - deep;
      g.lineTo(cos(a) * rx * k, y + sin(a) * ry * k);
    }
  };
  fill(GOLD, () => locks(35.5, 34.5, 23, 0.11, 5));
  fill(INK, () => locks(34, 33, 23, 0.11, 5));
  fill("#f4e2b8", () => locks(32, 31, 23, 0.12, 5));
  fill("#e6c98c", () => locks(24, 24, 19, 0.12, 7));
  for (let i = 0; i < 30; i++) {
    const a = -0.35 + (i / 29) * (PI + 0.7);
    draw(0.9, () => (g.moveTo(cos(a) * 21, 6 + sin(a) * 21), g.lineTo(cos(a) * 28, 6 + sin(a) * 27.5)), "rgba(120,70,20,.55)");
  }
  // The bare face: a heart, the muzzle.
  fill("#c98a6c", () => {
    g.moveTo(0, -11);
    g.bezierCurveTo(6, -17, 19, -14, 17.5, -1);
    g.bezierCurveTo(16.5, 7, 14, 9, 13, 16);
    g.bezierCurveTo(10, 27, -10, 27, -13, 16);
    g.bezierCurveTo(-14, 9, -16.5, 7, -17.5, -1);
    g.bezierCurveTo(-19, -14, -6, -17, 0, -11);
  });
  fill("rgba(255,225,190,.45)", () => g.ellipse(0, 15, 11, 7.6, 0, 0, 7));
  two((s) => {
    fill(INK, () => g.ellipse(s * 8, -2.4, 5.2, 5.4, 0, 0, 7));
    fill(GOLD, () => g.ellipse(s * 8, -1.9, 4, 4.2, 0, 0, 7));
    fill(INK, () => g.arc(s * 8, -1.8, 2.5, 0, 7));
    fill("#fff", () => g.arc(s * 8 - 1.2, -3.4, 0.95, 0, 7));
    draw(1.8, () => (g.moveTo(s * 3, -7.6), g.quadraticCurveTo(s * 8, -10.6, s * 13.6, -6.6)));
    fill(INK, () => g.ellipse(s * 2.7, 9.6, 1.7, 1.05, s * 0.5, 0, 7));
    draw(0.9, () => (g.moveTo(s * 1.6, 3), g.lineTo(s * 2.6, 7)));
  });
  draw(1.5, () => (g.moveTo(-8.4, 15.4), g.quadraticCurveTo(0, 18.6, 8.4, 15.4)));
  // The point of his cap, then the beret, its plume, its jewel.
  fill(INK, () => {
    g.moveTo(-15, -17);
    g.quadraticCurveTo(-5, -14, 0, -9);
    g.quadraticCurveTo(5, -14, 15, -17);
    g.lineTo(12, -26);
    g.lineTo(-12, -26);
  });
  const hat = (o) => () => {
    g.moveTo(-27 - o, -13 + o);
    g.bezierCurveTo(-45 - o, -20, -34 - o, -40 - o, -8, -41 - o);
    g.bezierCurveTo(20, -43 - o, 46 + o, -27, 40 + o, -12 + o);
    g.bezierCurveTo(37, -6 + o, 29, -9 + o, 25, -13 + o);
    g.quadraticCurveTo(0, -25 + o, -27 - o, -13 + o);
  };
  fill(GOLD, hat(1.8));
  fill("#241022", hat(0));
  for (const [a, b, c, d, e, f] of [[-20, -20, -20, -32, -6, -38], [2, -24, 6, -34, 4, -39], [18, -20, 27, -26, 24, -34]])
    draw(1, () => (g.moveTo(a, b), g.quadraticCurveTo(c, d, e, f)), "rgba(226,176,74,.5)");
  g.save();
  g.translate(-19, -20);
  g.rotate(-0.75);
  fill(GOLD, () => (g.moveTo(0, 2), g.bezierCurveTo(-11, -8, -9, -24, 3, -31), g.bezierCurveTo(9, -22, 9, -8, 0, 2)));
  fill(WINE, () => (g.moveTo(0, 0), g.bezierCurveTo(-8.6, -8, -7, -22, 2.8, -28), g.bezierCurveTo(7, -20, 7, -8, 0, 0)));
  draw(0.8, () => {
    g.moveTo(0, 0);
    g.quadraticCurveTo(-1, -14, 2.8, -28);
    for (let i = 1; i < 7; i++) for (const x of [-5.5, 5.2]) (g.moveTo(0, -i * 3.6), g.lineTo(x, -i * 3.6 - 3.4));
  }, GOLD);
  g.restore();
  fill(GOLD, () => g.arc(-19, -17.5, 4.4, 0, 7));
  fill(WINE, () => g.arc(-19, -17.5, 2.5, 0, 7));
}

export function capuchinBanner(k) {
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
  for (const [m, col] of [[0, INK], [5, GOLD], [7.5, "#3a1650"], [15, GOLD], [17, "#6a1432"]]) {
    g.fillStyle = col;
    cut(m);
    g.fill();
  }
  // Lozenges in the violet band, as on his doublet.
  g.fillStyle = GOLD;
  for (let i = 0; i < 18; i++)
    for (const x of [11.2, 116.8]) {
      g.save();
      g.translate(x, 22 + i * 12.2);
      g.rotate(PI / 4);
      g.fillRect(-1.7, -1.7, 3.4, 3.4);
      g.restore();
    }
  g.save();
  cut(17);
  g.clip();
  g.strokeStyle = "rgba(226,176,74,.13)";
  g.lineWidth = 1;
  for (let i = -20; i < 40; i++)
    two((s) => {
      g.beginPath();
      g.moveTo(i * 13, 0);
      g.lineTo(i * 13 + s * 150, 256);
      g.stroke();
    });
  const q = g.createRadialGradient(64, 100, 8, 64, 110, 100);
  q.addColorStop(0, "rgba(190,70,120,.5)");
  q.addColorStop(1, "rgba(30,4,40,.5)");
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 256);
  g.restore();
  const round = (r, y = 104) => {
    g.beginPath();
    g.arc(64, y, r, 0, 7);
  };
  g.fillStyle = "#33143f";
  round(44);
  g.fill();
  g.strokeStyle = g.fillStyle = GOLD;
  for (const [r, w] of [[44.5, 2], [41.6, 0.8]]) {
    g.lineWidth = w;
    round(r);
    g.stroke();
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2;
    g.beginPath();
    g.arc(64 + cos(a) * 47.6, 104 + sin(a) * 47.6, 1.1, 0, 7);
    g.fill();
  }
  g.save();
  g.translate(64, 107);
  g.scale(0.96, 0.96);
  head(g);
  g.restore();
  g.strokeStyle = GOLD;
  g.lineCap = "round";
  two((s) => {
    let last = null;
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        a = PI / 2 - t * 8.2,
        r = 11 * (1 - t * 0.86),
        p = [64 + s * (20 + cos(a) * r), 177 + sin(a) * r];
      if (last) {
        g.lineWidth = 3.4 - t * 1.9;
        g.beginPath();
        g.moveTo(...last);
        g.lineTo(...p);
        g.stroke();
      }
      last = p;
    }
  });
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(44, 188);
  g.quadraticCurveTo(64, 194, 84, 188);
  g.stroke();
  const f = g.createLinearGradient(0, 0, 128, 0);
  for (let i = 0; i <= 8; i++) f.addColorStop(i / 8, i % 2 ? "rgba(0,0,0,.17)" : "rgba(255,255,255,.08)");
  g.fillStyle = f;
  cut(0);
  g.fill();
  return c;
}
