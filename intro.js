/* octagon system / RewritEx — analyze_race v1.2.1 (intro.js) */
(function () {
  "use strict";
  const PAL = { "1": "#38bdf8", "2": "#bae6fd", "3": "#070b14" };

  /* 32x32 座標生成：繊細なミルククラウン（左右8本の細いスジ＋先端に丸い水玉） */
  function getCrownPts() {
    const pts = [];
    function put(x, y, c) { pts.push({ x: x, y: y, c: PAL[c] }); }
    function ball(cx, cy) { put(cx, cy, "2"); put(cx + 1, cy, "2"); put(cx, cy + 1, "2"); put(cx + 1, cy + 1, "2"); }
    for (let x = 6; x <= 25; x++) put(x, 22, "1");
    for (let x = 8; x <= 23; x++) put(x, 23, "1");
    for (let x = 11; x <= 20; x++) put(x, 20, "1");
    const stems = [
      { sx: 5, sy: 21, ex: 4, ey: 13 },
      { sx: 26, sy: 21, ex: 26, ey: 13 },
      { sx: 8, sy: 21, ex: 6, ey: 10 },
      { sx: 23, sy: 21, ex: 24, ey: 10 },
      { sx: 11, sy: 20, ex: 10, ey: 12 },
      { sx: 20, sy: 20, ex: 21, ey: 12 },
      { sx: 13, sy: 20, ex: 12, ey: 14 },
      { sx: 18, sy: 20, ex: 19, ey: 14 }
    ];
    for (let i = 0; i < stems.length; i++) {
      const s = stems.at(i);
      const steps = Math.abs(s.ey - s.sy);
      for (let t = 0; t <= steps; t++) {
        const x = Math.round(s.sx + (s.ex - s.sx) * (t / steps));
        const y = s.sy - t;
        put(x, y, "1");
      }
      ball(s.ex, s.ey - 2);
    }
    return pts;
  }

  /* 1番最初の可愛いタコ（16x16）ベース＋真ん中2本の脚を自然に長くしたロゴ */
  const LOGO_HALF = [
    "00001111","00010000","00100000","01000222",
    "10002222","10022222","10022322","10022322",
    "10022222","10002222","10020220","10202020",
    "01020020","00100020","00010000","00001111"
  ];
  function getLogoPts() {
    const pts = [];
    for (let y = 0; y < 16; y++) {
      const h = LOGO_HALF.at(y);
      const row = h + h.split("").reverse().join("");
      for (let x = 0; x < 16; x++) {
        const c = row.charAt(x);
        if (c === "0") continue;
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            pts.push({ x: x * 2 + dx, y: y * 2 + dy, c: PAL[c] });
          }
        }
      }
    }
    return pts;
  }

  /* ローディング用の可愛いミニタコ（16x16） */
  const MINI_HALF = [
    "00000222","00002222","00022222","00022322",
    "00022322","00022222","00002222","00020220",
    "00202020","00020202"
  ];
  function playLogoDrop() {
    const cv = document.getElementById("logoCanvas");
    const wrap = document.getElementById("logoWrap");
    const head = document.getElementById("loginHead");
    const menu = document.getElementById("menuTop");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const crownPts = getCrownPts();
    const logoPts = getLogoPts();

    const morph = [];
    const maxLen = Math.max(crownPts.length, logoPts.length);
    for (let i = 0; i < maxLen; i++) {
      const sp = crownPts.at(i % crownPts.length);
      const ep = logoPts.at(i % logoPts.length);
      morph.push({ sx: sp.x, sy: sp.y, ex: ep.x, ey: ep.y, c: ep.c, dx: ((i * 11) % 23) - 11, dy: ((i * 7) % 19) - 9 });
    }

    const rain = [];
    for (let i = 0; i < 36; i++) {
      const fine = i >= 8;
      rain.push({ x: (i * 7 + 3) % 26 + 3, y: -3, vy: fine ? 1.8 : 0.75, wait: fine ? 34 + (i - 8) * 1.4 : i * 5, fine: fine });
    }
    let step = 0, lastTs = 0, bigY = -4;

    function frame(ts) {
      if (ts - lastTs < 40) { requestAnimationFrame(frame); return; }
      lastTs = ts;
      ctx.clearRect(0, 0, 32, 32);

      if (step < 74) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
        ctx.fillRect(4, 25, 24, 3);
        for (let i = 0; i < rain.length; i++) {
          const r = rain.at(i);
          if (step < r.wait || r.done) continue;
          r.y += r.vy;
          ctx.fillStyle = r.fine ? "#7dd3fc" : "#38bdf8";
          ctx.fillRect(r.x, Math.floor(r.y), r.fine ? 1 : 2, r.fine ? 3 : 2);
          if (r.y >= 25) r.done = true;
        }
      } else if (step < 94) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
        ctx.fillRect(4, 25, 24, 3);
        if (bigY < 22) bigY += 1.4;
        ctx.fillStyle = "#bae6fd";
        ctx.fillRect(15, Math.floor(bigY), 3, 3);
      } else if (step < 134) {
        for (let i = 0; i < crownPts.length; i++) {
          const p = crownPts.at(i);
          ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 1, 1);
        }
      } else if (step < 172) {
        const t = (step - 134) / 38;
        const scatter = Math.sin(t * Math.PI);
        for (let i = 0; i < morph.length; i++) {
          const m = morph.at(i);
          const x = Math.round(m.sx + (m.ex - m.sx) * t + m.dx * scatter);
          const y = Math.round(m.sy + (m.ey - m.sy) * t + m.dy * scatter);
          if (x >= 0 && x < 32 && y >= 0 && y < 32) { ctx.fillStyle = m.c; ctx.fillRect(x, y, 1, 1); }
        }
      } else if (step < 192) {
        for (let i = 0; i < logoPts.length; i++) {
          const p = logoPts.at(i);
          ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 1, 1);
        }
      } else {
        for (let i = 0; i < logoPts.length; i++) {
          const p = logoPts.at(i);
          ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 1, 1);
        }
        wrap.classList.add("is-bg");
        head.classList.remove("is-intro");
        setTimeout(function () { menu.classList.remove("is-intro"); }, 450);
        return;
      }
      step++;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function drawWatermark() {
    const cv = document.getElementById("wmCanvas");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const pts = getLogoPts();
    for (let i = 0; i < pts.length; i++) {
      const p = pts.at(i);
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 1, 1);
    }
  }

  function playOctoLoad(canvasId, onEnd) {
    const cv = document.getElementById(canvasId);
    if (!cv) { onEnd(); return; }
    const ctx = cv.getContext("2d");
    const grid = [];
    for (let y = 0; y < 10; y++) {
      const h = MINI_HALF.at(y);
      grid.push(h + h.split("").reverse().join(""));
    }
    let tick = 0, last = 0;
    function drawMini(ox, oy, bob, spin) {
      for (let y = 0; y < 10; y++) {
        for (let x = 3; x < 13; x++) {
          const c = grid.at(y).charAt(x);
          if (c === "0") continue;
          if (y >= 7 && bob && (x + tick) % 2 === 0) continue;
          const dx = spin ? (15 - x) : x;
          ctx.fillStyle = PAL[c];
          ctx.fillRect(ox + dx - 3, oy + y + (bob ? -1 : 0), 1, 1);
        }
      }
    }
    function frame(ts) {
      if (ts - last < 135) { requestAnimationFrame(frame); return; }
      last = ts;
      ctx.clearRect(0, 0, 48, 16);
      const bob = tick % 2 === 0;
      if (tick < 6) {
        drawMini(4 + tick * 2, 3, bob, false);
      } else if (tick < 11) {
        drawMini(6, 3, bob, false); drawMini(19, 3, !bob, false); drawMini(32, 3, bob, false);
      } else {
        const spin = tick % 2 === 1;
        drawMini(6, 3, false, spin); drawMini(19, 3, true, !spin); drawMini(32, 3, false, spin);
      }
      tick++;
      if (tick < 16) requestAnimationFrame(frame);
      else onEnd();
    }
    requestAnimationFrame(frame);
  }

  window.OctIntro = { playLogoDrop: playLogoDrop, drawWatermark: drawWatermark, playOctoLoad: playOctoLoad };
})();
