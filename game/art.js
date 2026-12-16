"use strict";
/* Twin Windows picture book: four hand-painted canvas scenes.
   Every scene is drawn twice from the same seeded recipe; the right
   window receives a set of altered details, the left receives none. */

const PW = 600, PH = 470;

function seeded(seed) {
  let s = seed | 0;
  return function next() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function blob(c, x, y, rx, ry, fill) {
  c.fillStyle = fill;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
}
function disc(c, x, y, r, fill) { blob(c, x, y, r, r, fill); }
function poly(c, pts, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function stroke(c, pts, color, width, dash) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round";
  c.setLineDash(dash || []);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke(); c.setLineDash([]);
}
function skyWash(c, stops, horizon) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  for (const [at, col] of stops) g.addColorStop(at, col);
  c.fillStyle = g; c.fillRect(0, 0, PW, horizon);
}
function glowOrb(c, x, y, r, core, halo) {
  const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 3.4);
  g.addColorStop(0, halo); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
  disc(c, x, y, r, core);
}
function cloudBank(c, rnd, yBase, tint, count, scale) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * PW, y = yBase + rnd() * 46, s = (0.6 + rnd() * 0.9) * scale;
    c.globalAlpha = 0.5 + rnd() * 0.4;
    blob(c, x, y, 46 * s, 13 * s, tint);
    blob(c, x - 30 * s, y + 5 * s, 30 * s, 10 * s, tint);
    blob(c, x + 32 * s, y + 6 * s, 34 * s, 11 * s, tint);
    blob(c, x + 4 * s, y - 9 * s, 28 * s, 12 * s, tint);
  }
  c.globalAlpha = 1;
}
function birdFlock(c, x, y, n, color, spread) {
  c.strokeStyle = color; c.lineWidth = 2.2; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const bx = x + (i % 4) * spread + (i > 3 ? spread * 0.5 : 0);
    const by = y + Math.floor(i / 4) * 15 + (i % 2) * 5;
    c.beginPath();
    c.moveTo(bx - 8, by); c.quadraticCurveTo(bx - 2, by - 6, bx, by);
    c.quadraticCurveTo(bx + 2, by - 6, bx + 8, by);
    c.stroke();
  }
}
function grainAndVignette(c, seed, dark) {
  const rnd = seeded(seed);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rnd() > 0.5 ? "rgba(255,246,220,0.05)" : "rgba(20,10,30,0.05)";
    c.fillRect(rnd() * PW, rnd() * PH, 1.6, 1.6);
  }
  const g = c.createRadialGradient(PW / 2, PH / 2, PH * 0.42, PW / 2, PH / 2, PH * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, dark || "rgba(24,8,32,0.34)");
  c.fillStyle = g; c.fillRect(0, 0, PW, PH);
}
function lampPost(c, x, y, h, lit) {
  stroke(c, [[x, y], [x, y - h]], "#2c2135", 4);
  stroke(c, [[x - 9, y], [x + 9, y]], "#2c2135", 4);
  if (lit) glowOrb(c, x, y - h - 8, 7, "#ffe9a8", "rgba(255,205,110,0.55)");
  else disc(c, x, y - h - 8, 7, "#8d93a8");
  poly(c, [[x - 10, y - h - 14], [x + 10, y - h - 14], [x, y - h - 24]], "#241a30");
}
function litWindows(c, rnd, x, y, cols, rows, dx, dy, warm, skipChance) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    if (rnd() < skipChance) continue;
    const wx = x + i * dx, wy = y + j * dy;
    c.fillStyle = rnd() > 0.28 ? warm : "#3d4a6b";
    rr(c, wx, wy, 9, 13, 4); c.fill();
    c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(wx + 1, wy + 1, 3, 5);
  }
}
function pineTree(c, x, y, h, tone, snow) {
  poly(c, [[x - 3, y], [x + 3, y], [x + 2, y - h * 0.22], [x - 2, y - h * 0.22]], "#4a3226");
  for (let i = 0; i < 4; i++) {
    const w = h * (0.34 - i * 0.065), ty = y - h * (0.16 + i * 0.2);
    poly(c, [[x - w, ty], [x + w, ty], [x, ty - h * 0.34]], tone);
    if (snow) poly(c, [[x - w * 0.55, ty - h * 0.1], [x + w * 0.55, ty - h * 0.1], [x, ty - h * 0.34]], "rgba(240,248,255,0.85)");
  }
}
function personFigure(c, x, y, s, coat, hat) {
  blob(c, x, y - 26 * s, 6 * s, 6.5 * s, "#f2c49b");
  poly(c, [[x - 7 * s, y], [x + 7 * s, y], [x + 5 * s, y - 20 * s], [x - 5 * s, y - 20 * s]], coat);
  blob(c, x, y - 31 * s, 8 * s, 3.4 * s, hat);
  blob(c, x, y - 34 * s, 5 * s, 4 * s, hat);
  stroke(c, [[x - 5 * s, y - 16 * s], [x - 11 * s, y - 6 * s]], coat, 3.4 * s);
  stroke(c, [[x + 5 * s, y - 16 * s], [x + 11 * s, y - 8 * s]], coat, 3.4 * s);
}
function catFigure(c, x, y, s, fur) {
  blob(c, x, y - 7 * s, 13 * s, 8 * s, fur);
  disc(c, x + 11 * s, y - 15 * s, 7 * s, fur);
  poly(c, [[x + 5 * s, y - 20 * s], [x + 8 * s, y - 27 * s], [x + 11 * s, y - 20 * s]], fur);
  poly(c, [[x + 12 * s, y - 20 * s], [x + 16 * s, y - 27 * s], [x + 18 * s, y - 19 * s]], fur);
  c.strokeStyle = fur; c.lineWidth = 4 * s; c.lineCap = "round";
  c.beginPath(); c.moveTo(x - 12 * s, y - 8 * s);
  c.quadraticCurveTo(x - 24 * s, y - 16 * s, x - 20 * s, y - 28 * s); c.stroke();
  disc(c, x + 13 * s, y - 16 * s, 1.4 * s, "#ffe9a8");
}

/* ---- Scene one: a canal town at dusk, lamps just waking ---- */
function paintCanal(c, A) {
  const rnd = seeded(7101);
  skyWash(c, [[0, "#3b2a63"], [0.42, "#8a4a7d"], [0.74, "#e8765a"], [1, "#ffc46b"]], 300);
  glowOrb(c, 300, 252, 34, "#fff3c4", "rgba(255,190,90,0.65)");
  cloudBank(c, rnd, 34, "#5a3d7a", 5, 1);
  cloudBank(c, rnd, 96, "#c96a7d", 4, 0.8);
  if (!A.has("birds")) birdFlock(c, 66, 66, 7, "#2e2145", 17);
  else birdFlock(c, 66, 66, 2, "#2e2145", 17);
  birdFlock(c, 452, 52, 5, "#3a2a55", 15);
  /* far rooftops and the clock tower */
  poly(c, [[0, 300], [0, 238], [70, 214], [140, 238], [210, 220], [268, 244], [332, 244], [392, 218], [470, 240], [540, 216], [600, 240], [600, 300]], "#4a3160");
  c.fillStyle = "#54386b"; c.fillRect(278, 92, 44, 168);
  poly(c, [[270, 96], [330, 96], [300, 52]], "#33224d");
  disc(c, 300, 122, 17, "#ffeec2");
  c.strokeStyle = "#8a5a2b"; c.lineWidth = 2.4;
  c.beginPath(); c.arc(300, 122, 17, 0, Math.PI * 2); c.stroke();
  const hourA = A.has("clock") ? 2.5 : -1.2, minA = A.has("clock") ? 0.4 : 1.9;
  stroke(c, [[300, 122], [300 + Math.cos(hourA) * 9, 122 + Math.sin(hourA) * 9]], "#5a3a1a", 3);
  stroke(c, [[300, 122], [300 + Math.cos(minA) * 13, 122 + Math.sin(minA) * 13]], "#5a3a1a", 2.2);
  litWindows(c, rnd, 288, 152, 2, 4, 16, 24, "#ffd98a", 0.25);
  /* flag flying from the cafe roof ridge */
  stroke(c, [[491, 146], [491, 104]], "#2c2135", 3.4);
  poly(c, [[491, 104], [491, 124], [491 + (A.has("flag") ? 34 : 27), 114]], A.has("flag") ? "#37b6a2" : "#e5484d");
  disc(c, 491, 102, 3.4, "#ffd166");
  /* canal houses, left bank */
  const leftHouses = [[6, 168, 74, "#7a4460"], [82, 142, 66, "#93506a"], [150, 176, 60, "#6b4a7d"]];
  for (const [x, y, w, col] of leftHouses) {
    c.fillStyle = col; c.fillRect(x, y, w, 302 - y);
    poly(c, [[x - 4, y], [x + w + 4, y], [x + w / 2, y - 30]], "#3c2a52");
    litWindows(c, rnd, x + 10, y + 16, Math.floor(w / 20), 4, 20, 30, "#ffdf96", 0.18);
  }
  /* flower boxes under a left window */
  const petal = A.has("flowers") ? "#9b6bff" : "#ff5d73";
  c.fillStyle = "#4a3226"; c.fillRect(38, 292, 56, 9);
  for (let i = 0; i < 9; i++) {
    disc(c, 44 + i * 6.4, 288 - (i % 2) * 4, 4.6, petal);
    disc(c, 47 + i * 6.4, 293, 3.2, "#3f7d4e");
  }
  /* canal houses, right bank, with the cafe */
  const rightHouses = [[392, 160, 62, "#7d4a5e"], [456, 138, 70, "#8a5a6b"], [528, 172, 66, "#64456f"]];
  for (const [x, y, w, col] of rightHouses) {
    c.fillStyle = col; c.fillRect(x, y, w, 302 - y);
    poly(c, [[x - 4, y], [x + w + 4, y], [x + w / 2, y - 28]], "#37284c");
    litWindows(c, rnd, x + 10, y + 14, Math.floor(w / 20), 4, 20, 30, "#ffe3a0", 0.2);
  }
  const awn = A.has("awning") ? ["#2e8f86", "#e8f6f0"] : ["#d94f5c", "#fff1dd"];
  for (let i = 0; i < 6; i++) {
    poly(c, [[452 + i * 15, 262], [467 + i * 15, 262], [463 + i * 15, 282], [448 + i * 15, 282]], awn[i % 2]);
  }
  c.fillStyle = "#3a2a45"; c.fillRect(458, 282, 78, 20);
  personFigure(c, 478, 302, 0.72, "#2e6f8e", "#e8b34b");
  personFigure(c, 516, 302, 0.72, "#b84a6e", "#f4ead2");
  /* arched bridge with string lights */
  c.fillStyle = "#5d4066";
  c.beginPath(); c.moveTo(196, 302); c.quadraticCurveTo(300, 236, 404, 302);
  c.lineTo(404, 318); c.quadraticCurveTo(300, 258, 196, 318); c.closePath(); c.fill();
  stroke(c, [[196, 300], [248, 268], [300, 258], [352, 268], [404, 300]], "#ffd98a", 3);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = 206 + t * 188, y = 296 - Math.sin(t * Math.PI) * 34;
    glowOrb(c, x, y, 3.4, "#fff0b8", "rgba(255,205,110,0.5)");
  }
  personFigure(c, 262, 272, 0.66, "#38618c", "#d94f5c");
  if (!A.has("cat")) catFigure(c, 330, 264, 0.9, "#2e2438");
  /* water: sunset path, reflections, ripples */
  const wg = c.createLinearGradient(0, 302, 0, PH);
  wg.addColorStop(0, "#7a4a72"); wg.addColorStop(0.35, "#4a3a6e"); wg.addColorStop(1, "#241d42");
  c.fillStyle = wg; c.fillRect(0, 302, PW, PH - 302);
  const sg = c.createLinearGradient(0, 302, 0, PH);
  sg.addColorStop(0, "rgba(255,196,107,0.75)"); sg.addColorStop(1, "rgba(255,150,90,0.05)");
  c.fillStyle = sg;
  c.beginPath(); c.moveTo(272, 302); c.lineTo(328, 302); c.lineTo(356, PH); c.lineTo(244, PH); c.closePath(); c.fill();
  for (let i = 0; i < 130; i++) {
    const x = rnd() * PW, y = 308 + rnd() * 154, len = 8 + rnd() * 30;
    c.strokeStyle = rnd() > 0.55 ? "rgba(255,214,150,0.4)" : "rgba(190,200,255,0.28)";
    c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
  }
  for (const [x, col] of [[60, "#ffdf96"], [120, "#ffb3c2"], [470, "#ffdf96"], [540, "#b8e6ff"]]) {
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = col; c.globalAlpha = 0.32 - i * 0.035; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - 12 + rnd() * 8, 316 + i * 17); c.lineTo(x + 14 + rnd() * 8, 316 + i * 17); c.stroke();
    }
    c.globalAlpha = 1;
  }
  /* sailboat drifting home */
  const sailCol = A.has("sail") ? "#37b6a2" : "#e5484d";
  poly(c, [[104, 392], [196, 392], [178, 414], [122, 414]], "#4a2f3a");
  c.fillStyle = "#6b4436"; c.fillRect(104, 386, 92, 8);
  stroke(c, [[150, 388], [150, 300]], "#3a2a30", 4);
  poly(c, [[154, 304], [154, 384], [196, 384]], sailCol);
  poly(c, [[146, 314], [146, 384], [112, 384]], "#fff3dd");
  poly(c, [[150, 300], [150, 314], [168, 307]], "#ffd166");
  personFigure(c, 132, 388, 0.62, "#2e6f8e", "#f4ead2");
  blob(c, 150, 428, 58, 7, "rgba(255,180,120,0.28)");
  /* rowboat on the right */
  poly(c, [[438, 408], [528, 408], [510, 428], [456, 428]], "#3f5a52");
  c.fillStyle = "#5d7d6e"; c.fillRect(438, 402, 90, 8);
  personFigure(c, 482, 404, 0.66, "#c96a3b", "#38618c");
  stroke(c, [[492, 392], [528, 420]], "#8a6a45", 3.4);
  disc(c, 452, 396, 8, "#e8b34b"); disc(c, 514, 396, 8, "#d94f5c");
  lampPost(c, 44, 404, 62, true);
  lampPost(c, 556, 404, 62, !A.has("lamp"));
  blob(c, 44, 410, 30, 6, "rgba(255,214,150,0.3)");
  if (!A.has("lamp")) blob(c, 556, 410, 30, 6, "rgba(255,214,150,0.3)");
  /* foreground dock: planks, crates, barrels, a pair of ducks */
  c.fillStyle = "#3d2c33"; c.fillRect(0, 442, PW, 28);
  c.fillStyle = "#54404a";
  for (let x = 0; x < PW; x += 46) c.fillRect(x + 2, 444, 42, 9);
  c.fillStyle = "rgba(255,214,150,0.16)"; c.fillRect(0, 442, PW, 3);
  for (const [x, col] of [[18, "#7a5a3d"], [52, "#8a6a45"], [522, "#7a5a3d"]]) {
    c.fillStyle = col; rr(c, x, 414, 30, 30, 3); c.fill();
    stroke(c, [[x + 3, 417], [x + 27, 441]], "rgba(60,40,25,0.6)", 2.4);
    stroke(c, [[x + 27, 417], [x + 3, 441]], "rgba(60,40,25,0.6)", 2.4);
  }
  for (const x of [96, 468]) {
    blob(c, x, 430, 13, 16, "#6b4a5e");
    c.strokeStyle = "rgba(255,214,150,0.4)"; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(x, 430, 13, 16, 0, 0, Math.PI * 2); c.stroke();
    blob(c, x, 415, 10, 4, "#8a6a7d");
  }
  for (const [x, flip] of [[262, 1], [306, -1]]) {
    blob(c, x, 436, 15, 8, "#e8e2d4");
    disc(c, x + 13 * flip, 428, 6, "#e8e2d4");
    poly(c, [[x + 18 * flip, 428], [x + 27 * flip, 430], [x + 18 * flip, 433]], "#e8a33d");
    disc(c, x + 14 * flip, 427, 1.5, "#241a20");
    blob(c, x - 2 * flip, 433, 8, 5, "#c9bda6");
  }
  /* festoon lights strung between the rooftops */
  for (const [x1, y1, x2, y2] of [[80, 150, 196, 128], [404, 132, 528, 152]]) {
    c.strokeStyle = "rgba(44,33,53,0.8)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 30, x2, y2); c.stroke();
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2;
      const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + 30) + t * t * y2;
      glowOrb(c, x, y + 5, 3.2, ["#ffd166", "#ff8fab", "#7dc2ff"][i % 3], "rgba(255,220,150,0.4)");
    }
  }
  grainAndVignette(c, 7102);
}

/* ---- Scene two: a glowing mushroom forest under a kind moon ---- */
function mushroom(c, x, y, s, cap, spots) {
  poly(c, [[x - 9 * s, y], [x + 9 * s, y], [x + 6 * s, y - 34 * s], [x - 6 * s, y - 34 * s]], "#f0e2c8");
  c.fillStyle = cap;
  c.beginPath(); c.ellipse(x, y - 34 * s, 30 * s, 17 * s, 0, Math.PI, 0); c.fill();
  c.fillRect(x - 30 * s, y - 36 * s, 60 * s, 4 * s);
  for (let i = 0; i < spots; i++) {
    const a = -2.6 + i * (2.2 / Math.max(1, spots - 1 || 1));
    disc(c, x + Math.cos(a) * 19 * s, y - 34 * s + Math.sin(a) * 10 * s, 3.6 * s, "#fff6dd");
  }
  glowOrb(c, x, y - 30 * s, 10 * s, "rgba(255,240,190,0.0)", "rgba(140,255,205,0.16)");
}
function paintForest(c, A) {
  const rnd = seeded(4207);
  skyWash(c, [[0, "#101c3f"], [0.55, "#1d3a5f"], [1, "#2e6b63"]], 330);
  for (let i = 0; i < 140; i++) {
    c.globalAlpha = 0.35 + rnd() * 0.65;
    disc(c, rnd() * PW, rnd() * 210, rnd() * 1.7 + 0.5, "#fff6dd");
  }
  c.globalAlpha = 1;
  glowOrb(c, 506, 72, 30, "#fdf3cf", "rgba(255,240,190,0.5)");
  if (A.has("moon")) disc(c, 524, 62, 26, "#16264a");
  cloudBank(c, rnd, 30, "#2c4a72", 4, 0.85);
  /* three ridges of pines */
  const ridges = [[196, "#1c3d4a", 120], [248, "#17352f", 96], [306, "#12291f", 78]];
  for (const [base, tone, h] of ridges) {
    poly(c, [[0, base + 60], [0, base], [150, base - 34], [320, base - 8], [470, base - 40], [600, base - 6], [600, base + 60]], tone);
    for (let x = 6; x < PW; x += 26 + rnd() * 18) pineTree(c, x, base + 26 + rnd() * 22, h * (0.55 + rnd() * 0.5), tone, false);
  }
  /* waterfall into the pond */
  c.fillStyle = "#0f2c26"; c.fillRect(0, 336, PW, PH - 336);
  const pg = c.createLinearGradient(0, 372, 0, PH);
  pg.addColorStop(0, "#2e7d86"); pg.addColorStop(1, "#14384e");
  c.fillStyle = pg;
  c.beginPath(); c.ellipse(438, 444, 178, 34, 0, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 46; i++) {
    const x = 250 + rnd() * 340, y = 398 + rnd() * 58;
    c.strokeStyle = rnd() > 0.5 ? "rgba(190,255,230,0.4)" : "rgba(255,240,190,0.35)";
    c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12 + rnd() * 24, y); c.stroke();
  }
  c.fillStyle = "#9fd8e8";
  rr(c, 352, 238, 34, 150, 14); c.fill();
  c.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 6; i++) c.fillRect(356 + i * 5, 244, 2.4, 138);
  blob(c, 369, 392, 44, 12, "rgba(230,250,255,0.8)");
  blob(c, 340, 398, 26, 9, "rgba(230,250,255,0.55)");
  blob(c, 400, 398, 28, 9, "rgba(230,250,255,0.55)");
  poly(c, [[322, 388], [348, 300], [356, 388]], "#1d4536");
  poly(c, [[386, 388], [392, 296], [420, 388]], "#1d4536");
  /* giant mushrooms, the lamps of the forest */
  mushroom(c, 84, 356, 1.5, "#7d5ba6", 7);
  mushroom(c, 150, 392, 1.15, "#c94f6d", A.has("spots") ? 1 : 6);
  mushroom(c, 452, 356, 1.45, A.has("cap") ? "#2e9db4" : "#e8763a", 7);
  mushroom(c, 540, 398, 1.05, "#5ba66b", 5);
  mushroom(c, 238, 420, 0.8, "#b45ba6", 5);
  mushroom(c, 36, 430, 0.9, "#4a7db4", 5);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * PW, y = 352 + rnd() * 104;
    glowOrb(c, x, y, 2.6, "#eaffd0", "rgba(170,255,170,0.55)");
  }
  /* grass tufts and tiny flowers */
  for (let i = 0; i < 90; i++) {
    const x = rnd() * PW, y = 350 + rnd() * 112;
    stroke(c, [[x, y], [x - 3, y - 9 - rnd() * 7]], "#2e7d5b", 1.8);
    stroke(c, [[x, y], [x + 3, y - 8 - rnd() * 7]], "#37936b", 1.8);
    if (rnd() > 0.78) disc(c, x, y - 11, 2.6, ["#ffd166", "#ff8fab", "#c3a6ff"][i % 3]);
  }
  /* the deer, crowned with blossom */
  const dx = 268, dy = 398;
  blob(c, dx, dy - 44, 44, 24, "#a9744f");
  blob(c, dx - 6, dy - 50, 30, 17, "#bd8660");
  for (const lx of [-30, -14, 22, 36]) stroke(c, [[dx + lx, dy - 28], [dx + lx + (lx < 0 ? -4 : 4), dy]], "#8a5a3d", 6);
  stroke(c, [[dx + 36, dy - 56], [dx + 52, dy - 88]], "#a9744f", 13);
  blob(c, dx + 58, dy - 94, 15, 11, "#bd8660");
  blob(c, dx + 70, dy - 90, 7, 5.5, "#8a5a3d");
  disc(c, dx + 56, dy - 97, 2.6, "#241a20");
  blob(c, dx + 46, dy - 104, 8, 4.5, "#a9744f");
  c.strokeStyle = "#e8dcc2"; c.lineWidth = 3.4; c.lineCap = "round";
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(dx + 52 + s * 5, dy - 104);
    c.quadraticCurveTo(dx + 48 + s * 16, dy - 128, dx + 40 + s * 22, dy - 138); c.stroke();
    c.beginPath(); c.moveTo(dx + 47 + s * 13, dy - 122); c.lineTo(dx + 38 + s * 24, dy - 126); c.stroke();
  }
  if (!A.has("blossom")) {
    for (const [fx, fy, col] of [[34, -132, "#ff8fab"], [78, -136, "#ffd166"], [56, -146, "#c3a6ff"], [44, -118, "#ff8fab"], [70, -120, "#fff1f6"]])
      disc(c, dx + fx, dy + fy, 5, col);
  }
  for (let i = 0; i < 8; i++) disc(c, dx - 30 + rnd() * 62, dy - 58 + rnd() * 22, 3.4, "rgba(255,240,220,0.8)");
  /* owl in the hollow pine */
  pineTree(c, 118, 356, 230, "#14332a", false);
  blob(c, 118, 196, 17, 21, "#3a2a20");
  if (!A.has("owl")) {
    blob(c, 118, 198, 13, 16, "#8a6a4a");
    disc(c, 112, 190, 5.4, "#fff6dd"); disc(c, 124, 190, 5.4, "#fff6dd");
    disc(c, 112, 190, 2.4, "#241a20"); disc(c, 124, 190, 2.4, "#241a20");
    poly(c, [[114, 197], [122, 197], [118, 203]], "#e8a33d");
    poly(c, [[106, 180], [110, 170], [114, 180]], "#8a6a4a");
    poly(c, [[122, 180], [126, 170], [130, 180]], "#8a6a4a");
  }
  pineTree(c, 560, 352, 196, "#14332a", false);
  pineTree(c, 30, 348, 168, "#173a2e", false);
  /* fox crossing the path */
  if (!A.has("fox")) {
    const fx = 96, fy = 432;
    blob(c, fx, fy - 16, 27, 14, "#d9763a");
    poly(c, [[fx + 18, fy - 24], [fx + 38, fy - 16], [fx + 18, fy - 8]], "#d9763a");
    poly(c, [[fx + 20, fy - 26], [fx + 24, fy - 38], [fx + 30, fy - 26]], "#c9632f");
    disc(c, fx + 28, fy - 19, 2.2, "#241a20");
    c.strokeStyle = "#d9763a"; c.lineWidth = 10; c.lineCap = "round";
    c.beginPath(); c.moveTo(fx - 24, fy - 18); c.quadraticCurveTo(fx - 46, fy - 26, fx - 50, fy - 8); c.stroke();
    disc(c, fx - 50, fy - 8, 6, "#fff3dd");
    for (const lx of [-16, 14]) stroke(c, [[fx + lx, fy - 6], [fx + lx, fy + 8]], "#b85a2e", 5);
  }
  /* path lantern */
  stroke(c, [[196, 436], [196, 398]], "#3a2c22", 4);
  if (!A.has("lantern")) glowOrb(c, 196, 390, 10, "#ffe9a8", "rgba(255,205,110,0.6)");
  else disc(c, 196, 390, 10, "#5a6a7d");
  rr(c, 184, 378, 24, 26, 5); c.strokeStyle = "#2c2135"; c.lineWidth = 3; c.stroke();
  /* frog on a lily pad */
  blob(c, 452, 438, 30, 9, "#2e8f5b");
  blob(c, 498, 448, 22, 7, "#37936b");
  disc(c, 486, 442, 5, "#ff8fab");
  if (!A.has("frog")) {
    blob(c, 448, 428, 13, 10, "#57b84a");
    disc(c, 440, 418, 5, "#57b84a"); disc(c, 456, 418, 5, "#57b84a");
    disc(c, 440, 417, 2.4, "#ffffff"); disc(c, 456, 417, 2.4, "#ffffff");
    disc(c, 440, 417, 1.2, "#241a20"); disc(c, 456, 417, 1.2, "#241a20");
    blob(c, 448, 432, 8, 5, "#d8f3b0");
  }
  /* hanging vines frame the window, fireflies drift in trails */
  for (const vx of [18, 64, 536, 582]) {
    c.strokeStyle = "rgba(23,58,46,0.9)"; c.lineWidth = 3.4; c.lineCap = "round";
    c.beginPath(); c.moveTo(vx, -4);
    c.quadraticCurveTo(vx + 12, 60, vx - 4, 118 + (vx % 3) * 16); c.stroke();
    for (let i = 0; i < 6; i++)
      blob(c, vx + (i % 2 ? 8 : -8), 18 + i * 19, 8, 4.6, i % 2 ? "#1d5a40" : "#26704e");
  }
  for (let trail = 0; trail < 3; trail++) {
    for (let i = 0; i < 7; i++) {
      const x = 120 + trail * 170 + i * 17, y = 150 + trail * 44 + Math.sin(i * 1.2 + trail) * 13;
      glowOrb(c, x, y, 2.2, "#eaffd0", "rgba(170,255,170,0.5)");
    }
  }
  grainAndVignette(c, 4208, "rgba(4,16,24,0.4)");
}

/* ---- Scene three: a floating market in the first gold of morning ---- */
function palmTree(c, x, y, h, lean, nuts) {
  c.strokeStyle = "#7a5a3d"; c.lineWidth = 9; c.lineCap = "round";
  c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h); c.stroke();
  const tx = x + lean, ty = y - h;
  c.strokeStyle = "#2e8f5b"; c.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (0.05 + i * 0.13);
    c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + Math.cos(a) * 52, ty - Math.sin(a) * 40 - 12, tx + Math.cos(a) * 84, ty - Math.sin(a) * 26 + 26);
    c.stroke();
  }
  c.strokeStyle = "#57b84a"; c.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (0.12 + i * 0.15);
    c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + Math.cos(a) * 44, ty - Math.sin(a) * 34 - 8, tx + Math.cos(a) * 70, ty - Math.sin(a) * 20 + 22);
    c.stroke();
  }
  for (let i = 0; i < nuts; i++) disc(c, tx - 10 + i * 11, ty + 12 + (i % 2) * 6, 7, "#6b8f3d");
}
function fruitPile(c, x, y, colors, rnd) {
  for (let row = 0; row < 4; row++) {
    const n = 6 - row;
    for (let i = 0; i < n; i++)
      disc(c, x + (i - (n - 1) / 2) * 15 + (rnd() - 0.5) * 3, y - row * 11, 8.4, colors[(i + row) % colors.length]);
  }
}
function marketBoat(c, x, y, s, hull, canopy) {
  poly(c, [[x - 86 * s, y], [x + 86 * s, y], [x + 62 * s, y + 26 * s], [x - 62 * s, y + 26 * s]], hull);
  c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(x - 86 * s, y, 172 * s, 5 * s);
  if (canopy) {
    for (const px of [-52, 52]) stroke(c, [[x + px * s, y], [x + px * s, y - 58 * s]], "#6b4a2f", 4 * s);
    c.fillStyle = canopy;
    c.beginPath(); c.ellipse(x, y - 58 * s, 72 * s, 20 * s, 0, Math.PI, 0); c.fill();
    c.fillStyle = "rgba(255,255,255,0.3)";
    c.beginPath(); c.ellipse(x - 18 * s, y - 64 * s, 40 * s, 11 * s, -0.2, Math.PI, 0); c.fill();
  }
  blob(c, x, y + 38 * s, 78 * s, 7 * s, "rgba(255,220,160,0.3)");
}
function paintMarket(c, A) {
  const rnd = seeded(9317);
  skyWash(c, [[0, "#7ec8e3"], [0.5, "#bfe8d8"], [0.82, "#ffe3a3"], [1, "#ffc98a"]], 300);
  glowOrb(c, 96, 84, 30, "#fff7d6", "rgba(255,220,140,0.6)");
  cloudBank(c, rnd, 36, "#ffffff", 6, 0.95);
  cloudBank(c, rnd, 104, "#ffe9d2", 4, 0.7);
  birdFlock(c, 392, 62, 6, "#3d6b7d", 16);
  /* distant temple hill and stilt houses */
  poly(c, [[0, 300], [0, 252], [120, 206], [260, 244], [380, 210], [520, 248], [600, 226], [600, 300]], "#5d9c7d");
  poly(c, [[252, 216], [292, 216], [272, 168]], "#8a5a3d");
  poly(c, [[258, 190], [286, 190], [272, 152]], "#a9744f");
  disc(c, 272, 146, 5, "#e8b34b");
  const houses = [[18, 232, "#c96a4a"], [92, 218, "#4a8f86"], [452, 224, "#b85a7d"], [524, 238, "#5d7db4"]];
  for (const [x, y, col] of houses) {
    c.fillStyle = col; c.fillRect(x, y, 62, 52);
    poly(c, [[x - 7, y], [x + 69, y], [x + 31, y - 30]], "#6b4a2f");
    for (const px of [8, 50]) stroke(c, [[x + px, y + 52], [x + px, y + 84]], "#5d4030", 5);
    c.fillStyle = "#fff3dd"; rr(c, x + 10, y + 14, 16, 20, 3); c.fill();
    rr(c, x + 38, y + 14, 16, 20, 3); c.fill();
    c.fillStyle = "rgba(70,50,30,0.55)";
    c.fillRect(x + 17, y + 14, 2, 20); c.fillRect(x + 45, y + 14, 2, 20);
  }
  /* the left house window goes dark in the twin */
  if (A.has("window")) { c.fillStyle = "#2c3e50"; rr(c, 102, 232, 16, 20, 3); c.fill(); }
  palmTree(c, 196, 306, 168, -34, 4);
  palmTree(c, 560, 310, 188, -22, A.has("coconuts") ? 0 : 5);
  palmTree(c, 36, 312, 128, 26, 3);
  if (!A.has("parrot")) {
    const px = 516, py = 158;
    blob(c, px, py, 11, 17, "#2eb872");
    disc(c, px + 4, py - 18, 9, "#37c978");
    poly(c, [[px + 11, py - 20], [px + 22, py - 15], [px + 11, py - 11]], "#f2f2f2");
    disc(c, px + 6, py - 20, 2.2, "#241a20");
    blob(c, px - 3, py + 2, 7, 12, "#e5484d");
    poly(c, [[px - 6, py + 14], [px + 2, py + 14], [px - 8, py + 44]], "#2e8fbf");
    stroke(c, [[px - 14, py + 30], [px + 18, py + 24]], "#6b4a2f", 4);
  }
  /* river */
  const rg = c.createLinearGradient(0, 300, 0, PH);
  rg.addColorStop(0, "#7fc4b8"); rg.addColorStop(0.4, "#4a9db4"); rg.addColorStop(1, "#2e6b8f");
  c.fillStyle = rg; c.fillRect(0, 300, PW, PH - 300);
  for (let i = 0; i < 120; i++) {
    const x = rnd() * PW, y = 308 + rnd() * 154;
    c.strokeStyle = rnd() > 0.5 ? "rgba(255,244,200,0.45)" : "rgba(220,255,245,0.35)";
    c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + rnd() * 28, y); c.stroke();
  }
  for (let i = 0; i < 14; i++) {
    blob(c, rnd() * PW, 330 + rnd() * 128, 13 + rnd() * 12, 5, "rgba(46,143,91,0.75)");
    if (rnd() > 0.6) disc(c, rnd() * PW, 340 + rnd() * 110, 4.4, "#ff8fab");
  }
  /* umbrella boat, left */
  marketBoat(c, 150, 386, 1.06, "#8a4a3a", null);
  stroke(c, [[150, 386], [150, 292]], "#6b4a2f", 5);
  const umb = A.has("umbrella") ? ["#7d5ba6", "#e6dcff"] : ["#e5484d", "#fff1dd"];
  for (let i = 0; i < 8; i++) {
    const a1 = Math.PI + i * Math.PI / 8, a2 = Math.PI + (i + 1) * Math.PI / 8;
    poly(c, [[150, 292], [150 + Math.cos(a1) * 86, 292 + Math.sin(a1) * 40], [150 + Math.cos(a2) * 86, 292 + Math.sin(a2) * 40]], umb[i % 2]);
  }
  fruitPile(c, 104, 382, ["#ffb03a", "#ff8a3d", "#ffd166"], rnd);
  fruitPile(c, 196, 382, ["#7dc242", "#a8d84a", "#5da83d"], rnd);
  personFigure(c, 150, 388, 0.95, "#2e8f86", "#f4d35e");
  /* fruit boat, center, with its flag */
  marketBoat(c, 330, 404, 1.14, "#4a6b8a", "#e8a33d");
  stroke(c, [[330, 348], [330, 300]], "#6b4a2f", 4);
  poly(c, [[330, 300], [330, 320], [362, 310]], A.has("flag") ? "#37b6a2" : "#e5484d");
  const pileCols = A.has("fruit") ? ["#7d4a9e", "#9b6bff", "#5d3a7d"] : ["#ffb03a", "#ff7d3d", "#ffd166"];
  fruitPile(c, 272, 400, pileCols, rnd);
  fruitPile(c, 388, 400, ["#e5484d", "#ff7d8a", "#c93a54"], rnd);
  personFigure(c, 330, 406, 0.95, "#b84a6e", "#fff3dd");
  /* lantern boat, right */
  marketBoat(c, 500, 382, 0.98, "#6b5a8a", null);
  stroke(c, [[452, 382], [452, 312]], "#6b4a2f", 4);
  stroke(c, [[548, 382], [548, 312]], "#6b4a2f", 4);
  stroke(c, [[452, 312], [500, 330], [548, 312]], "#5d4030", 2.6);
  const lampCols = ["#ff8fab", "#ffd166", "#7dc2ff", "#a8e063", "#ff9d5c"];
  for (let i = 0; i < 5; i++) {
    const lx = 464 + i * 18, ly = 322 + Math.sin(i / 4 * Math.PI) * 7;
    if (i === 2 && A.has("lantern")) blob(c, lx, ly + 10, 9, 12, "#5a6a7d");
    else glowOrb(c, lx, ly + 10, 8, lampCols[i], "rgba(255,220,150,0.45)");
    blob(c, lx, ly + 10, 9, 12, i === 2 && A.has("lantern") ? "#5a6a7d" : lampCols[i]);
  }
  fruitPile(c, 468, 378, ["#ffd166", "#ffe89e", "#f2c94c"], rnd);
  fruitPile(c, 532, 378, ["#ff8fab", "#ffb3c2", "#e56b8a"], rnd);
  personFigure(c, 500, 384, 0.9, "#38618c", "#e8b34b");
  /* leaping fish */
  if (!A.has("fish")) {
    const fx = 448, fy = 438;
    c.save(); c.translate(fx, fy); c.rotate(-0.5);
    blob(c, 0, 0, 24, 10, "#b8e6f2");
    poly(c, [[-20, 0], [-36, -12], [-36, 12]], "#7dc2d8");
    disc(c, 14, -3, 2.6, "#241a20");
    poly(c, [[-2, -8], [8, -18], [12, -7]], "#7dc2d8");
    c.restore();
    for (let i = 0; i < 7; i++) disc(c, fx - 26 + rnd() * 52, fy + 16 + rnd() * 12, 2.6, "rgba(255,255,255,0.85)");
    blob(c, fx, fy + 26, 34, 6, "rgba(255,255,255,0.4)");
  }
  grainAndVignette(c, 9318, "rgba(60,40,20,0.22)");
}

/* ---- Scene four: the last train into a snowy mountain station ---- */
function paintStation(c, A) {
  const rnd = seeded(5519);
  skyWash(c, [[0, "#2c3e6e"], [0.5, "#5d7db4"], [0.85, "#c9a8c9"], [1, "#ffd9a8"]], 300);
  glowOrb(c, 528, 66, 24, "#fdf3cf", "rgba(255,240,190,0.45)");
  for (let i = 0; i < 70; i++) {
    c.globalAlpha = 0.3 + rnd() * 0.6;
    disc(c, rnd() * PW, rnd() * 130, 1.3, "#ffffff");
  }
  c.globalAlpha = 1;
  cloudBank(c, rnd, 44, "#8aa3cc", 4, 0.9);
  /* aurora ribbons */
  for (let band = 0; band < 3; band++) {
    c.strokeStyle = ["rgba(110,255,190,0.34)", "rgba(140,220,255,0.28)", "rgba(200,160,255,0.24)"][band];
    c.lineWidth = 15 - band * 3.4; c.lineCap = "round";
    c.beginPath();
    for (let x = 0; x <= PW; x += 24) {
      const y = 58 + band * 24 + Math.sin(x / 92 + band * 1.4) * 22;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }
  /* peaks with snow caps */
  const peaks = [[-40, 300, 190, 96], [120, 300, 250, 52], [300, 300, 220, 78], [440, 300, 260, 44]];
  for (const [x, base, w, top] of peaks) {
    poly(c, [[x, base], [x + w / 2, top], [x + w, base]], "#5d74a3");
    poly(c, [[x + w / 2, top], [x + w, base], [x + w * 0.62, base]], "#4a5f8a");
    poly(c, [[x + w * 0.36, top + (base - top) * 0.24], [x + w / 2, top], [x + w * 0.64, top + (base - top) * 0.24],
             [x + w * 0.56, top + (base - top) * 0.17], [x + w / 2, top + (base - top) * 0.27], [x + w * 0.44, top + (base - top) * 0.17]], "#f4f9ff");
  }
  poly(c, [[0, 330], [0, 292], [180, 272], [380, 292], [600, 276], [600, 330]], "#dfeaf6");
  for (let x = 8; x < PW; x += 30 + rnd() * 22) pineTree(c, x, 316 + rnd() * 14, 62 + rnd() * 44, "#2c5a4a", true);
  /* station house */
  c.fillStyle = "#8a5a44"; c.fillRect(66, 196, 168, 118);
  c.fillStyle = "#75503c";
  for (let i = 0; i < 6; i++) c.fillRect(66, 210 + i * 18, 168, 3);
  poly(c, [[52, 200], [248, 200], [150, 142]], "#5d4030");
  poly(c, [[52, 200], [248, 200], [150, 142]], "rgba(244,249,255,0.0)");
  c.strokeStyle = "#f4f9ff"; c.lineWidth = 7; c.lineCap = "round";
  c.beginPath(); c.moveTo(58, 196); c.lineTo(150, 144); c.lineTo(242, 196); c.stroke();
  disc(c, 150, 186, 19, "#fff6dd");
  c.strokeStyle = "#6b4a2f"; c.lineWidth = 2.6;
  c.beginPath(); c.arc(150, 186, 19, 0, Math.PI * 2); c.stroke();
  const hA = A.has("clock") ? 0.9 : -2.2, mA = A.has("clock") ? 2.8 : 0.2;
  stroke(c, [[150, 186], [150 + Math.cos(hA) * 10, 186 + Math.sin(hA) * 10]], "#4a3226", 3.2);
  stroke(c, [[150, 186], [150 + Math.cos(mA) * 14, 186 + Math.sin(mA) * 14]], "#4a3226", 2.4);
  for (const wx of [84, 196]) {
    glowOrb(c, wx + 13, 240, 12, "rgba(255,220,150,0.0)", "rgba(255,205,110,0.4)");
    c.fillStyle = "#ffd98a"; rr(c, wx, 226, 26, 30, 4); c.fill();
    c.fillStyle = "rgba(90,60,30,0.6)"; c.fillRect(wx + 12, 226, 2.4, 30); c.fillRect(wx, 239, 26, 2.4);
    blob(c, wx + 13, 224, 17, 5, "#f4f9ff");
  }
  c.fillStyle = "#4a6b52"; rr(c, 134, 244, 34, 70, 5); c.fill();
  disc(c, 160, 280, 3, "#e8b34b");
  if (!A.has("wreath")) {
    c.strokeStyle = "#2e7d4e"; c.lineWidth = 7;
    c.beginPath(); c.arc(151, 262, 11, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 6; i++) disc(c, 151 + Math.cos(i * 1.05) * 11, 262 + Math.sin(i * 1.05) * 11, 2.6, "#e5484d");
    poly(c, [[151, 274], [143, 284], [159, 284]], "#e5484d");
  }
  c.fillStyle = "#3a2c22"; rr(c, 92, 206, 116, 18, 5); c.fill();
  c.fillStyle = "#ffe9b8"; c.font = "bold 12px Georgia, serif"; c.textAlign = "center";
  c.fillText("PINEWOOD STATION", 150, 219);
  /* chimney smoke rings */
  c.fillStyle = "#6b4a3d"; c.fillRect(206, 158, 18, 34);
  blob(c, 215, 156, 13, 5, "#f4f9ff");
  if (!A.has("smoke")) {
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = "rgba(255,255,255," + (0.85 - i * 0.16) + ")";
      c.lineWidth = 4.4;
      c.beginPath(); c.ellipse(220 + i * 13, 140 - i * 17, 10 + i * 4.4, 7 + i * 3, 0, 0, Math.PI * 2); c.stroke();
    }
  }
  /* platform, tracks, luggage */
  c.fillStyle = "#e9f1f9"; c.fillRect(0, 314, PW, PH - 314);
  c.fillStyle = "#c9d9ea"; c.fillRect(0, 314, PW, 10);
  for (let i = 0; i < 60; i++) blob(c, rnd() * PW, 330 + rnd() * 130, 16 + rnd() * 26, 4.4, "rgba(190,212,235,0.5)");
  c.fillStyle = "#8a97a8"; c.fillRect(0, 404, PW, 5); c.fillRect(0, 424, PW, 5);
  for (let x = 6; x < PW; x += 30) { c.fillStyle = "#6b5a4a"; c.fillRect(x, 400, 17, 34); }
  const caseCol = A.has("suitcase") ? "#2e9db4" : "#d94f5c";
  c.fillStyle = caseCol; rr(c, 188, 388, 46, 32, 6); c.fill();
  c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(188, 400, 46, 5);
  stroke(c, [[202, 388], [202, 378], [220, 378], [220, 388]], "#4a3226", 3.4);
  c.fillStyle = "#38618c"; rr(c, 240, 396, 36, 24, 5); c.fill();
  personFigure(c, 120, 384, 1.0, "#b84a6e", "#f4ead2");
  personFigure(c, 164, 386, 0.92, "#2e6f8e", "#e8b34b");
  lampPost(c, 36, 398, 74, true);
  lampPost(c, 576, 398, 74, true);
  /* signal post */
  stroke(c, [[556, 356], [556, 252]], "#3a3f4a", 5);
  c.fillStyle = "#2c313c"; rr(c, 542, 236, 28, 52, 7); c.fill();
  disc(c, 556, 250, 8, A.has("signal") ? "#4a2c30" : "#ff5d5d");
  disc(c, 556, 272, 8, A.has("signal") ? "#57e389" : "#2c4a38");
  if (!A.has("signal")) glowOrb(c, 556, 250, 8, "rgba(255,120,120,0.0)", "rgba(255,90,90,0.5)");
  else glowOrb(c, 556, 272, 8, "rgba(120,255,170,0.0)", "rgba(90,255,150,0.5)");
  /* the little train */
  const carCol = A.has("train") ? "#2e8f86" : "#c93a4a";
  for (let car = 0; car < 2; car++) {
    const x = 300 + car * 118;
    c.fillStyle = carCol; rr(c, x, 322, 108, 62, 10); c.fill();
    c.fillStyle = "#f4f9ff"; rr(c, x - 3, 314, 114, 13, 6); c.fill();
    for (let i = 0; i < 3; i++) {
      c.fillStyle = "#ffe9b8"; rr(c, x + 12 + i * 34, 334, 24, 26, 5); c.fill();
      blob(c, x + 24 + i * 34, 352, 7, 8, ["#38618c", "#b84a6e", "#2e8f5b"][(i + car) % 3]);
      disc(c, x + 24 + i * 34, 342, 5.4, "#f2c49b");
    }
    disc(c, x + 24, 396, 13, "#2c313c"); disc(c, x + 84, 396, 13, "#2c313c");
    disc(c, x + 24, 396, 5, "#aebdd0"); disc(c, x + 84, 396, 5, "#aebdd0");
  }
  c.fillStyle = "#37404e"; rr(c, 516, 330, 62, 54, 9); c.fill();
  c.fillStyle = "#f4f9ff"; rr(c, 512, 322, 70, 12, 6); c.fill();
  c.fillStyle = "#ffe9b8"; rr(c, 528, 340, 26, 24, 5); c.fill();
  glowOrb(c, 580, 372, 7, "#fff3c4", "rgba(255,220,140,0.65)");
  disc(c, 532, 396, 14, "#2c313c"); disc(c, 564, 396, 11, "#2c313c");
  for (let i = 0; i < 5; i++)
    blob(c, 540 + i * 16, 308 - i * 13, 12 + i * 4.4, 8 + i * 2.6, "rgba(255,255,255," + (0.9 - i * 0.14) + ")");
  /* decorated pine and snowman */
  pineTree(c, 84, 452, 168, "#24503e", true);
  const baubles = ["#e5484d", "#ffd166", "#7dc2ff", "#ff8fab", "#a8e063"];
  for (let i = 0; i < 16; i++) {
    const t = rnd(), y = 452 - 24 - t * 118, spread = 44 * (1 - t * 0.72);
    disc(c, 84 + (rnd() - 0.5) * 2 * spread, y, 4, baubles[i % 5]);
  }
  if (!A.has("star")) {
    c.fillStyle = "#ffd166"; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14;
      const x = 84 + Math.cos(a) * r, y = 282 + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.fill();
    glowOrb(c, 84, 282, 9, "rgba(255,220,140,0.0)", "rgba(255,205,110,0.55)");
  }
  const sx = 500, sy = 452;
  blob(c, sx, sy - 18, 30, 24, "#ffffff");
  blob(c, sx, sy - 52, 21, 18, "#ffffff");
  disc(c, sx, sy - 80, 15, "#ffffff");
  disc(c, sx - 5, sy - 84, 2.2, "#241a20"); disc(c, sx + 5, sy - 84, 2.2, "#241a20");
  poly(c, [[sx, sy - 80], [sx + 20, sy - 76], [sx, sy - 74]], "#e8763a");
  blob(c, sx, sy - 66, 16, 6, A.has("scarf") ? "#2e9db4" : "#e5484d");
  c.fillStyle = A.has("scarf") ? "#2e9db4" : "#e5484d";
  rr(c, sx + 8, sy - 64, 10, 26, 4); c.fill();
  c.fillStyle = "#2c313c"; c.fillRect(sx - 13, sy - 100, 26, 5); c.fillRect(sx - 9, sy - 116, 18, 17);
  stroke(c, [[sx - 18, sy - 54], [sx - 42, sy - 72]], "#6b4a2f", 4);
  stroke(c, [[sx + 18, sy - 54], [sx + 40, sy - 66]], "#6b4a2f", 4);
  disc(c, sx, sy - 48, 2.8, "#2c313c"); disc(c, sx, sy - 36, 2.8, "#2c313c");
  /* falling snow */
  for (let i = 0; i < 170; i++) {
    c.globalAlpha = 0.35 + rnd() * 0.65;
    disc(c, rnd() * PW, rnd() * PH, 1 + rnd() * 2.4, "#ffffff");
  }
  c.globalAlpha = 1;
  grainAndVignette(c, 5520, "rgba(16,24,54,0.3)");
}

/* catalogue: name, subtitle, painter, and the eight altered details */
const SCENES = [
  { name: "Canal at Dusk", sub: "Lamps, a sailboat, and one cat on the bridge", paint: paintCanal, diffs: [
    { id: "birds", x: 96, y: 72, r: 34 }, { id: "clock", x: 300, y: 122, r: 26 },
    { id: "flag", x: 506, y: 114, r: 26 }, { id: "flowers", x: 66, y: 290, r: 30 },
    { id: "cat", x: 330, y: 252, r: 28 }, { id: "awning", x: 496, y: 272, r: 34 },
    { id: "sail", x: 174, y: 344, r: 36 }, { id: "lamp", x: 556, y: 334, r: 28 } ] },
  { name: "Mushroom Forest", sub: "Fireflies, a deer, and a very awake owl", paint: paintForest, diffs: [
    { id: "moon", x: 506, y: 72, r: 34 }, { id: "owl", x: 118, y: 192, r: 28 },
    { id: "blossom", x: 326, y: 266, r: 34 }, { id: "spots", x: 150, y: 352, r: 36 },
    { id: "cap", x: 452, y: 316, r: 40 }, { id: "lantern", x: 196, y: 390, r: 26 },
    { id: "fox", x: 92, y: 418, r: 38 }, { id: "frog", x: 448, y: 424, r: 28 } ] },
  { name: "Floating Market", sub: "Fruit boats under a tropical morning", paint: paintMarket, diffs: [
    { id: "coconuts", x: 538, y: 134, r: 30 }, { id: "parrot", x: 516, y: 152, r: 30 },
    { id: "window", x: 110, y: 242, r: 24 }, { id: "umbrella", x: 150, y: 268, r: 44 },
    { id: "flag", x: 346, y: 310, r: 26 }, { id: "fruit", x: 272, y: 378, r: 36 },
    { id: "lantern", x: 500, y: 339, r: 26 }, { id: "fish", x: 448, y: 438, r: 34 } ] },
  { name: "Pinewood Station", sub: "The last train, first snow, one snowman", paint: paintStation, diffs: [
    { id: "star", x: 84, y: 282, r: 28 }, { id: "clock", x: 150, y: 186, r: 28 },
    { id: "smoke", x: 238, y: 118, r: 38 }, { id: "wreath", x: 151, y: 262, r: 26 },
    { id: "signal", x: 556, y: 261, r: 30 }, { id: "train", x: 354, y: 353, r: 46 },
    { id: "suitcase", x: 211, y: 404, r: 32 }, { id: "scarf", x: 500, y: 386, r: 30 } ] },
];
window.TwinArt = { PW, PH, SCENES };
