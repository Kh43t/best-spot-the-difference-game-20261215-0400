"use strict";
/* Twin Windows engine: two painted windows, eight quiet lies in each. */
(function () {
  const { PW, PH, SCENES } = window.TwinArt;
  const cv = document.getElementById("board");
  const ctx = cv.getContext("2d");
  const W = 1280, H = 720;
  const PANEL_Y = 116, LEFT_X = 26, RIGHT_X = W - 26 - PW;
  const params = new URLSearchParams(location.search);
  const shotMode = params.get("shot") || "";

  const S = {
    mode: "title", scene: 0, found: new Set(), hints: 3, hintId: null, hintUntil: 0,
    score: 0, combo: 0, bestCombo: 0, mistakes: 0, startedAt: 0, elapsed: 0,
    paused: false, muted: false, magnifier: true, mouse: null, cursor: { x: 300, y: 235, side: 0 },
    shakeUntil: 0, flash: null, stars: {}, lastTick: performance.now(), frozen: 0,
  };
  try { S.stars = JSON.parse(localStorage.getItem("twin-windows-stars") || "{}"); } catch (e) { S.stars = {}; }

  /* offscreen renders of the two windows, painted once per scene */
  const leftArt = document.createElement("canvas");
  const rightArt = document.createElement("canvas");
  leftArt.width = rightArt.width = PW * 2;
  leftArt.height = rightArt.height = PH * 2;
  function paintPanels() {
    const scene = SCENES[S.scene];
    for (const [cvEl, altered] of [[leftArt, new Set()], [rightArt, new Set(scene.diffs.map(d => d.id))]]) {
      const c = cvEl.getContext("2d");
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, PW, PH);
      scene.paint(c, altered);
    }
  }

  /* ---------- sound: tiny synth chimes, no assets ---------- */
  let audio = null;
  function tone(freq, at, dur, type, gain) {
    if (S.muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime + at;
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type || "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* silence is also a sound */ }
  }
  const sfx = {
    found() { tone(880, 0, 0.22); tone(1318, 0.07, 0.3); tone(1760, 0.14, 0.34, "triangle", 0.07); },
    wrong() { tone(196, 0, 0.24, "triangle", 0.1); tone(147, 0.05, 0.3, "triangle", 0.09); },
    hint() { tone(1174, 0, 0.18, "triangle", 0.08); tone(1568, 0.09, 0.24, "triangle", 0.08); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.42, "triangle", 0.11)); },
    click() { tone(660, 0, 0.08, "triangle", 0.05); },
  };

  /* ---------- flow ---------- */
  function startScene(i) {
    S.scene = i; S.found = new Set(); S.hints = 3; S.hintId = null;
    S.combo = 0; S.bestCombo = 0; S.mistakes = 0; S.elapsed = 0; S.flash = null;
    S.startedAt = performance.now(); S.paused = false; S.mode = "play";
    S.cursor = { x: 300, y: 235, side: 0 };
    paintPanels();
  }
  function remaining() { return SCENES[S.scene].diffs.length - S.found.size; }
  function finishScene() {
    S.mode = "done";
    const secs = S.elapsed;
    const stars = secs < 150 && S.mistakes <= 2 ? 3 : secs < 280 && S.mistakes <= 6 ? 2 : 1;
    S.lastStars = stars;
    S.score += stars * 150;
    if (!S.stars[S.scene] || S.stars[S.scene] < stars) {
      S.stars[S.scene] = stars;
      try { localStorage.setItem("twin-windows-stars", JSON.stringify(S.stars)); } catch (e) {}
    }
    sfx.win();
  }
  function markAt(px, py) {
    if (S.mode !== "play" || S.paused) return;
    const scene = SCENES[S.scene];
    const hit = scene.diffs.find(d => !S.found.has(d.id) &&
      Math.hypot(d.x - px, d.y - py) <= d.r + 12);
    if (hit) {
      S.found.add(hit.id);
      S.combo += 1; S.bestCombo = Math.max(S.bestCombo, S.combo);
      S.score += 100 + (S.combo - 1) * 25;
      S.flash = { x: hit.x, y: hit.y, ok: true, until: performance.now() + 650 };
      if (S.hintId === hit.id) S.hintId = null;
      sfx.found();
      if (remaining() === 0) finishScene();
    } else {
      S.mistakes += 1; S.combo = 0;
      S.elapsed += 5; S.startedAt -= 5000;
      S.score = Math.max(0, S.score - 50);
      S.shakeUntil = performance.now() + 320;
      S.flash = { x: px, y: py, ok: false, until: performance.now() + 480 };
      sfx.wrong();
    }
  }
  function useHint() {
    if (S.mode !== "play" || S.paused || S.hints <= 0) return;
    const left = SCENES[S.scene].diffs.filter(d => !S.found.has(d.id));
    if (!left.length) return;
    S.hints -= 1;
    S.hintId = left[Math.floor(Math.random() * left.length)].id;
    S.hintUntil = performance.now() + 2600;
    sfx.hint();
  }

  /* ---------- drawing helpers ---------- */
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(str, x, y, size, color, align, weight) {
    ctx.fillStyle = color;
    ctx.font = (weight || "bold") + " " + size + "px Georgia, serif";
    ctx.textAlign = align || "center"; ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }
  function roomBackdrop() {
    const g = ctx.createRadialGradient(W / 2, 210, 120, W / 2, 380, 880);
    g.addColorStop(0, "#4a2b57"); g.addColorStop(0.6, "#2b1838"); g.addColorStop(1, "#170d22");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,225,170,0.05)";
    for (let i = 0; i < 46; i++) {
      const x = (i * 173) % W, y = (i * 97) % H;
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  function drawWindow(art, x, y, w, h, now) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
    const frame = ctx.createLinearGradient(x, y, x, y + h);
    frame.addColorStop(0, "#8a6238"); frame.addColorStop(0.5, "#6b4a2a"); frame.addColorStop(1, "#4f3520");
    ctx.fillStyle = frame; rr(x - 9, y - 9, w + 18, h + 18, 12); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255,214,150,0.65)"; ctx.lineWidth = 2;
    rr(x - 9, y - 9, w + 18, h + 18, 12); ctx.stroke();
    ctx.save();
    rr(x, y, w, h, 6); ctx.clip();
    ctx.drawImage(art, x, y, w, h);
    /* a whisper of glass */
    const glass = ctx.createLinearGradient(x, y, x + w, y + h);
    glass.addColorStop(0, "rgba(255,255,255,0.10)");
    glass.addColorStop(0.35, "rgba(255,255,255,0.0)");
    glass.addColorStop(1, "rgba(255,255,255,0.05)");
    ctx.fillStyle = glass; ctx.fillRect(x, y, w, h);
    ctx.restore();
    void now;
  }
  function drawMarkers(x, now) {
    const scene = SCENES[S.scene];
    for (const d of scene.diffs) {
      if (!S.found.has(d.id)) continue;
      const pulse = 1 + Math.sin(now / 280) * 0.06;
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
      ctx.shadowColor = "rgba(255,190,80,0.8)"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(x + d.x, PANEL_Y + d.y, d.r * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#2e9e5b";
      ctx.beginPath(); ctx.arc(x + d.x + d.r * 0.72, PANEL_Y + d.y - d.r * 0.72, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + d.x + d.r * 0.72 - 5, PANEL_Y + d.y - d.r * 0.72);
      ctx.lineTo(x + d.x + d.r * 0.72 - 1, PANEL_Y + d.y - d.r * 0.72 + 4);
      ctx.lineTo(x + d.x + d.r * 0.72 + 6, PANEL_Y + d.y - d.r * 0.72 - 5);
      ctx.stroke();
    }
    if (S.hintId && now < S.hintUntil) {
      const d = scene.diffs.find(v => v.id === S.hintId);
      if (d) {
        ctx.strokeStyle = "rgba(125,230,255," + (0.55 + Math.sin(now / 130) * 0.4) + ")";
        ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.arc(x + d.x, PANEL_Y + d.y, d.r + 16 + Math.sin(now / 160) * 5, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (S.flash && now < S.flash.until && S.flash.ok) {
      const t = Math.max(0, Math.min(1, 1 - (S.flash.until - now) / 650));
      ctx.strokeStyle = "rgba(255,240,190," + (1 - t) + ")"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(x + S.flash.x, PANEL_Y + S.flash.y, 14 + t * 52, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const buttons = [];
  function button(id, x, y, w, label, sub) {
    buttons.push({ id, x, y, w, h: 44 });
    const hov = S.mouse && S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + 44;
    ctx.fillStyle = hov ? "#6b4470" : "#4a2f52";
    rr(x, y, w, 44, 11); ctx.fill();
    ctx.strokeStyle = "rgba(255,214,150,0.55)"; ctx.lineWidth = 1.6;
    rr(x, y, w, 44, 11); ctx.stroke();
    text(label, x + w / 2, y + (sub ? 16 : 22), 17, "#ffe9c4");
    if (sub) text(sub, x + w / 2, y + 33, 11.5, "#cdb8dd", "center", "normal");
  }
  function fmtTime(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  function drawPlay(now) {
    const scene = SCENES[S.scene];
    let shake = 0;
    if (now < S.shakeUntil) shake = Math.sin(now / 24) * 5;
    /* header */
    text("TWIN WINDOWS", 34, 40, 21, "#ffd9a0", "left");
    text(scene.name + "  ·  " + (S.scene + 1) + " of " + SCENES.length, 34, 70, 16, "#cdb8dd", "left", "normal");
    /* the counter the whole game hangs on */
    ctx.fillStyle = "rgba(23,13,34,0.72)";
    rr(W / 2 - 168, 16, 336, 78, 16); ctx.fill();
    ctx.strokeStyle = "rgba(255,214,150,0.7)"; ctx.lineWidth = 2;
    rr(W / 2 - 168, 16, 336, 78, 16); ctx.stroke();
    text(remaining() + " left", W / 2, 46, 40, "#ffe9a8");
    for (let i = 0; i < scene.diffs.length; i++) {
      ctx.fillStyle = i < S.found.size ? "#ffd166" : "rgba(205,184,221,0.35)";
      ctx.beginPath(); ctx.arc(W / 2 - 63 + i * 18, 80, 5.4, 0, Math.PI * 2); ctx.fill();
    }
    text("Time " + fmtTime(S.elapsed), W - 34, 36, 19, "#ffe9c4", "right");
    text("Score " + S.score + (S.combo > 1 ? "   Combo ×" + S.combo : ""), W - 34, 66, 16, "#cdb8dd", "right", "normal");
    /* windows */
    drawWindow(leftArt, LEFT_X + shake, PANEL_Y, PW, PH, now);
    drawWindow(rightArt, RIGHT_X + shake, PANEL_Y, PW, PH, now);
    drawMarkers(LEFT_X + shake, now);
    drawMarkers(RIGHT_X + shake, now);
    if (S.flash && now < S.flash.until && !S.flash.ok) {
      ctx.strokeStyle = "rgba(255,110,110,0.95)"; ctx.lineWidth = 5; ctx.lineCap = "round";
      const fx = (S.cursor.side ? RIGHT_X : LEFT_X) + S.flash.x, fy = PANEL_Y + S.flash.y;
      ctx.beginPath();
      ctx.moveTo(fx - 13, fy - 13); ctx.lineTo(fx + 13, fy + 13);
      ctx.moveTo(fx + 13, fy - 13); ctx.lineTo(fx - 13, fy + 13);
      ctx.stroke();
    }
    /* keyboard reticle */
    if ((!S.mouse || S.mouseStale) && !shotMode) {
      const cx = (S.cursor.side ? RIGHT_X : LEFT_X) + S.cursor.x, cy = PANEL_Y + S.cursor.y;
      ctx.strokeStyle = "rgba(255,240,190,0.95)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy); ctx.lineTo(cx - 9, cy);
      ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 25, cy);
      ctx.moveTo(cx, cy - 25); ctx.lineTo(cx, cy - 9);
      ctx.moveTo(cx, cy + 9); ctx.lineTo(cx, cy + 25);
      ctx.stroke();
    }
    /* magnifier lens follows the pointer */
    if (S.magnifier && S.mouse && !S.mouseStale && S.mode === "play" && !S.paused) {
      const m = S.mouse;
      const side = m.x >= RIGHT_X && m.x <= RIGHT_X + PW ? 1 : m.x >= LEFT_X && m.x <= LEFT_X + PW ? 0 : -1;
      if (side >= 0 && m.y >= PANEL_Y && m.y <= PANEL_Y + PH) {
        const px = m.x - (side ? RIGHT_X : LEFT_X), py = m.y - PANEL_Y;
        const art = side ? rightArt : leftArt, R = 74, zoom = 2.1;
        ctx.save();
        ctx.beginPath(); ctx.arc(m.x, m.y, R, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(art, (px - R / zoom) * 2, (py - R / zoom) * 2, (R * 2 / zoom) * 2, (R * 2 / zoom) * 2,
          m.x - R, m.y - R, R * 2, R * 2);
        ctx.restore();
        ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
        ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(m.x, m.y, R, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 9; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(m.x + R * 0.72, m.y + R * 0.72); ctx.lineTo(m.x + R * 1.08, m.y + R * 1.08); ctx.stroke();
      }
    }
    /* footer controls */
    buttons.length = 0;
    button("hint", 34, 640, 196, "Hint  (" + S.hints + " left)", "press H");
    button("lens", 246, 640, 196, "Lens " + (S.magnifier ? "on" : "off"), "press Z");
    button("restart", 458, 640, 196, "Restart scene", "press R");
    button("pause", 670, 640, 196, S.paused ? "Resume" : "Pause", "press Esc");
    button("sound", 882, 640, 170, S.muted ? "Sound off" : "Sound on", "press M");
    button("menu", 1068, 640, 178, "All windows", "choose a scene");
    text("Click either window where the two pictures disagree. A wrong click costs 5 seconds.",
      W / 2, 706, 14.5, "#a98fc0", "center", "normal");
    if (S.paused) {
      ctx.fillStyle = "rgba(17,9,26,0.72)"; ctx.fillRect(0, 0, W, H);
      text("Paused", W / 2, 322, 54, "#ffe9a8");
      text("The windows are waiting. Press Esc or Resume to keep looking.", W / 2, 372, 19, "#e8dcf5", "center", "normal");
    }
  }

  function drawTitle(now) {
    /* two mini windows previewing the first scene */
    const mw = 470, mh = mw * PH / PW;
    drawWindow(leftArt, W / 2 - mw - 26, 196, mw, mh, now);
    drawWindow(rightArt, W / 2 + 26, 196, mw, mh, now);
    ctx.save();
    ctx.translate(W / 2 - mw - 26, 196); ctx.scale(mw / PW, mh / PH);
    ctx.translate(-LEFT_X, -PANEL_Y);
    drawMarkers(LEFT_X, now);
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2 + 26, 196); ctx.scale(mw / PW, mh / PH);
    ctx.translate(-RIGHT_X, -PANEL_Y);
    drawMarkers(RIGHT_X, now);
    ctx.restore();
    text("TWIN WINDOWS", W / 2, 78, 62, "#ffe9a8");
    text("Two windows onto the same small world — eight details disagree in each scene.",
      W / 2, 128, 20, "#e8dcf5", "center", "normal");
    text("Find all eight. Click either picture. Mind the clock.", W / 2, 158, 17, "#cdb8dd", "center", "normal");
    buttons.length = 0;
    const cardW = 284, gap = 18, x0 = W / 2 - (cardW * 4 + gap * 3) / 2;
    SCENES.forEach((scene, i) => {
      const x = x0 + i * (cardW + gap), y = 596;
      buttons.push({ id: "scene" + i, x, y, w: cardW, h: 86 });
      const hov = S.mouse && S.mouse.x >= x && S.mouse.x <= x + cardW && S.mouse.y >= y && S.mouse.y <= y + 86;
      ctx.fillStyle = hov ? "#6b4470" : "#3d2749";
      rr(x, y, cardW, 86, 13); ctx.fill();
      ctx.strokeStyle = "rgba(255,214,150,0.6)"; ctx.lineWidth = 1.8;
      rr(x, y, cardW, 86, 13); ctx.stroke();
      text(scene.name, x + cardW / 2, y + 26, 19, "#ffe9c4");
      const stars = S.stars[i] || 0;
      text(stars ? "★".repeat(stars) + "☆".repeat(3 - stars) : "8 differences", x + cardW / 2, y + 54, 16,
        stars ? "#ffd166" : "#cdb8dd", "center", "normal");
    });
    text("Keyboard: arrows or WASD aim, Enter marks, Q swaps window, H hint, Z lens, R restart, Esc pause, M sound.",
      W / 2, 704, 14.5, "#a98fc0", "center", "normal");
  }

  function drawDone(now) {
    drawPlay(now);
    ctx.fillStyle = "rgba(17,9,26,0.66)"; ctx.fillRect(0, 0, W, H);
    const bw = 560, bh = 420, bx = W / 2 - bw / 2, by = 132;
    ctx.fillStyle = "#2e1c3d"; rr(bx, by, bw, bh, 20); ctx.fill();
    ctx.strokeStyle = "rgba(255,214,150,0.75)"; ctx.lineWidth = 2.4;
    rr(bx, by, bw, bh, 20); ctx.stroke();
    const last = S.scene === SCENES.length - 1;
    text(last ? "Every window agrees" : "Scene complete", W / 2, by + 58, 40, "#ffe9a8");
    text(SCENES[S.scene].name + " — all eight differences found", W / 2, by + 98, 17, "#cdb8dd", "center", "normal");
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < (S.lastStars || 1) ? "#ffd166" : "rgba(205,184,221,0.3)";
      ctx.font = "54px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("★", W / 2 - 72 + i * 72, by + 152);
    }
    const acc = Math.round(8 / Math.max(1, 8 + S.mistakes) * 100);
    text("Time  " + fmtTime(S.elapsed) + "      Accuracy  " + acc + "%", W / 2, by + 208, 20, "#e8dcf5", "center", "normal");
    text("Best combo  ×" + Math.max(1, S.bestCombo) + "      Score  " + S.score, W / 2, by + 242, 20, "#e8dcf5", "center", "normal");
    buttons.length = 0;
    if (!last) button("next", W / 2 - 250, by + 292, 240, "Next window", SCENES[S.scene + 1].name);
    button("again", last ? W / 2 - 250 : W / 2 + 10, by + 292, 240, "Play again", "same scene, faster");
    if (last) button("menu", W / 2 + 10, by + 292, 240, "All windows", "choose a scene");
    text(last ? "Four scenes, thirty-two quiet lies, all caught." : "The next window is already lit.",
      W / 2, by + 378, 15.5, "#a98fc0", "center", "normal");
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - S.lastTick) / 1000);
    S.lastTick = now;
    if (S.mode === "play" && !S.paused && !shotMode) S.elapsed += dt;
    if (shotMode) { /* staged frames hold still for the camera */ }
    roomBackdrop();
    if (S.mode === "title") drawTitle(now);
    else if (S.mode === "done") drawDone(now);
    else drawPlay(now);
    requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  function toBoard(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  cv.addEventListener("pointermove", e => { S.mouse = toBoard(e); S.mouseStale = false; });
  cv.addEventListener("pointerleave", () => { S.mouseStale = true; });
  cv.addEventListener("pointerdown", e => {
    const p = toBoard(e); S.mouse = p; S.mouseStale = false;
    for (const b of buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        pressButton(b.id); return;
      }
    }
    if (S.mode === "play" && !S.paused && p.y >= PANEL_Y && p.y <= PANEL_Y + PH) {
      if (p.x >= LEFT_X && p.x <= LEFT_X + PW) { S.cursor.side = 0; markAt(p.x - LEFT_X, p.y - PANEL_Y); }
      else if (p.x >= RIGHT_X && p.x <= RIGHT_X + PW) { S.cursor.side = 1; markAt(p.x - RIGHT_X, p.y - PANEL_Y); }
    }
  });
  function pressButton(id) {
    sfx.click();
    if (id.startsWith("scene")) startScene(Number(id.slice(5)));
    else if (id === "hint") useHint();
    else if (id === "lens") S.magnifier = !S.magnifier;
    else if (id === "restart" || id === "again") startScene(S.scene);
    else if (id === "pause") S.paused = !S.paused;
    else if (id === "sound") S.muted = !S.muted;
    else if (id === "menu") { S.mode = "title"; S.scene = 0; S.found = new Set([0, 2, 5].map(i => SCENES[0].diffs[i].id)); paintPanels(); }
    else if (id === "next") startScene(Math.min(SCENES.length - 1, S.scene + 1));
  }
  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    if (S.mode === "title" && ["1", "2", "3", "4"].includes(k)) { startScene(Number(k) - 1); return; }
    if (k === "m") { S.muted = !S.muted; return; }
    if (S.mode === "done" && (k === "enter" || k === " ")) {
      pressButton(S.scene === SCENES.length - 1 ? "menu" : "next"); return;
    }
    if (S.mode !== "play") return;
    const step = e.shiftKey ? 26 : 13;
    if (k === "arrowleft" || k === "a") S.cursor.x = Math.max(8, S.cursor.x - step);
    else if (k === "arrowright" || k === "d") S.cursor.x = Math.min(PW - 8, S.cursor.x + step);
    else if (k === "arrowup" || k === "w") S.cursor.y = Math.max(8, S.cursor.y - step);
    else if (k === "arrowdown" || k === "s") S.cursor.y = Math.min(PH - 8, S.cursor.y + step);
    else if (k === "q") S.cursor.side = 1 - S.cursor.side;
    else if (k === "enter" || k === " ") markAt(S.cursor.x, S.cursor.y);
    else if (k === "h") useHint();
    else if (k === "z") S.magnifier = !S.magnifier;
    else if (k === "r") startScene(S.scene);
    else if (k === "escape" || k === "p") S.paused = !S.paused;
    else return;
    S.mouseStale = true;
    e.preventDefault();
  });

  /* ---------- staged frames for screenshots, plus a test handle ---------- */
  function stage() {
    S.scene = 0; S.found = new Set([0, 2, 5].map(i => SCENES[0].diffs[i].id));
    paintPanels();
    if (shotMode === "play1" || shotMode === "play2") {
      const idx = shotMode === "play1" ? 0 : 1;
      startScene(idx);
      S.found = new Set([0, 2, 5].map(i => SCENES[idx].diffs[i].id));
      S.score = 375; S.combo = 3; S.bestCombo = 3; S.elapsed = 64; S.hints = 2;
      S.mouseStale = true;
    } else if (shotMode === "done") {
      startScene(0);
      S.found = new Set(SCENES[0].diffs.map(d => d.id));
      S.elapsed = 96; S.mistakes = 1; S.bestCombo = 5; S.score = 1250;
      S.mode = "done"; S.lastStars = 3; S.mouseStale = true;
    }
  }
  stage();
  window.__twin = {
    state: () => ({ mode: S.mode, scene: S.scene, found: S.found.size, left: remaining(),
      score: S.score, mistakes: S.mistakes, hints: S.hints, paused: S.paused }),
    start: i => startScene(i),
    tapDiff: i => { const d = SCENES[S.scene].diffs[i]; markAt(d.x, d.y); },
    tapAt: (x, y) => markAt(x, y),
    hint: () => useHint(),
    scenes: SCENES.map(s => ({ name: s.name, diffs: s.diffs.length })),
  };
  requestAnimationFrame(frame);
})();
