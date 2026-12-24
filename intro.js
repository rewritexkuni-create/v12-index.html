/* octagon system / RewritEx — analyze_race v1.2.1 (intro.js) */
(function () {
  "use strict";
  const MONO = { "1": "#94a3b8", "2": "#f8fafc", "3": "#070b14" };
  const COLOR = { "1": "#38bdf8", "2": "#bae6fd", "3": "#070b14" };

  /* ミルククラウン（丸いお椀の底＋楕円の縁＋楕円状に並ぶ8個の球） */
  function getCrownPts() {
    const pts = [];
    function put(x, y, c) { pts.push({ x: x, y: y, c: MONO[c] }); }
    function ball(cx, cy) { put(cx, cy, "2"); put(cx + 1, cy, "2"); put(cx, cy + 1, "2"); put(cx + 1, cy + 1, "2"); }

    /* 下へ丸く膨らむお椀の底 */
    for (let x = 11; x <= 20; x++) put(x, 25, "1");
    for (let x = 9; x <= 22; x++) put(x, 24, "1");
    for (let x = 7; x <= 24; x++) put(x, 23, "1");
    for (let x = 6; x <= 25; x++) put(x, 22, "1");

    /* 楕円の輪っか（奥側と手前側） */
    for (let x = 10; x <= 21; x++) put(x, 16, "1");
    put(8, 17, "1"); put(9, 17, "1"); put(22, 17, "1"); put(23, 17, "1");
    put(6, 18, "1"); put(7, 18, "1"); put(24, 18, "1"); put(25, 18, "1");
    put(5, 19, "1"); put(26, 19, "1");
    put(5, 20, "1"); put(26, 20, "1");
    put(6, 21, "1"); put(25, 21, "1");
    for (let x = 10; x <= 21; x++) put(x, 22, "1");

    /* 楕円に沿ってぐるっと8方向に立つ細いスジ＋楕円状に並ぶ8個の球 */
    const crown8 = [
      { sx: 13, sy: 16, ex: 12, ey: 12, bx: 11, by: 9 },
      { sx: 18, sy: 16, ex: 19, ey: 12, bx: 19, by: 9 },
      { sx: 8,  sy: 17, ex: 6,  ey: 13, bx: 5,  by: 10 },
      { sx: 23, sy: 17, ex: 25, ey: 13, bx: 25, by: 10 },
      { sx: 5,  sy: 20, ex: 3,  ey: 17, bx: 2,  by: 14 },
      { sx: 26, sy: 20, ex: 28, ey: 17, bx: 28, by: 14 },
      { sx: 11, sy: 22, ex: 10, ey: 19, bx: 9,  by: 16 },
      { sx: 20, sy: 22, ex: 21, ey: 19, bx: 21, by: 16 }
    ];
    for (let i = 0; i < crown8.length; i++) {
      const r = crown8.at(i);
      const steps = Math.max(1, Math.abs(r.ey - r.sy));
      for (let t = 0; t <= steps; t++) {
        put(Math.round(r.sx + (r.ex - r.sx) * (t / steps)), r.sy - t, "1");
      }
      ball(r.bx, r.by);
    }
    return pts;
  }

  /* タコロゴ（目が1マス下・サイド非対称S字・真ん中2本が () カーブで長い＋八角形） */
  function getLogoPts(pal) {
    const pts = [];
    function put(x, y, c) { pts.push({ x: x, y: y, c: pal[c] }); }
    for (let i = 0; i < 12; i++) { put(10 + i, 2, "1"); put(10 + i, 29, "1"); }
    for (let i = 0; i < 8; i++) {
      put(9 - i, 3 + i, "1"); put(22 + i, 3 + i, "1");
      put(9 - i, 28 - i, "1"); put(22 + i, 28 - i, "1");
    }
    for (let i = 0; i < 10; i++) { put(2, 11 + i, "1"); put(29, 11 + i, "1"); }

    for (let y = 6; y <= 17; y++) {
      const hw = y === 6 ? 3 : (y === 7 ? 5 : (y <= 15 ? 6 : 5));
      for (let x = 16 - hw; x < 16 + hw; x++) put(x, y, "2");
    }
    for (let i = 0; i < pts.length; i++) {
      const p = pts.at(i);
      if ((p.y === 13 || p.y === 14) && (p.x === 12 || p.x === 13 || p.x === 18 || p.x === 19)) p.c = pal["3"];
    }
    const side = [
      [10,18],[9,19],[9,20],[10,21],[9,22],
      [21,18],[22,19],[21,20],[21,21],[22,22],
      [12,18],[11,19],[11,20],[12,21],[12,22],[11,23],
      [19,18],[20,19],[20,20],[19,21],[20,22],[20,23]
    ];
    for (let i = 0; i < side.length; i++) put(side.at(i).at(0), side.at(i).at(1), "2");

    const mid = [
      [14,18],[13,19],[13,20],[13,21],[13,22],[14,23],[14,24],[15,25],
      [17,18],[18,19],[18,20],[18,21],[18,22],[17,23],[17,24],[16,25]
    ];
    for (let i = 0; i < mid.length; i++) put(mid.at(i).at(0), mid.at(i).at(1), "2");
    return pts;
  }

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
    head.classList.add("is-intro");
    menu.classList.add("is-intro");
    const ctx = cv.getContext("2d");
    const crownPts = getCrownPts();
    const logoPts = getLogoPts(MONO);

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
        ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
        ctx.fillRect(4, 25, 24, 3);
        for (let i = 0; i < rain.length; i++) {
          const r = rain.at(i);
          if (step < r.wait || r.done) continue;
          r.y += r.vy;
          ctx.fillStyle = r.fine ? "#f8fafc" : "#94a3b8";
          ctx.fillRect(r.x, Math.floor(r.y), r.fine ? 1 : 2, r.fine ? 3 : 2);
          if (r.y >= 25) r.done = true;
        }
      } else if (step < 94) {
        ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
        ctx.fillRect(4, 25, 24, 3);
        if (bigY < 22) bigY += 1.4;
        ctx.fillStyle = "#f8fafc";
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
    const pts = getLogoPts(COLOR);
    for (let i = 0; i < pts.length; i++) {
      const p = pts.at(i);
      ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 1, 1);
    }
  }

  function playOctoLoad(isColor, onEnd) {
    const ov = document.getElementById("loadOv");
    const cv = document.getElementById("loadCanvas");
    if (!ov || !cv) { onEnd(); return; }
    ov.querySelector(".load-msg").style.color = isColor ? "#38bdf8" : "#f8fafc";
    ov.classList.remove("hidden");
    const ctx = cv.getContext("2d");
    const pal = isColor ? COLOR : MONO;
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
          ctx.fillStyle = pal[c];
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
