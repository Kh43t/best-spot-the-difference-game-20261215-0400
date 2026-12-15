"use strict";
/* Twin Postcards — game shell.
   Two postcards that are almost the same picture; the player marks the
   seven differences on either twin. This file owns state, input, the
   heads-up display, sound and every screen around the painted scenes. */

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const W = 1280;
const H = 720;
const PANEL_Y = 104;
const PANEL_X = [28, 672];
const INK = "#241a38";
const PAPER = "#fdf6e9";
const GOLD = "#ffd166";
const CORAL = "#ef476f";
const TEAL = "#2a9d8f";

const state = {
  screen: "title",
  levelIndex: 0,
  found: new Set(),
  hintsLeft: 3,
  hintId: null,
  hintUntil: 0,
  score: 0,
  levelScore: 0,
  combo: 0,
  bestCombo: 0,
  clicks: 0,
  correct: 0,
  startedAt: 0,
  elapsedBefore: 0,
  penaltySeconds: 0,
  finishedSeconds: 0,
  stars: [0, 0, 0, 0, 0],
  muted: false,
  zoom: true,
  mouse: { x: -99, y: -99, panel: -1 },
  cursor: { panel: 0, x: 290, y: 250, shown: false },
  ripples: [],
  shakeUntil: 0,
  message: "",
  messageUntil: 0,
  buttons: [],
};

try {
  const saved = JSON.parse(localStorage.getItem("twin-postcards") || "null");
  if (saved && Array.isArray(saved.stars)) state.stars = saved.stars.slice(0, 5);
  if (saved && typeof saved.muted === "boolean") state.muted = saved.muted;
} catch (err) { /* private mode: play without saving */ }

function saveProgress() {
  try {
    localStorage.setItem("twin-postcards", JSON.stringify({ stars: state.stars, muted: state.muted }));
  } catch (err) { /* ignore */ }
}

/* ---------- sound: small synth chimes, no audio files ---------- */
let audioCtx = null;
function tone(freq, delay, dur, type, gain) {
  if (state.muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(gain || 0.12, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch (err) { /* sound is decoration */ }
}
const sfx = {
  click: () => tone(660, 0, 0.09, "triangle", 0.06),
  found: (combo) => { tone(880 + combo * 60, 0, 0.16, "sine", 0.14); tone(1320 + combo * 60, 0.07, 0.2, "sine", 0.1); },
  wrong: () => tone(164, 0, 0.22, "sawtooth", 0.05),
  hint: () => { tone(1046, 0, 0.14, "sine", 0.09); tone(1568, 0.09, 0.18, "sine", 0.07); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.32, "triangle", 0.12)),
};

/* ---------- level flow ---------- */
function level() { return LEVELS[state.levelIndex]; }
function remaining() { return level().diffs.length - state.found.size; }
function elapsedSeconds(now) {
  if (state.screen !== "play" && state.screen !== "pause") return state.finishedSeconds;
  const live = state.screen === "play" ? (now - state.startedAt) / 1000 : 0;
  return state.elapsedBefore + live + state.penaltySeconds;
}
function startLevel(index) {
  state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  state.found = new Set();
  state.hintsLeft = 3;
  state.hintId = null;
  state.combo = 0;
  state.levelScore = 0;
  state.clicks = 0;
  state.correct = 0;
  state.penaltySeconds = 0;
  state.elapsedBefore = 0;
  state.finishedSeconds = 0;
  state.startedAt = performance.now();
  state.ripples = [];
  state.screen = "play";
  sceneCache.key = "";
  say(level().place + " — find all 7 differences");
}
function finishLevel(now) {
  state.finishedSeconds = elapsedSeconds(now);
  const secs = state.finishedSeconds;
  const accuracy = state.clicks ? state.correct / state.clicks : 1;
  let stars = 1;
  if (secs <= 150 && accuracy >= 0.7) stars = 2;
  if (secs <= 95 && accuracy >= 0.85) stars = 3;
  state.stars[state.levelIndex] = Math.max(state.stars[state.levelIndex], stars);
  state.score += state.levelScore;
  state.levelScore = 0;
  saveProgress();
  state.screen = state.levelIndex === LEVELS.length - 1 ? "done" : "levelDone";
  sfx.win();
}
function say(text) {
  state.message = text;
  state.messageUntil = performance.now() + 3400;
}
function useHint() {
  if (state.screen !== "play") return;
  const open = level().diffs.filter((d) => !state.found.has(d.id));
  if (!open.length) return;
  if (state.hintsLeft <= 0) { say("No hints left on this postcard"); return; }
  state.hintsLeft -= 1;
  state.levelScore = Math.max(0, state.levelScore - 75);
  state.hintId = open[Math.floor(Math.random() * open.length)].id;
  state.hintUntil = performance.now() + 2800;
  sfx.hint();
  say("A hint ring glows around one difference");
}
function markAt(panel, x, y) {
  if (state.screen !== "play") return;
  const now = performance.now();
  state.clicks += 1;
  const hit = level().diffs.find((d) =>
    !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 8);
  if (hit) {
    state.found.add(hit.id);
    state.correct += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 150 + (state.combo - 1) * 25;
    state.levelScore += gained;
    if (state.hintId === hit.id) state.hintId = null;
    state.ripples.push({ panel, x: hit.x, y: hit.y, at: now, good: true });
    sfx.found(state.combo);
    say("Found: " + hit.label + "  (+" + gained + ")");
    if (remaining() === 0) finishLevel(now);
  } else {
    const already = level().diffs.some((d) =>
      state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 8);
    if (already) { say("That one is already marked"); return; }
    state.combo = 0;
    state.penaltySeconds += 5;
    state.levelScore = Math.max(0, state.levelScore - 50);
    state.shakeUntil = now + 260;
    state.ripples.push({ panel, x, y, at: now, good: false });
    sfx.wrong();
    say("Not a difference — plus 5 seconds");
  }
}

/* ---------- painted panel cache (also feeds the magnifier) ---------- */
const sceneCache = { key: "", panels: [null, null] };
function panelCanvas(side) {
  const key = state.levelIndex + ":" + side;
  if (sceneCache.key !== String(state.levelIndex)) {
    sceneCache.key = String(state.levelIndex);
    sceneCache.panels = [null, null];
  }
  if (!sceneCache.panels[side]) {
    const off = document.createElement("canvas");
    off.width = PANEL_W;
    off.height = PANEL_H;
    const c = off.getContext("2d");
    const alt = side === 1 ? new Set(level().diffs.map((d) => d.id)) : new Set();
    level().paint(c, alt);
    sceneCache.panels[side] = off;
  }
  return sceneCache.panels[side];
}

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawPanel(side, now) {
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 3 : 0;
  const x = PANEL_X[side] + shake;
  const y = PANEL_Y;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = PAPER;
  roundRectPath(ctx, x - 7, y - 7, PANEL_W + 14, PANEL_H + 14, 16);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, x, y, PANEL_W, PANEL_H, 10);
  ctx.clip();
  ctx.drawImage(panelCanvas(side), x, y);
  /* found markers on both twins */
  for (const d of level().diffs) {
    if (!state.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(now / 280) * 0.05;
    ctx.strokeStyle = CORAL;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(x + d.x, y + d.y, Math.max(20, d.r * 0.78) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x + d.x, y + d.y, Math.max(20, d.r * 0.78) * pulse + 4, 0, Math.PI * 2);
    ctx.stroke();
    const bx = x + d.x + Math.max(20, d.r * 0.78) * 0.72;
    const by = y + d.y - Math.max(20, d.r * 0.78) * 0.72;
    ctx.fillStyle = TEAL;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bx - 5, by);
    ctx.lineTo(bx - 1.5, by + 4);
    ctx.lineTo(bx + 5.5, by - 4.5);
    ctx.stroke();
  }
  /* hint ring */
  if (state.hintId && now < state.hintUntil) {
    const d = level().diffs.find((item) => item.id === state.hintId);
    if (d) {
      const rr = d.r + 16 + Math.sin(now / 130) * 6;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(x + d.x, y + d.y, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  /* click ripples */
  for (const r of state.ripples) {
    if (r.panel !== side) continue;
    const age = (now - r.at) / 650;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = r.good ? TEAL : "#e63946";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(x + r.x, y + r.y, 10 + age * 34, 0, Math.PI * 2);
    ctx.stroke();
    if (!r.good) {
      ctx.beginPath();
      ctx.moveTo(x + r.x - 8, y + r.y - 8);
      ctx.lineTo(x + r.x + 8, y + r.y + 8);
      ctx.moveTo(x + r.x + 8, y + r.y - 8);
      ctx.lineTo(x + r.x - 8, y + r.y + 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  /* keyboard aim cursor */
  if (state.cursor.shown && state.cursor.panel === side && state.screen === "play") {
    const cx = x + state.cursor.x;
    const cy = y + state.cursor.y;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = GOLD;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = CORAL;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMagnifier(now) {
  if (!state.zoom || state.screen !== "play" || state.mouse.panel < 0) return;
  const side = state.mouse.panel;
  const px = state.mouse.x - PANEL_X[side];
  const py = state.mouse.y - PANEL_Y;
  if (px < 0 || py < 0 || px > PANEL_W || py > PANEL_H) return;
  const lensR = 74;
  const zoom = 1.9;
  const src = panelCanvas(side);
  ctx.save();
  ctx.beginPath();
  ctx.arc(state.mouse.x, state.mouse.y, lensR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = PAPER;
  ctx.fillRect(state.mouse.x - lensR, state.mouse.y - lensR, lensR * 2, lensR * 2);
  ctx.drawImage(src,
    px - lensR / zoom, py - lensR / zoom, (lensR * 2) / zoom, (lensR * 2) / zoom,
    state.mouse.x - lensR, state.mouse.y - lensR, lensR * 2, lensR * 2);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(state.mouse.x, state.mouse.y, lensR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(state.mouse.x, state.mouse.y, lensR - 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(state.mouse.x + lensR * 0.72, state.mouse.y + lensR * 0.72);
  ctx.lineTo(state.mouse.x + lensR * 1.12, state.mouse.y + lensR * 1.12);
  ctx.stroke();
}

/* ---------- heads-up display and screens ---------- */
function formatTime(secs) {
  const s = Math.max(0, Math.floor(secs));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function button(id, x, y, w, h, label, fill, ink) {
  state.buttons.push({ id, x, y, w, h });
  ctx.fillStyle = fill;
  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(36,26,56,0.35)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = ink || PAPER;
  ctx.font = "bold 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
}
function backdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#2b1f4d");
  g.addColorStop(0.55, "#1d1533");
  g.addColorStop(1, "#140e26");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = seeded(9);
  ctx.fillStyle = "rgba(255,238,207,0.5)";
  for (let i = 0; i < 60; i++) {
    ctx.globalAlpha = 0.12 + rand() * 0.4;
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * 120, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawHud(now) {
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD;
  ctx.font = "bold 27px Georgia, serif";
  ctx.fillText("Twin Postcards", 28, 42);
  ctx.fillStyle = "#cfc4ea";
  ctx.font = "17px Georgia, serif";
  ctx.fillText(level().place + "  ·  " + level().name, 28, 68);

  /* The counter the whole game turns on, big and centre stage. */
  const left = remaining();
  ctx.fillStyle = "rgba(253,246,233,0.1)";
  roundRectPath(ctx, 492, 14, 296, 76, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = PAPER;
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText(left + " of 7 left", 640, 52);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i < state.found.size ? TEAL : "rgba(253,246,233,0.28)";
    ctx.beginPath();
    ctx.arc(586 + i * 18, 74, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = "right";
  ctx.fillStyle = PAPER;
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText("⏱ " + formatTime(elapsedSeconds(now)), 1252, 42);
  ctx.fillStyle = "#cfc4ea";
  ctx.font = "17px Georgia, serif";
  ctx.fillText("Score " + (state.score + state.levelScore) +
    (state.combo > 1 ? "   ·   combo ×" + state.combo : ""), 1252, 68);
  ctx.textAlign = "left";

  /* Bottom strip: message, controls, buttons. */
  ctx.fillStyle = now < state.messageUntil ? PAPER : "#a99cc9";
  ctx.font = "italic 19px Georgia, serif";
  const line = now < state.messageUntil
    ? state.message
    : "Click a difference on either postcard · H hint · Z magnifier · arrows + Enter aim · Esc pause";
  ctx.fillText(line, 28, 652);
  button("hint", 28, 664, 168, 42, "Hint × " + state.hintsLeft, "#57407c");
  button("zoom", 210, 664, 196, 42, state.zoom ? "Magnifier: on" : "Magnifier: off", "#33566b");
  button("restart", 420, 664, 168, 42, "Restart", "#7a4a63");
  button("pause", 602, 664, 168, 42, state.screen === "pause" ? "Resume" : "Pause", "#4e7d5a");
  button("mute", 784, 664, 168, 42, state.muted ? "Sound: off" : "Sound: on", "#5d6e8c");
  button("title", 966, 664, 286, 42, "All postcards", "#8c4a2f");
}
function starRow(cx, y, earned, size) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.4);
    ctx.fillStyle = i < earned ? GOLD : "rgba(253,246,233,0.25)";
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = -Math.PI / 2 + p * Math.PI / 5;
      const r = p % 2 ? size * 0.45 : size;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}
function overlayCard(title, lines) {
  ctx.fillStyle = "rgba(16,11,32,0.62)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PAPER;
  roundRectPath(ctx, 390, 168, 500, 384, 22);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText(title, 640, 238);
  ctx.font = "20px Georgia, serif";
  ctx.fillStyle = "#4c3f66";
  lines.forEach((line, i) => ctx.fillText(line, 640, 292 + i * 32));
}
function drawTitle(now) {
  backdrop();
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "bold 64px Georgia, serif";
  ctx.fillText("Twin Postcards", 640, 96);
  ctx.fillStyle = "#e8def7";
  ctx.font = "italic 23px Georgia, serif";
  ctx.fillText("Five journeys, two near-identical postcards each — spot the 7 differences", 640, 134);

  /* Miniature twins previewing the first harbour. */
  const keep = state.levelIndex;
  state.levelIndex = 0;
  sceneCache.key = "";
  for (const side of [0, 1]) {
    const x = side === 0 ? 176 : 664;
    ctx.fillStyle = PAPER;
    roundRectPath(ctx, x - 7, 159, 447, 392, 14);
    ctx.fill();
    ctx.save();
    roundRectPath(ctx, x, 166, 433, 378, 9);
    ctx.clip();
    ctx.drawImage(panelCanvas(side), 0, 0, PANEL_W, PANEL_H, x, 166, 433, 378);
    ctx.restore();
  }
  state.levelIndex = keep;
  sceneCache.key = "";
  ctx.fillStyle = CORAL;
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("≠", 640, 362);

  button("play", 490, 574, 300, 56, "▶  Start the journey", CORAL);
  ctx.fillStyle = "#cfc4ea";
  ctx.font = "18px Georgia, serif";
  ctx.fillText("or pick a postcard:", 640, 652);
  const shortNames = ["Dawn", "Lantern", "Snow", "Desert", "Sakura"];
  LEVELS.forEach((lv, i) => {
    const x = 356 + i * 118;
    button("level" + i, x, 674, 104, 38, (i + 1) + ". " + shortNames[i], "#57407c");
    if (state.stars[i]) starRow(x + 52, 665, state.stars[i], 6);
  });
}
function drawPlay(now) {
  backdrop();
  state.buttons = [];
  drawPanel(0, now);
  drawPanel(1, now);
  drawMagnifier(now);
  drawHud(now);
  if (state.screen === "pause") {
    overlayCard("Paused", [level().name, remaining() + " differences still hiding", "Take a breath — the postcards wait."]);
    button("resume", 500, 452, 280, 54, "Resume", TEAL);
  } else if (state.screen === "levelDone" || state.screen === "done") {
    const accuracy = state.clicks ? Math.round((state.correct / state.clicks) * 100) : 100;
    const last = state.screen === "done";
    overlayCard(last ? "Journey complete!" : "Postcard complete!", [
      level().name + " solved in " + formatTime(state.finishedSeconds),
      "Accuracy " + accuracy + "%   ·   best combo ×" + Math.max(1, state.bestCombo),
      "Score so far: " + state.score,
    ]);
    starRow(640, 402, state.stars[state.levelIndex], 26);
    if (last) {
      const total = state.stars.reduce((a, b) => a + b, 0);
      ctx.fillStyle = "#4c3f66";
      ctx.font = "20px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("Total stars: " + total + " of 15", 640, 446);
      button("again", 500, 466, 280, 54, "Play again", CORAL);
    } else {
      button("next", 500, 466, 280, 54, "Next postcard ▶", CORAL);
    }
  }
}
function draw(now) {
  state.buttons = [];
  if (state.screen === "title") drawTitle(now);
  else drawPlay(now);
  state.ripples = state.ripples.filter((r) => now - r.at < 700);
  requestAnimationFrame(draw);
}

/* ---------- input ---------- */
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}
function panelAt(x, y) {
  for (const side of [0, 1]) {
    if (x >= PANEL_X[side] && x <= PANEL_X[side] + PANEL_W && y >= PANEL_Y && y <= PANEL_Y + PANEL_H) {
      return { side, px: x - PANEL_X[side], py: y - PANEL_Y };
    }
  }
  return null;
}
function pressButton(id) {
  sfx.click();
  if (id === "play" || id === "again") { state.score = 0; state.bestCombo = 0; startLevel(0); }
  else if (id.startsWith("level")) startLevel(Number(id.slice(5)));
  else if (id === "next") startLevel(state.levelIndex + 1);
  else if (id === "hint") useHint();
  else if (id === "zoom") state.zoom = !state.zoom;
  else if (id === "restart") startLevel(state.levelIndex);
  else if (id === "pause" || id === "resume") togglePause();
  else if (id === "mute") { state.muted = !state.muted; saveProgress(); }
  else if (id === "title") state.screen = "title";
}
function togglePause() {
  if (state.screen === "play") {
    state.elapsedBefore += (performance.now() - state.startedAt) / 1000;
    state.screen = "pause";
  } else if (state.screen === "pause") {
    state.startedAt = performance.now();
    state.screen = "play";
  }
}
canvas.addEventListener("pointermove", (event) => {
  const p = canvasPoint(event);
  const hit = panelAt(p.x, p.y);
  state.mouse = { x: p.x, y: p.y, panel: hit ? hit.side : -1 };
});
canvas.addEventListener("pointerleave", () => { state.mouse.panel = -1; });
canvas.addEventListener("pointerdown", (event) => {
  canvas.focus();
  const p = canvasPoint(event);
  const btn = state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { pressButton(btn.id); return; }
  const hit = panelAt(p.x, p.y);
  if (hit) markAt(hit.side, hit.px, hit.py);
});
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (state.screen === "title" && (key === "enter" || key === " ")) { pressButton("play"); return; }
  if (key === "escape" || key === "p") { togglePause(); return; }
  if (key === "m") { state.muted = !state.muted; saveProgress(); return; }
  if (state.screen !== "play") {
    if (key === "enter" && state.screen === "levelDone") pressButton("next");
    if (key === "enter" && state.screen === "done") pressButton("again");
    return;
  }
  const step = event.shiftKey ? 26 : 12;
  if (key === "arrowleft" || key === "a") { state.cursor.x = Math.max(8, state.cursor.x - step); state.cursor.shown = true; }
  else if (key === "arrowright" || key === "d") { state.cursor.x = Math.min(PANEL_W - 8, state.cursor.x + step); state.cursor.shown = true; }
  else if (key === "arrowup" || key === "w") { state.cursor.y = Math.max(8, state.cursor.y - step); state.cursor.shown = true; }
  else if (key === "arrowdown" || key === "s") { state.cursor.y = Math.min(PANEL_H - 8, state.cursor.y + step); state.cursor.shown = true; }
  else if (key === "q" || key === "tab") { event.preventDefault(); state.cursor.panel = 1 - state.cursor.panel; state.cursor.shown = true; }
  else if (key === "enter" || key === " ") markAt(state.cursor.panel, state.cursor.x, state.cursor.y);
  else if (key === "h") useHint();
  else if (key === "r") startLevel(state.levelIndex);
  else if (key === "z") state.zoom = !state.zoom;
});

/* ---------- screenshot staging + a small test hook ---------- */
(function stageFromQuery() {
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  if (shot === "play1" || shot === "play2" || shot === "done") {
    const index = shot === "play2" ? 4 : 0;
    startLevel(index);
    const preFound = shot === "done" ? 7 : 3;
    level().diffs.slice(0, preFound).forEach((d) => state.found.add(d.id));
    state.correct = preFound;
    state.clicks = preFound + (shot === "done" ? 1 : 0);
    state.levelScore = preFound * 175;
    state.combo = preFound;
    state.bestCombo = preFound;
    state.elapsedBefore = shot === "play2" ? 83 : 47;
    state.startedAt = performance.now();
    if (shot === "done") {
      state.finishedSeconds = 74;
      state.stars[0] = 3;
      state.score = state.levelScore;
      state.levelScore = 0;
      state.screen = "levelDone";
    } else {
      say("Found: " + level().diffs[preFound - 1].label);
      state.messageUntil = performance.now() + 60000;
    }
  }
})();
window.__twin = { state, startLevel, markAt, useHint, LEVELS };
requestAnimationFrame(draw);
