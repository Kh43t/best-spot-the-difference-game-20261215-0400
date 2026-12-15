"use strict";
/* Twin Postcards scene painters.
   Every postcard is drawn from scratch on canvas: layered skies, land,
   water, buildings, plants, animals and tiny people. Each painter takes
   an "alt" set naming the differences that are switched on for the
   right-hand twin, so the two pictures differ only where the level
   definition says they do. Panel space is 580 x 500. */

const PANEL_W = 580;
const PANEL_H = 500;

/* Deterministic scatter so both twins share the same stars and petals. */
function seeded(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function skyWash(c, top, mid, low, horizon) {
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fillRect(0, 0, PANEL_W, horizon + 2);
}

function glowDisc(c, x, y, r, core, halo) {
  const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 3.1);
  g.addColorStop(0, halo);
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r * 3.1, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = core;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function cloudPuff(c, x, y, scale, tint) {
  c.fillStyle = tint;
  const blobs = [[0, 0, 30], [26, 4, 22], [-27, 5, 21], [8, -11, 20], [-12, -8, 16]];
  c.beginPath();
  for (const [dx, dy, r] of blobs) {
    c.moveTo(x + (dx + r) * scale, y + dy * scale);
    c.arc(x + dx * scale, y + dy * scale, r * scale, 0, Math.PI * 2);
  }
  c.fill();
}

function gullMark(c, x, y, size, tint) {
  c.strokeStyle = tint;
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - size, y);
  c.quadraticCurveTo(x - size * 0.4, y - size * 0.75, x, y);
  c.quadraticCurveTo(x + size * 0.4, y - size * 0.75, x + size, y);
  c.stroke();
}

function ridgeLine(c, points, tint) {
  c.fillStyle = tint;
  c.beginPath();
  c.moveTo(-4, PANEL_H + 4);
  for (const [x, y] of points) c.lineTo(x, y);
  c.lineTo(PANEL_W + 4, PANEL_H + 4);
  c.closePath();
  c.fill();
}

function pineTree(c, x, groundY, h, dark, light, snow) {
  c.fillStyle = "#5a3d26";
  c.fillRect(x - 3, groundY - h * 0.14, 6, h * 0.14);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const w = h * (0.52 - i * 0.1);
    const baseY = groundY - h * 0.1 - i * h * 0.21;
    const tipY = baseY - h * 0.3;
    c.fillStyle = i % 2 ? light : dark;
    c.beginPath();
    c.moveTo(x - w / 2, baseY);
    c.lineTo(x, tipY);
    c.lineTo(x + w / 2, baseY);
    c.closePath();
    c.fill();
    if (snow) {
      c.fillStyle = "rgba(255,255,255,0.85)";
      c.beginPath();
      c.moveTo(x - w * 0.2, baseY - h * 0.17);
      c.lineTo(x, tipY);
      c.lineTo(x + w * 0.2, baseY - h * 0.17);
      c.quadraticCurveTo(x, baseY - h * 0.11, x - w * 0.2, baseY - h * 0.17);
      c.fill();
    }
  }
}

function roundTree(c, x, groundY, h, dark, light, fruit) {
  c.strokeStyle = "#5a3d26";
  c.lineWidth = 7;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, groundY);
  c.quadraticCurveTo(x + 3, groundY - h * 0.4, x - 2, groundY - h * 0.58);
  c.stroke();
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(x, groundY - h * 0.42);
  c.lineTo(x - h * 0.24, groundY - h * 0.66);
  c.moveTo(x + 1, groundY - h * 0.48);
  c.lineTo(x + h * 0.26, groundY - h * 0.7);
  c.stroke();
  const blobs = [[0, -0.78, 0.34], [-0.26, -0.66, 0.25], [0.27, -0.67, 0.26], [0.05, -0.95, 0.24]];
  for (let i = 0; i < blobs.length; i++) {
    const [dx, dy, r] = blobs[i];
    c.fillStyle = i % 2 ? light : dark;
    c.beginPath();
    c.arc(x + dx * h, groundY + dy * h, r * h, 0, Math.PI * 2);
    c.fill();
  }
  if (fruit) {
    c.fillStyle = fruit;
    const rand = seeded(Math.round(x * 7 + h));
    for (let i = 0; i < 12; i++) {
      const a = rand() * Math.PI * 2;
      const d = rand() * h * 0.3;
      c.beginPath();
      c.arc(x + Math.cos(a) * d, groundY - h * 0.76 + Math.sin(a) * d * 0.8, 3.4, 0, Math.PI * 2);
      c.fill();
    }
  }
}

function cottage(c, x, groundY, w, h, wall, roof, litWindow) {
  c.fillStyle = wall;
  c.fillRect(x, groundY - h, w, h);
  c.fillStyle = roof;
  c.beginPath();
  c.moveTo(x - 7, groundY - h);
  c.lineTo(x + w / 2, groundY - h - w * 0.42);
  c.lineTo(x + w + 7, groundY - h);
  c.closePath();
  c.fill();
  c.fillStyle = "rgba(0,0,0,0.16)";
  c.fillRect(x + w - 9, groundY - h, 9, h);
  c.fillStyle = "#4a3220";
  c.fillRect(x + w * 0.42, groundY - h * 0.52, w * 0.18, h * 0.52);
  c.fillStyle = litWindow ? "#ffd166" : "#33566b";
  c.fillRect(x + w * 0.12, groundY - h * 0.78, w * 0.2, h * 0.26);
  c.fillRect(x + w * 0.68, groundY - h * 0.78, w * 0.2, h * 0.26);
  c.strokeStyle = "rgba(58,38,22,0.8)";
  c.lineWidth = 2;
  c.strokeRect(x + w * 0.12, groundY - h * 0.78, w * 0.2, h * 0.26);
  c.strokeRect(x + w * 0.68, groundY - h * 0.78, w * 0.2, h * 0.26);
}

function tinyPerson(c, x, groundY, h, coat, hat) {
  c.strokeStyle = "#2e2438";
  c.lineWidth = 3.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, groundY - h * 0.42);
  c.lineTo(x - h * 0.16, groundY);
  c.moveTo(x, groundY - h * 0.42);
  c.lineTo(x + h * 0.17, groundY);
  c.stroke();
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(x - h * 0.2, groundY - h * 0.4);
  c.lineTo(x - h * 0.13, groundY - h * 0.78);
  c.lineTo(x + h * 0.13, groundY - h * 0.78);
  c.lineTo(x + h * 0.2, groundY - h * 0.4);
  c.closePath();
  c.fill();
  c.fillStyle = "#f2c49b";
  c.beginPath();
  c.arc(x, groundY - h * 0.88, h * 0.13, 0, Math.PI * 2);
  c.fill();
  if (hat) {
    c.fillStyle = hat;
    c.beginPath();
    c.arc(x, groundY - h * 0.93, h * 0.15, Math.PI, 0);
    c.fill();
    c.fillRect(x - h * 0.2, groundY - h * 0.95, h * 0.4, 3);
  }
}

function hangingLantern(c, x, y, r, tint, lit) {
  c.strokeStyle = "rgba(30,22,40,0.75)";
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(x, y - r - 9);
  c.lineTo(x, y - r);
  c.stroke();
  if (lit) glowDisc(c, x, y, r * 0.55, "rgba(255,214,120,0.0)", "rgba(255,190,90,0.35)");
  c.fillStyle = tint;
  c.beginPath();
  c.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(90,40,20,0.45)";
  c.lineWidth = 1.2;
  for (const f of [-0.45, 0, 0.45]) {
    c.beginPath();
    c.ellipse(x, y, Math.max(1.5, r * 0.82 * Math.abs(f) + (f === 0 ? 1.5 : 0)), r, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = "#7a4a21";
  c.fillRect(x - r * 0.4, y - r - 3, r * 0.8, 4);
  c.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 4);
}

function lanternString(c, x1, y1, x2, y2, sag, count, palette, lit) {
  c.strokeStyle = "rgba(26,20,38,0.8)";
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  c.stroke();
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    hangingLantern(c, x, y + 15, 10, palette[i % palette.length], lit);
  }
}

function starField(c, seed, count, maxY, tint) {
  const rand = seeded(seed);
  c.fillStyle = tint;
  for (let i = 0; i < count; i++) {
    const x = rand() * PANEL_W;
    const y = rand() * maxY;
    const r = 0.8 + rand() * 1.7;
    c.globalAlpha = 0.35 + rand() * 0.65;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

function flowerSpeckle(c, seed, y0, y1, count, palette) {
  const rand = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = 8 + rand() * (PANEL_W - 16);
    const y = y0 + rand() * (y1 - y0);
    c.fillStyle = palette[i % palette.length];
    c.beginPath();
    c.arc(x, y, 2 + rand() * 2.2, 0, Math.PI * 2);
    c.fill();
  }
}

function waterShimmer(c, seed, y0, y1, tint, count) {
  const rand = seeded(seed);
  c.strokeStyle = tint;
  c.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const x = rand() * PANEL_W;
    const y = y0 + rand() * (y1 - y0);
    const len = 12 + rand() * 34;
    c.globalAlpha = 0.14 + rand() * 0.3;
    c.lineWidth = 2 + rand() * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len, y);
    c.stroke();
  }
  c.globalAlpha = 1;
}

/* ---- Level 1: a harbour waking up under a peach dawn ---- */
function paintHarbor(c, alt) {
  skyWash(c, "#7fb2e5", "#f6c48b", "#ffe3b3", 318);
  glowDisc(c, 452, 96, 34, "#fff3c4", "rgba(255,205,110,0.55)");
  cloudPuff(c, 108, 66, 1.05, "rgba(255,244,230,0.92)");
  cloudPuff(c, 300, 44, 0.8, "rgba(255,238,224,0.85)");
  cloudPuff(c, 512, 168, 0.72, "rgba(255,232,214,0.8)");
  gullMark(c, 196, 108, 13, "#3d4a63");
  gullMark(c, 238, 132, 10, "#3d4a63");
  gullMark(c, 356, 82, 11, "#3d4a63");
  if (!alt.has("gull")) gullMark(c, 150, 148, 12, "#3d4a63");
  ridgeLine(c, [[-4, 300], [90, 238], [190, 282], [300, 226], [420, 276], [520, 240], [584, 292]], "#8d7bb8");
  ridgeLine(c, [[-4, 322], [120, 272], [260, 310], [400, 268], [584, 316]], "#5f6fa8");

  /* Lighthouse on its grassy point, left. */
  c.fillStyle = "#4e7d5a";
  c.beginPath();
  c.moveTo(-4, 356);
  c.quadraticCurveTo(70, 300, 150, 330);
  c.quadraticCurveTo(190, 344, 196, 356);
  c.lineTo(-4, 356);
  c.fill();
  const stripe = alt.has("stripe") ? "#2a9d8f" : "#e4572e";
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i % 2 ? "#fdf6e9" : stripe;
    const wTop = 30 - i * 2.4;
    const wBot = 32.4 - i * 2.4;
    const yTop = 322 - (i + 1) * 27;
    c.beginPath();
    c.moveTo(74 - wBot / 2, yTop + 27);
    c.lineTo(74 - wTop / 2, yTop);
    c.lineTo(74 + wTop / 2, yTop);
    c.lineTo(74 + wBot / 2, yTop + 27);
    c.closePath();
    c.fill();
  }
  c.fillStyle = "#33415c";
  c.fillRect(58, 196, 32, 20);
  c.fillStyle = "#ffd166";
  c.fillRect(64, 200, 20, 12);
  c.fillStyle = "#22304a";
  c.beginPath();
  c.moveTo(54, 197);
  c.lineTo(74, 178);
  c.lineTo(94, 197);
  c.closePath();
  c.fill();
  c.fillStyle = alt.has("flag") ? "#2a9d8f" : "#e63946";
  c.beginPath();
  c.moveTo(74, 178);
  c.lineTo(98, 184);
  c.lineTo(74, 191);
  c.closePath();
  c.fill();
  pineTree(c, 128, 344, 74, "#2f5d46", "#3d7a58", false);
  pineTree(c, 30, 352, 58, "#2f5d46", "#3d7a58", false);

  /* Harbour cottages along the quay. */
  cottage(c, 196, 352, 62, 54, "#f7dcc4", "#b5542d", false);
  cottage(c, 266, 352, 56, 64, "#f3e9d2", "#7a4a63", alt.has("window"));
  cottage(c, 330, 352, 66, 50, "#d9e6dd", "#33566b", true);
  cottage(c, 404, 352, 54, 60, "#f6cfc0", "#8c4a2f", false);
  cottage(c, 466, 352, 70, 52, "#efe3c8", "#5d6e8c", true);
  lanternString(c, 196, 282, 536, 278, 30, 7, ["#e63946", "#f4a261", "#ffd166", "#2a9d8f"], false);
  roundTree(c, 556, 354, 86, "#3d7a58", "#57a773", "#e4572e");

  /* Water, reflections and boats. */
  const sea = c.createLinearGradient(0, 352, 0, 500);
  sea.addColorStop(0, "#f2b880");
  sea.addColorStop(0.25, "#5e8fb8");
  sea.addColorStop(1, "#2c5f7c");
  c.fillStyle = sea;
  c.fillRect(0, 352, PANEL_W, 148);
  waterShimmer(c, 41, 360, 492, "#ffe9c4", 46);
  waterShimmer(c, 97, 366, 494, "#bfe3f2", 34);
  c.fillStyle = "rgba(255,209,102,0.5)";
  for (let i = 0; i < 7; i++) c.fillRect(428 + (i % 3) * 14 - i * 2, 362 + i * 17, 44 - i * 3, 4);

  /* Big sailboat centre-left; sail tint is one difference. */
  c.strokeStyle = "#4a3220";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(238, 448);
  c.lineTo(238, 352);
  c.stroke();
  c.fillStyle = alt.has("sail") ? "#2a9d8f" : "#fdf6e9";
  c.beginPath();
  c.moveTo(244, 358);
  c.quadraticCurveTo(292, 398, 286, 442);
  c.lineTo(244, 442);
  c.closePath();
  c.fill();
  c.fillStyle = alt.has("sail") ? "#fdf6e9" : "#f4a261";
  c.beginPath();
  c.moveTo(232, 368);
  c.quadraticCurveTo(196, 404, 198, 442);
  c.lineTo(232, 442);
  c.closePath();
  c.fill();
  c.fillStyle = "#8c4a2f";
  c.beginPath();
  c.moveTo(188, 446);
  c.lineTo(296, 446);
  c.lineTo(276, 470);
  c.lineTo(208, 470);
  c.closePath();
  c.fill();
  c.fillStyle = "#ffd166";
  c.fillRect(188, 446, 108, 5);

  /* Little rowing boat with a fisher, right. */
  c.fillStyle = "#33566b";
  c.beginPath();
  c.moveTo(408, 452);
  c.lineTo(496, 452);
  c.lineTo(478, 472);
  c.lineTo(424, 472);
  c.closePath();
  c.fill();
  tinyPerson(c, 452, 452, 44, "#e63946", "#ffd166");
  c.strokeStyle = "#4a3220";
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(458, 424);
  c.lineTo(510, 398);
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.75)";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(510, 398);
  c.lineTo(510, 448);
  c.stroke();

  /* Dock planks, crates, a cat and a buoy. */
  c.fillStyle = "#7a5230";
  c.fillRect(0, 462, 168, 12);
  for (let x = 8; x < 168; x += 24) c.fillRect(x, 462, 3, 38);
  c.fillStyle = "#a9713f";
  c.fillRect(18, 428, 34, 34);
  c.fillRect(56, 436, 28, 26);
  c.strokeStyle = "#6e4525";
  c.lineWidth = 2;
  c.strokeRect(18, 428, 34, 34);
  c.strokeRect(56, 436, 28, 26);
  if (!alt.has("cat")) {
    c.fillStyle = "#2e2438";
    c.beginPath();
    c.ellipse(118, 452, 15, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(132, 443, 7.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(127, 438);
    c.lineTo(128, 430);
    c.lineTo(133, 436);
    c.moveTo(134, 436);
    c.lineTo(138, 430);
    c.lineTo(138, 439);
    c.fill();
    c.strokeStyle = "#2e2438";
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(104, 450);
    c.quadraticCurveTo(92, 438, 96, 426);
    c.stroke();
  }
  if (!alt.has("buoy")) {
    c.fillStyle = "#e63946";
    c.beginPath();
    c.moveTo(348, 486);
    c.lineTo(362, 458);
    c.lineTo(376, 486);
    c.closePath();
    c.fill();
    c.fillStyle = "#fdf6e9";
    c.fillRect(354, 470, 16, 6);
  }
  tinyPerson(c, 150, 462, 40, "#2a9d8f", "#f4a261");
}

/* ---- Level 2: lanterns and stalls at a night market ---- */
function paintNightMarket(c, alt) {
  skyWash(c, "#141b3d", "#2c2a5e", "#57407c", 300);
  starField(c, 7, 110, 240, "#ffeecf");
  if (alt.has("moon")) {
    glowDisc(c, 486, 78, 30, "#fdf3d8", "rgba(253,230,170,0.4)");
    c.fillStyle = "rgba(220,200,160,0.55)";
    c.beginPath();
    c.arc(476, 70, 6, 0, Math.PI * 2);
    c.arc(496, 88, 4.5, 0, Math.PI * 2);
    c.fill();
  } else {
    glowDisc(c, 486, 78, 30, "#fdf3d8", "rgba(253,230,170,0.4)");
    c.fillStyle = "#232257";
    c.beginPath();
    c.arc(504, 68, 27, 0, Math.PI * 2);
    c.fill();
  }
  cloudPuff(c, 120, 70, 0.9, "rgba(70,66,130,0.75)");
  cloudPuff(c, 320, 48, 0.7, "rgba(70,66,130,0.65)");

  /* Rooftops behind the stalls. */
  ridgeLine(c, [[-4, 268], [70, 214], [150, 252], [240, 206], [340, 250], [440, 212], [584, 262]], "#1d1c42");
  const roofHouses = [[26, 292, 74, 62], [112, 292, 64, 78], [330, 292, 70, 70], [414, 292, 62, 58], [488, 292, 76, 74]];
  for (const [x, gy, w, h] of roofHouses) {
    c.fillStyle = "#2c2a55";
    c.fillRect(x, gy - h, w, h);
    c.fillStyle = "#171638";
    c.beginPath();
    c.moveTo(x - 6, gy - h);
    c.lineTo(x + w / 2, gy - h - 24);
    c.lineTo(x + w + 6, gy - h);
    c.closePath();
    c.fill();
    c.fillStyle = "#ffd166";
    c.fillRect(x + 12, gy - h + 16, 13, 16);
    c.fillRect(x + w - 25, gy - h + 16, 13, 16);
    c.fillRect(x + w / 2 - 7, gy - 34, 14, 34);
  }
  c.fillStyle = "#2c2a55";
  c.fillRect(186, 228, 36, 64);
  c.fillStyle = "#171638";
  c.beginPath();
  c.moveTo(180, 230);
  c.lineTo(204, 208);
  c.lineTo(228, 230);
  c.closePath();
  c.fill();
  if (!alt.has("window")) {
    c.fillStyle = "#ffd166";
    c.fillRect(196, 238, 16, 20);
    c.strokeStyle = "#171638";
    c.lineWidth = 2;
    c.strokeRect(196, 238, 16, 20);
  }

  lanternString(c, 8, 128, 286, 108, 44, 6, ["#e63946", "#ffd166", "#f4a261", "#ef476f"], true);
  lanternString(c, 286, 108, 572, 132, 44, 6, ["#ffd166", "#2a9d8f", "#e63946", "#f4a261"], true);
  lanternString(c, 60, 196, 520, 188, 36, 7, ["#ef476f", "#ffd166", "#e63946", "#f4a261"], true);
  if (alt.has("lantern")) hangingLantern(c, 290, 168, 15, "#2a9d8f", true);
  else hangingLantern(c, 290, 168, 15, "#e63946", true);

  /* Market ground. */
  c.fillStyle = "#241f45";
  c.fillRect(0, 430, PANEL_W, 70);
  c.fillStyle = "#322a5c";
  c.fillRect(0, 430, PANEL_W, 8);
  flowerSpeckle(c, 55, 446, 494, 26, ["#57407c", "#6d5596", "#46356e"]);

  /* Three stalls with striped awnings and goods. */
  function stall(x, awnA, awnB, goods, signTint, signMark) {
    c.fillStyle = "#4a3220";
    c.fillRect(x, 356, 8, 82);
    c.fillRect(x + 132, 356, 8, 82);
    c.fillStyle = "#6e4525";
    c.fillRect(x - 4, 404, 148, 34);
    c.fillStyle = "#8a5a33";
    c.fillRect(x - 4, 404, 148, 7);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? awnB : awnA;
      c.beginPath();
      c.moveTo(x - 12 + i * 23, 356);
      c.lineTo(x + 58, 318);
      c.lineTo(x + 11 + i * 23, 356);
      c.closePath();
      c.fill();
    }
    c.fillStyle = signTint;
    c.fillRect(x + 44, 360, 52, 26);
    c.fillStyle = "#fff7e0";
    c.font = "bold 19px Georgia, serif";
    c.textAlign = "center";
    c.fillText(signMark, x + 70, 380);
    const rand = seeded(x * 3 + 11);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = goods[i % goods.length];
      c.beginPath();
      c.arc(x + 12 + (i % 8) * 16 + rand() * 4, 398 - Math.floor(i / 8) * 13, 7.5, 0, Math.PI * 2);
      c.fill();
    }
  }
  stall(18, "#e63946", "#fdf6e9", ["#f4a261", "#e76f51", "#ffd166"], "#7a2e4a", "麺");
  stall(220, alt.has("awning") ? "#2a9d8f" : "#57407c", "#fdf6e9",
    alt.has("fruit") ? ["#8ac926", "#6a994e", "#d9ed92"] : ["#ef476f", "#e63946", "#ff8fa3"],
    "#274156", "星");
  stall(422, "#f4a261", "#fdf6e9", ["#ffd166", "#f4a261", "#e76f51"], "#5d4037", alt.has("sign") ? "茶" : "餅");

  /* Steam curls over the middle stall. */
  c.strokeStyle = "rgba(240,240,255,0.65)";
  c.lineWidth = 3;
  c.lineCap = "round";
  for (const sx of [262, 292, 322]) {
    c.beginPath();
    c.moveTo(sx, 392);
    c.bezierCurveTo(sx - 8, 376, sx + 8, 366, sx, 350);
    c.stroke();
  }

  /* Shoppers in the lane. */
  tinyPerson(c, 186, 478, 62, "#2a9d8f", "#ffd166");
  tinyPerson(c, 392, 484, 66, "#ef476f", null);
  tinyPerson(c, 96, 492, 58, "#f4a261", "#33566b");
  tinyPerson(c, 508, 490, 60, "#577590", "#e63946");
  if (!alt.has("balloon")) {
    c.strokeStyle = "rgba(255,255,255,0.8)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(398, 438);
    c.quadraticCurveTo(420, 410, 428, 384);
    c.stroke();
    c.fillStyle = "#ffd166";
    c.beginPath();
    c.ellipse(430, 362, 17, 21, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.beginPath();
    c.ellipse(423, 353, 5, 8, -0.4, 0, Math.PI * 2);
    c.fill();
  }
}

/* ---- Level 3: a snowbound village and its frozen pond ---- */
function paintSnowVillage(c, alt) {
  skyWash(c, "#a8c8ec", "#d7e9f7", "#fdf3e3", 300);
  glowDisc(c, 84, 72, 28, "#fff7d6", "rgba(255,236,170,0.5)");
  cloudPuff(c, 250, 60, 0.95, "rgba(255,255,255,0.95)");
  cloudPuff(c, 470, 96, 0.8, "rgba(255,255,255,0.9)");
  ridgeLine(c, [[-4, 286], [80, 190], [150, 250], [250, 168], [340, 244], [440, 184], [584, 272]], "#7d9cc4");
  c.fillStyle = "#ffffff";
  for (const [x, y] of [[80, 190], [250, 168], [440, 184]]) {
    c.beginPath();
    c.moveTo(x - 30, y + 34);
    c.lineTo(x, y);
    c.lineTo(x + 30, y + 34);
    c.quadraticCurveTo(x + 12, y + 24, x, y + 32);
    c.quadraticCurveTo(x - 14, y + 24, x - 30, y + 34);
    c.fill();
  }
  ridgeLine(c, [[-4, 330], [140, 282], [300, 318], [460, 284], [584, 326]], "#cfe3f2");

  /* Cabins with smoking chimneys. */
  function cabin(x, gy, w, h, wall, doorTint, smokeRings) {
    c.fillStyle = wall;
    c.fillRect(x, gy - h, w, h);
    c.fillStyle = "#6e4525";
    c.beginPath();
    c.moveTo(x - 8, gy - h);
    c.lineTo(x + w / 2, gy - h - 30);
    c.lineTo(x + w + 8, gy - h);
    c.closePath();
    c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(x - 8, gy - h);
    c.lineTo(x + w / 2, gy - h - 30);
    c.lineTo(x + w + 8, gy - h);
    c.quadraticCurveTo(x + w / 2, gy - h - 8, x - 8, gy - h);
    c.fill();
    c.fillStyle = "#8a5a33";
    c.fillRect(x + w - 20, gy - h - 34, 12, 26);
    c.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < smokeRings; i++) {
      c.beginPath();
      c.arc(x + w - 14 + i * 7, gy - h - 46 - i * 15, 6 + i * 2.4, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = doorTint;
    c.fillRect(x + w * 0.4, gy - h * 0.56, w * 0.2, h * 0.56);
    c.fillStyle = "#ffd166";
    c.fillRect(x + 10, gy - h * 0.8, 17, 19);
    c.fillRect(x + w - 27, gy - h * 0.8, 17, 19);
    c.strokeStyle = "#5a3d26";
    c.lineWidth = 2;
    c.strokeRect(x + 10, gy - h * 0.8, 17, 19);
    c.strokeRect(x + w - 27, gy - h * 0.8, 17, 19);
  }
  cabin(36, 372, 96, 66, "#a9713f", alt.has("door") ? "#2a9d8f" : "#b5341f", 3);
  cabin(168, 366, 84, 58, "#c08a52", "#33566b", alt.has("smoke") ? 1 : 4);
  cabin(392, 370, 100, 70, "#9c6b3f", "#7a2e4a", 3);
  if (!alt.has("wreath")) {
    c.strokeStyle = "#2f7d4f";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(442, 338, 11, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#e63946";
    c.beginPath();
    c.arc(442, 326, 4, 0, Math.PI * 2);
    c.fill();
  }

  pineTree(c, 286, 378, 118, "#24513e", "#2f6b4f", true);
  pineTree(c, 330, 382, 92, "#24513e", "#2f6b4f", true);
  pineTree(c, 532, 380, 104, "#24513e", "#2f6b4f", true);
  if (!alt.has("pine")) pineTree(c, 152, 384, 76, "#24513e", "#2f6b4f", true);

  /* Snow field and frozen pond. */
  c.fillStyle = "#f4f9fd";
  c.fillRect(0, 372, PANEL_W, 128);
  c.fillStyle = "#e2eef8";
  c.beginPath();
  c.ellipse(300, 452, 252, 42, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "rgba(140,180,215,0.8)";
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(300, 452, 252, 42, 0, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.9)";
  for (const [x, y, len] of [[150, 440, 60], [300, 466, 84], [420, 438, 52], [220, 456, 44]]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + len / 2, y - 7, x + len, y);
    c.stroke();
  }

  /* Skaters gliding on the pond. */
  function skater(x, y, coat, scarf) {
    tinyPerson(c, x, y, 52, coat, null);
    c.strokeStyle = scarf;
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x - 4, y - 40);
    c.quadraticCurveTo(x - 22, y - 34, x - 30, y - 22);
    c.stroke();
    c.strokeStyle = "#8aa5ba";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - 12, y + 2);
    c.lineTo(x + 2, y + 2);
    c.moveTo(x + 4, y + 2);
    c.lineTo(x + 18, y + 2);
    c.stroke();
  }
  skater(238, 452, alt.has("skater") ? "#2a9d8f" : "#e63946", "#ffd166");
  skater(372, 438, "#577590", "#ef476f");
  tinyPerson(c, 470, 470, 54, "#7a4a63", "#fdf6e9");

  /* Snowman keeping watch at the pond edge. */
  c.fillStyle = "#ffffff";
  c.strokeStyle = "#c3d9ec";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(96, 456, 27, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(96, 416, 19, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(96, 388, 13.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = "#2e2438";
  c.beginPath();
  c.arc(91, 385, 2, 0, Math.PI * 2);
  c.arc(101, 385, 2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#f4842c";
  c.beginPath();
  c.moveTo(96, 389);
  c.lineTo(112, 392);
  c.lineTo(96, 394);
  c.closePath();
  c.fill();
  c.strokeStyle = alt.has("scarf") ? "#2a9d8f" : "#e63946";
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(84, 400);
  c.quadraticCurveTo(96, 406, 108, 400);
  c.stroke();
  c.beginPath();
  c.moveTo(104, 402);
  c.lineTo(110, 424);
  c.stroke();
  c.strokeStyle = "#6e4525";
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(80, 416);
  c.lineTo(56, 400);
  c.moveTo(112, 416);
  c.lineTo(134, 398);
  c.stroke();
  c.fillStyle = "#2e2438";
  c.beginPath();
  c.arc(96, 418, 2.6, 0, Math.PI * 2);
  c.arc(96, 430, 2.6, 0, Math.PI * 2);
  c.fill();

  /* Fence, sled and falling snow. */
  c.strokeStyle = "#8a5a33";
  c.lineWidth = 4;
  for (let x = 500; x <= 572; x += 18) {
    c.beginPath();
    c.moveTo(x, 408);
    c.lineTo(x, 438);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(494, 418);
  c.lineTo(578, 418);
  c.stroke();
  c.strokeStyle = alt.has("sled") ? "#2a9d8f" : "#b5341f";
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(500, 478);
  c.lineTo(556, 478);
  c.quadraticCurveTo(570, 478, 568, 466);
  c.stroke();
  c.fillStyle = "#8a5a33";
  c.fillRect(508, 464, 42, 7);
  const rand = seeded(23);
  c.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 70; i++) {
    c.beginPath();
    c.arc(rand() * PANEL_W, rand() * PANEL_H, 1.4 + rand() * 2.2, 0, Math.PI * 2);
    c.fill();
  }
}

/* ---- Level 4: palms and a camel at a desert oasis ---- */
function paintOasis(c, alt) {
  skyWash(c, "#f7b267", "#f4845f", "#f7d08a", 310);
  glowDisc(c, 108, 88, 36, "#fff3c4", "rgba(255,190,90,0.55)");
  cloudPuff(c, 330, 64, 0.85, "rgba(255,226,196,0.85)");
  cloudPuff(c, 500, 120, 0.7, "rgba(255,214,178,0.8)");
  gullMark(c, 420, 92, 11, "#7a4a3a");
  if (!alt.has("bird")) gullMark(c, 462, 118, 9, "#7a4a3a");

  /* Distant mesas, then rolling dunes in three warm bands. */
  c.fillStyle = "#c96f4a";
  c.beginPath();
  c.moveTo(196, 318);
  c.lineTo(228, 262);
  c.lineTo(330, 262);
  c.lineTo(362, 318);
  c.closePath();
  c.fill();
  c.fillStyle = "#b85c38";
  c.fillRect(228, 262, 102, 10);
  c.fillStyle = "#d97f4e";
  c.beginPath();
  c.moveTo(452, 322);
  c.lineTo(482, 278);
  c.lineTo(556, 278);
  c.lineTo(584, 322);
  c.closePath();
  c.fill();
  gullMark(c, 252, 128, 10, "#7a4a3a");
  gullMark(c, 292, 104, 8, "#7a4a3a");
  cloudPuff(c, 196, 168, 0.62, "rgba(255,220,190,0.75)");
  c.fillStyle = "#e8a15c";
  c.beginPath();
  c.moveTo(-4, 336);
  c.quadraticCurveTo(150, 276, 330, 322);
  c.quadraticCurveTo(470, 362, 584, 308);
  c.lineTo(584, 504);
  c.lineTo(-4, 504);
  c.fill();
  c.fillStyle = "#dd8a45";
  c.beginPath();
  c.moveTo(-4, 392);
  c.quadraticCurveTo(180, 322, 380, 380);
  c.quadraticCurveTo(500, 412, 584, 372);
  c.lineTo(584, 504);
  c.lineTo(-4, 504);
  c.fill();
  c.fillStyle = "#f0b26b";
  c.beginPath();
  c.moveTo(-4, 470);
  c.quadraticCurveTo(220, 414, 584, 462);
  c.lineTo(584, 504);
  c.lineTo(-4, 504);
  c.fill();
  c.strokeStyle = "rgba(160,90,40,0.35)";
  c.lineWidth = 2.4;
  for (const [x, y, len] of [[60, 356, 90], [300, 348, 110], [120, 428, 80], [420, 430, 96]]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + len / 2, y - 10, x + len, y);
    c.stroke();
  }

  /* Oasis pond with reeds and reflections. */
  c.fillStyle = "#2a9d8f";
  c.beginPath();
  c.ellipse(196, 446, 150, 40, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#57c4ad";
  c.beginPath();
  c.ellipse(196, 440, 132, 32, 0, 0, Math.PI * 2);
  c.fill();
  waterShimmer(c, 31, 424, 466, "#d8f6ec", 20);
  c.strokeStyle = "#3d7a58";
  c.lineWidth = 3;
  c.lineCap = "round";
  for (const rx of [58, 72, 318, 334]) {
    c.beginPath();
    c.moveTo(rx, 448);
    c.quadraticCurveTo(rx - 4, 420, rx - 9, 402);
    c.moveTo(rx + 6, 448);
    c.quadraticCurveTo(rx + 8, 422, rx + 14, 406);
    c.stroke();
  }

  /* Palms leaning over the water. */
  function palm(x, gy, h, lean, coconuts) {
    c.strokeStyle = "#8a5a33";
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(x, gy);
    c.quadraticCurveTo(x + lean * 0.4, gy - h * 0.6, x + lean, gy - h);
    c.stroke();
    const tx = x + lean;
    const ty = gy - h;
    c.strokeStyle = "#2f7d4f";
    c.lineWidth = 5;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + i * 0.14);
      const ex = tx + Math.cos(a) * h * 0.52 * (i < 3.5 ? -1 : 1) * 0.9;
      const ey = ty - Math.sin(a) * h * 0.3 + h * 0.16;
      c.beginPath();
      c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + (ex - tx) * 0.55, ty - h * 0.24, ex, ey);
      c.stroke();
    }
    if (coconuts) {
      c.fillStyle = "#6e4525";
      for (const [dx, dy] of [[-9, 8], [2, 12], [12, 7]]) {
        c.beginPath();
        c.arc(tx + dx, ty + dy, 6, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  palm(84, 440, 150, 34, !alt.has("coconut"));
  palm(322, 446, 128, -28, true);
  palm(528, 420, 104, -20, true);

  /* Traveller tent with a pennant. */
  c.fillStyle = "#f3e2c2";
  c.beginPath();
  c.moveTo(392, 420);
  c.lineTo(462, 330);
  c.lineTo(532, 420);
  c.closePath();
  c.fill();
  c.fillStyle = "#e0c491";
  c.beginPath();
  c.moveTo(462, 330);
  c.lineTo(532, 420);
  c.lineTo(462, 420);
  c.closePath();
  c.fill();
  c.fillStyle = "#7a4a3a";
  c.beginPath();
  c.moveTo(442, 420);
  c.lineTo(462, 372);
  c.lineTo(482, 420);
  c.closePath();
  c.fill();
  c.strokeStyle = "#8a5a33";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(462, 330);
  c.lineTo(462, 306);
  c.stroke();
  c.fillStyle = alt.has("pennant") ? "#2a9d8f" : "#e63946";
  c.beginPath();
  c.moveTo(462, 306);
  c.lineTo(490, 313);
  c.lineTo(462, 321);
  c.closePath();
  c.fill();
  lanternString(c, 400, 398, 524, 398, 18, 4, ["#ffd166", "#f4a261", "#e63946"], false);

  /* Camel resting by the pond, saddle blanket bright. */
  c.fillStyle = "#c98d54";
  c.beginPath();
  c.ellipse(452, 462, 46, 24, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(438, 440, 17, Math.PI, 0);
  c.fill();
  c.strokeStyle = "#c98d54";
  c.lineWidth = 13;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(492, 452);
  c.quadraticCurveTo(512, 428, 510, 404);
  c.stroke();
  c.fillStyle = "#c98d54";
  c.beginPath();
  c.ellipse(516, 398, 15, 10, 0.3, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(506, 390);
  c.lineTo(504, 378);
  c.lineTo(512, 388);
  c.fill();
  c.fillStyle = "#2e2438";
  c.beginPath();
  c.arc(518, 396, 2.4, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#b57a42";
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(424, 480);
  c.lineTo(418, 496);
  c.moveTo(478, 480);
  c.lineTo(486, 496);
  c.stroke();
  c.fillStyle = alt.has("saddle") ? "#577590" : "#b5341f";
  c.fillRect(420, 436, 38, 24);
  c.fillStyle = "#ffd166";
  c.fillRect(420, 436, 38, 5);
  c.fillRect(420, 455, 38, 5);

  /* Cactus, jars and rocks. */
  c.fillStyle = "#2f7d4f";
  c.beginPath();
  c.roundRect(36, 330, 22, 78, 11);
  c.fill();
  c.beginPath();
  c.roundRect(14, 352, 14, 34, 7);
  c.roundRect(58, 342, 14, 40, 7);
  c.fill();
  if (!alt.has("flower")) {
    c.fillStyle = "#ef476f";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      c.beginPath();
      c.arc(47 + Math.cos(a) * 8, 322 + Math.sin(a) * 8, 6, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#ffd166";
    c.beginPath();
    c.arc(47, 322, 5, 0, Math.PI * 2);
    c.fill();
  }
  function jar(x, gy, tint) {
    c.fillStyle = tint;
    c.beginPath();
    c.moveTo(x - 7, gy - 34);
    c.lineTo(x + 7, gy - 34);
    c.quadraticCurveTo(x + 16, gy - 18, x + 11, gy);
    c.lineTo(x - 11, gy);
    c.quadraticCurveTo(x - 16, gy - 18, x - 7, gy - 34);
    c.fill();
    c.fillStyle = "rgba(0,0,0,0.18)";
    c.fillRect(x - 8, gy - 38, 16, 5);
  }
  jar(356, 486, "#b5542d");
  jar(384, 490, "#8c4a2f");
  if (!alt.has("jar")) jar(330, 492, "#c96f3f");
  c.fillStyle = "#a9713f";
  for (const [x, y, r] of [[150, 496, 13], [540, 484, 16], [96, 484, 10]]) {
    c.beginPath();
    c.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (!alt.has("blooms")) {
    for (const [fx, fy] of [[300, 414], [318, 424], [284, 426], [306, 434]]) {
      c.fillStyle = "#ef476f";
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        c.beginPath();
        c.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 4, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#ffd166";
      c.beginPath();
      c.arc(fx, fy, 3.4, 0, Math.PI * 2);
      c.fill();
    }
  }
  tinyPerson(c, 268, 428, 50, "#f3e2c2", "#b5341f");
}

/* ---- Level 5: a sakura garden, pagoda and koi pond ---- */
function paintSakura(c, alt) {
  skyWash(c, "#f9c5d5", "#fbd9c0", "#fdf0d5", 300);
  glowDisc(c, 508, 74, 27, "#fff3c4", "rgba(255,205,140,0.5)");
  cloudPuff(c, 150, 62, 0.9, "rgba(255,246,240,0.92)");
  cloudPuff(c, 360, 44, 0.7, "rgba(255,240,232,0.85)");
  ridgeLine(c, [[-4, 300], [110, 238], [230, 286], [360, 232], [584, 296]], "#b8a6c9");
  ridgeLine(c, [[-4, 334], [160, 292], [340, 326], [584, 300]], "#7fae8e");

  /* Three-tier pagoda on the left rise. */
  c.fillStyle = "#6d9c7a";
  c.beginPath();
  c.moveTo(-4, 392);
  c.quadraticCurveTo(90, 330, 196, 366);
  c.quadraticCurveTo(230, 378, 236, 392);
  c.lineTo(-4, 392);
  c.fill();
  const tiers = [
    { w: 104, y: 352, h: 46 },
    { w: 84, y: 300, h: 42 },
    { w: 62, y: 254, h: 38 },
  ];
  tiers.forEach((tier, i) => {
    const cx = 104;
    c.fillStyle = i === 1 ? "#f7ead9" : "#fdf6e9";
    c.fillRect(cx - tier.w / 2 + 12, tier.y - tier.h, tier.w - 24, tier.h);
    c.fillStyle = "#b5341f";
    c.fillRect(cx - 9, tier.y - tier.h + 10, 18, tier.h - 10);
    c.fillStyle = "#ffd166";
    c.fillRect(cx - tier.w / 2 + 18, tier.y - tier.h + 12, 13, 15);
    c.fillRect(cx + tier.w / 2 - 31, tier.y - tier.h + 12, 13, 15);
    c.fillStyle = i === 2 && alt.has("roof") ? "#2a9d8f" : "#33415c";
    c.beginPath();
    c.moveTo(cx - tier.w / 2 - 12, tier.y - tier.h + 4);
    c.quadraticCurveTo(cx, tier.y - tier.h - 26, cx + tier.w / 2 + 12, tier.y - tier.h + 4);
    c.quadraticCurveTo(cx, tier.y - tier.h - 6, cx - tier.w / 2 - 12, tier.y - tier.h + 4);
    c.fill();
  });
  c.strokeStyle = "#8a5a33";
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(104, 216);
  c.lineTo(104, 192);
  c.stroke();
  c.fillStyle = "#ffd166";
  c.beginPath();
  c.arc(104, 188, 6, 0, Math.PI * 2);
  c.fill();

  /* Cherry trees framing the garden. */
  function cherry(x, gy, h, blossom, deep) {
    c.strokeStyle = "#4a3226";
    c.lineWidth = 8;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, gy);
    c.quadraticCurveTo(x + 6, gy - h * 0.45, x - 4, gy - h * 0.62);
    c.stroke();
    c.lineWidth = 4.4;
    c.beginPath();
    c.moveTo(x, gy - h * 0.44);
    c.lineTo(x - h * 0.3, gy - h * 0.7);
    c.moveTo(x + 2, gy - h * 0.5);
    c.lineTo(x + h * 0.32, gy - h * 0.74);
    c.stroke();
    const blobs = [[0, -0.82, 0.36], [-0.3, -0.7, 0.27], [0.31, -0.72, 0.28], [0.04, -1.0, 0.25]];
    blobs.forEach(([dx, dy, r], i) => {
      c.fillStyle = i % 2 ? deep : blossom;
      c.beginPath();
      c.arc(x + dx * h, gy + dy * h, r * h, 0, Math.PI * 2);
      c.fill();
    });
    c.fillStyle = "rgba(255,255,255,0.55)";
    const rand = seeded(Math.round(x + h));
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.arc(x + (rand() - 0.5) * h * 0.8, gy - h * 0.82 + (rand() - 0.5) * h * 0.4, 3, 0, Math.PI * 2);
      c.fill();
    }
  }
  cherry(238, 398, 132, "#f7a8b8", "#ef7d9b");
  cherry(516, 402, 148, alt.has("blossom") ? "#cdb4e8" : "#f7a8b8", alt.has("blossom") ? "#a98fd0" : "#ef7d9b");
  cherry(404, 386, 96, "#f9bcc9", "#f28ba6");

  /* Pond, arched bridge and koi. */
  c.fillStyle = "#7fb8a8";
  c.fillRect(0, 398, PANEL_W, 102);
  const pond = c.createLinearGradient(0, 404, 0, 500);
  pond.addColorStop(0, "#a8d8c8");
  pond.addColorStop(1, "#4e8f83");
  c.fillStyle = pond;
  c.beginPath();
  c.ellipse(300, 464, 282, 46, 0, 0, Math.PI * 2);
  c.fill();
  waterShimmer(c, 67, 430, 492, "#fdf0d5", 26);
  function koi(x, y, tint, flip) {
    c.fillStyle = tint;
    c.beginPath();
    c.ellipse(x, y, 17, 6.5, flip ? 0.25 : -0.2, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(x + (flip ? 15 : -15), y);
    c.lineTo(x + (flip ? 27 : -27), y - 7);
    c.lineTo(x + (flip ? 27 : -27), y + 7);
    c.closePath();
    c.fill();
    c.fillStyle = "#fdf6e9";
    c.beginPath();
    c.arc(x + (flip ? -6 : 6), y - 1, 3.4, 0, Math.PI * 2);
    c.fill();
  }
  koi(150, 468, alt.has("koi") ? "#33415c" : "#f4842c", false);
  koi(452, 482, "#fdf6e9", true);
  koi(330, 486, "#e4572e", false);

  c.strokeStyle = "#b5341f";
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(196, 448);
  c.quadraticCurveTo(300, 392, 404, 448);
  c.stroke();
  c.strokeStyle = "#8c2a18";
  c.lineWidth = 4;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const x = (1 - t) * (1 - t) * 196 + 2 * (1 - t) * t * 300 + t * t * 404;
    const y = (1 - t) * (1 - t) * 448 + 2 * (1 - t) * t * 392 + t * t * 448;
    c.beginPath();
    c.moveTo(x, y - 4);
    c.lineTo(x, y - 26);
    c.stroke();
  }
  c.strokeStyle = "#b5341f";
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(196, 422);
  c.quadraticCurveTo(300, 368, 404, 422);
  c.stroke();
  if (!alt.has("postball")) {
    c.fillStyle = "#ffd166";
    c.beginPath();
    c.arc(300, 388, 8, 0, Math.PI * 2);
    c.fill();
  }
  tinyPerson(c, 268, 414, 46, "#577590", null);

  /* Ducks, stone lanterns and a parasol guest. */
  function duck(x, y) {
    c.fillStyle = "#fdf6e9";
    c.beginPath();
    c.ellipse(x, y, 16, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(x + 14, y - 9, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#f4842c";
    c.beginPath();
    c.moveTo(x + 20, y - 9);
    c.lineTo(x + 29, y - 6);
    c.lineTo(x + 20, y - 4);
    c.closePath();
    c.fill();
    c.fillStyle = "#2e2438";
    c.beginPath();
    c.arc(x + 16, y - 11, 1.8, 0, Math.PI * 2);
    c.fill();
  }
  duck(96, 462);
  if (!alt.has("duck")) duck(212, 488);
  function stoneLantern(x, gy, lit) {
    c.fillStyle = "#8d99ae";
    c.fillRect(x - 4, gy - 34, 8, 34);
    c.fillRect(x - 13, gy - 58, 26, 24);
    c.fillStyle = lit ? "#ffd166" : "#5d6e8c";
    c.fillRect(x - 8, gy - 53, 16, 14);
    c.fillStyle = "#6d7c94";
    c.beginPath();
    c.moveTo(x - 18, gy - 58);
    c.lineTo(x, gy - 76);
    c.lineTo(x + 18, gy - 58);
    c.closePath();
    c.fill();
    if (lit) glowDisc(c, x, gy - 46, 9, "rgba(255,214,120,0)", "rgba(255,190,90,0.4)");
  }
  stoneLantern(452, 446, !alt.has("lantern"));
  stoneLantern(58, 440, true);
  tinyPerson(c, 512, 462, 56, "#b5341f", null);
  c.fillStyle = alt.has("parasol") ? "#2a9d8f" : "#ef476f";
  c.beginPath();
  c.moveTo(478, 416);
  c.quadraticCurveTo(512, 386, 546, 416);
  c.quadraticCurveTo(529, 406, 512, 416);
  c.quadraticCurveTo(495, 406, 478, 416);
  c.fill();
  c.strokeStyle = "#4a3226";
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(512, 404);
  c.lineTo(512, 438);
  c.stroke();

  /* Drifting petals over everything. */
  const rand = seeded(101);
  c.fillStyle = "rgba(249,188,201,0.85)";
  for (let i = 0; i < 42; i++) {
    const x = rand() * PANEL_W;
    const y = 120 + rand() * 360;
    c.save();
    c.translate(x, y);
    c.rotate(rand() * Math.PI);
    c.beginPath();
    c.ellipse(0, 0, 5, 2.8, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  flowerSpeckle(c, 77, 404, 430, 22, ["#ef7d9b", "#fdf6e9", "#ffd166"]);
}

/* Level catalogue: painter, postcard name, and the seven differences
   with click targets in panel coordinates. */
const LEVELS = [
  {
    name: "Dawn Harbor",
    place: "Postcard 1 · the harbour wakes",
    paint: paintHarbor,
    diffs: [
      { id: "stripe", x: 74, y: 268, r: 34, label: "lighthouse stripes" },
      { id: "flag", x: 86, y: 184, r: 24, label: "lighthouse pennant" },
      { id: "gull", x: 150, y: 148, r: 26, label: "a missing gull" },
      { id: "window", x: 294, y: 312, r: 30, label: "a lit cottage window" },
      { id: "sail", x: 244, y: 400, r: 48, label: "sail colours swapped" },
      { id: "cat", x: 118, y: 444, r: 32, label: "the dock cat" },
      { id: "buoy", x: 362, y: 472, r: 30, label: "a red buoy" },
    ],
  },
  {
    name: "Lantern Night Market",
    place: "Postcard 2 · stalls after dark",
    paint: paintNightMarket,
    diffs: [
      { id: "moon", x: 486, y: 78, r: 40, label: "crescent or full moon" },
      { id: "lantern", x: 290, y: 168, r: 30, label: "the centre lantern" },
      { id: "window", x: 204, y: 248, r: 30, label: "a rooftop window" },
      { id: "awning", x: 290, y: 338, r: 44, label: "middle awning colour" },
      { id: "fruit", x: 290, y: 394, r: 40, label: "fruit on the middle stall" },
      { id: "sign", x: 492, y: 373, r: 34, label: "the right stall sign" },
      { id: "balloon", x: 430, y: 362, r: 36, label: "a yellow balloon" },
    ],
  },
  {
    name: "Snowbound Village",
    place: "Postcard 3 · skaters and smoke",
    paint: paintSnowVillage,
    diffs: [
      { id: "door", x: 84, y: 350, r: 30, label: "cabin door colour" },
      { id: "smoke", x: 252, y: 262, r: 40, label: "chimney smoke rings" },
      { id: "pine", x: 152, y: 340, r: 40, label: "a snowy pine" },
      { id: "wreath", x: 442, y: 334, r: 30, label: "a door wreath" },
      { id: "scarf", x: 100, y: 406, r: 32, label: "the snowman scarf" },
      { id: "skater", x: 238, y: 426, r: 38, label: "a skater coat" },
      { id: "sled", x: 532, y: 472, r: 34, label: "the sled colour" },
    ],
  },
  {
    name: "Desert Oasis",
    place: "Postcard 4 · palms and a camel",
    paint: paintOasis,
    diffs: [
      { id: "bird", x: 462, y: 118, r: 28, label: "a distant bird" },
      { id: "flower", x: 47, y: 322, r: 30, label: "the cactus flower" },
      { id: "coconut", x: 118, y: 298, r: 36, label: "coconuts on the palm" },
      { id: "pennant", x: 476, y: 313, r: 30, label: "the tent pennant" },
      { id: "saddle", x: 439, y: 448, r: 38, label: "camel saddle blanket" },
      { id: "jar", x: 330, y: 472, r: 32, label: "a clay jar" },
      { id: "blooms", x: 302, y: 424, r: 34, label: "flowers by the pond" },
    ],
  },
  {
    name: "Sakura Garden",
    place: "Postcard 5 · petals on the pond",
    paint: paintSakura,
    diffs: [
      { id: "roof", x: 104, y: 222, r: 42, label: "pagoda top roof" },
      { id: "blossom", x: 516, y: 282, r: 62, label: "blossom colour" },
      { id: "lantern", x: 452, y: 400, r: 36, label: "a stone lantern glow" },
      { id: "postball", x: 300, y: 388, r: 28, label: "the bridge finial" },
      { id: "koi", x: 150, y: 468, r: 36, label: "a koi changes colour" },
      { id: "duck", x: 212, y: 484, r: 34, label: "a second duck" },
      { id: "parasol", x: 512, y: 404, r: 40, label: "parasol colour" },
    ],
  },
];
