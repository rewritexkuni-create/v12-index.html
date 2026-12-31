/* octagon system / RewritEx — analyze_race v1.3 (common.js - 前半 MASTER対応) */
(function () {
  "use strict";

  var DEFAULT_GAS_URL = "https://script.google.com/macros/s/AKfycbz-81ep_ryP83YoT6G3tr8KJzXPAFOetaSlTTGFDmEONbfUyysGb_11q-4nbRCz_VQx/exec";

  var K = {
    AUTH: "oct_auth_v1",
    ID: "oct_active_id_v1",
    PLAN: "oct_plan_v1",
    REM: "oct_remain_v1",
    SWIM: "oct_swimmers_v1",
    FREE_YM: "oct_free_ym_v1",
    FREE_CNT: "oct_free_cnt_v1",
    LOGS: "oct_logs_v1",
    DRAFT: "oct_draft_sync_v1",
    BOOT: "oct_boot_v1",
    GAS: "oct_gas_url_v1"
  };

  function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function ssGet(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }
  function ssSet(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} }
  function parseJson(raw, fallback) {
    if (!raw) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }

  function getGasUrl() { return lsGet(K.GAS) || DEFAULT_GAS_URL; }

  var audioCtx = null;
  function playBeep(freq, dur) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq || 920;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.04));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + (dur || 0.04));
    } catch (e) {}
  }

  function isMeasurePage() {
    var p = location.pathname || "";
    return p.indexOf("15sprint") >= 0 || p.indexOf("25race") >= 0 || p.indexOf("50race") >= 0;
  }

  function getToolType() {
    var p = location.pathname || "";
    if (p.indexOf("15sprint") >= 0) return "15m";
    if (p.indexOf("25race") >= 0) return "25m";
    if (p.indexOf("50race") >= 0) return "50m";
    return "unknown";
  }

  function handleMeasureTap(e) {
    if (!isMeasurePage()) return;
    var t = e.target;
    while (t && t !== document) {
      if (t.id === "octCommonHeader" || t.id === "octCommonFooter") return;
      if (t.classList && t.classList.contains("btn-3d")) { playBeep(920, 0.04); return; }
      t = t.parentNode;
    }
  }

  document.addEventListener("touchstart", handleMeasureTap, { passive: true });
  document.addEventListener("mousedown", function (e) { if (!("ontouchstart" in window)) handleMeasureTap(e); });

  function getCurrentYM() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    return d.getFullYear() + "-" + (m.length < 2 ? "0" + m : m);
  }

  function getPlan() { return lsGet(K.PLAN) || "free"; }
  function isFreePlan() { return getPlan() === "free"; }
  function isMasterPlan() { return getPlan() === "master"; }

  function getTargetAccountId(swimmerId) {
    var list = parseJson(lsGet(K.SWIM), []);
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === swimmerId && list[i].account_id) return list[i].account_id;
    }
    var auth = parseJson(lsGet(K.AUTH), {});
    return auth.account_id || "";
  }
  function initStorage() {
    if (!lsGet(K.GAS)) lsSet(K.GAS, DEFAULT_GAS_URL);
    if (!lsGet(K.SWIM)) lsSet(K.SWIM, JSON.stringify([{ id: "OCT-0001" }]));
    if (!lsGet(K.ID)) lsSet(K.ID, "OCT-0001");
    if (!lsGet(K.PLAN)) lsSet(K.PLAN, "free");
    if (getPlan() === "lite" && lsGet(K.REM) === null) lsSet(K.REM, "7");
    var ym = getCurrentYM();
    if (lsGet(K.FREE_YM) !== ym) { lsSet(K.FREE_YM, ym); lsSet(K.FREE_CNT, "3"); }
  }

  function getRemainText() {
    var plan = getPlan();
    if (plan === "master") return "MASTER";
    if (plan === "free") return "今月残" + Math.max(0, parseInt(lsGet(K.FREE_CNT) || "0", 10)) + "回";
    if (plan === "lite") return "残" + Math.max(0, parseInt(lsGet(K.REM) || "0", 10)) + "回";
    return "";
  }

  function copyObj(target, src) {
    for (var key in src) {
      if (Object.prototype.hasOwnProperty.call(src, key)) target[key] = src[key];
    }
    return target;
  }

  function generateTxToken() {
    return "TX-" + Date.now() + "-" + Math.random().toString(36).substring(2, 8).toUpperCase();
  }

  function renderHeader() {
    var el = document.getElementById("octCommonHeader");
    if (!el) return;
    var list = parseJson(lsGet(K.SWIM), []);
    var cur = lsGet(K.ID) || "OCT-0001";
    var opts = "";
    for (var i = 0; i < list.length; i++) {
      var id = (list[i] && list[i].id) ? list[i].id : ("OCT-000" + (i + 1));
      var nameLabel = (list[i] && list[i].name) ? (" (" + list[i].name + ")") : "";
      opts += '<option value="' + id + '"' + (id === cur ? " selected" : "") + ">" + id + nameLabel + "</option>";
    }
    el.innerHTML =
      '<header class="common-header"><div class="header-left">' +
      '<button type="button" class="btn-guide-toggle" id="octGuideBtn">？操作ガイド</button>' +
      '<select class="header-id-select" id="octIdSel">' + opts + "</select>" +
      '<span class="header-remain" id="octRem">' + getRemainText() + "</span>" +
      '</div><a href="index.html" class="btn-top-link">TOPへ</a></header>' +
      '<div class="guide-overlay" id="octGuideBox"><div class="guide-title">操作ガイド</div><ul class="guide-list">' +
      "<li>動画を読み込み、通過ラインやストロークのタイミングでボタンを押して計測します。</li>" +
      "<li>枠タップで青枠選択 ➔ 上ボタン再押し上書き、またはダブルタップで数値修正できます。</li>" +
      "<li>画面下の「データと気づきをまとめる」で出力します。</li>" +
      '</ul><div class="guide-close-row"><button type="button" class="btn-guide-close" id="octGuideClose">閉じる</button></div></div>';

    var box = document.getElementById("octGuideBox");
    document.getElementById("octGuideBtn").onclick = function () { box.classList.toggle("is-open"); };
    document.getElementById("octGuideClose").onclick = function () { box.classList.remove("is-open"); };
    document.getElementById("octIdSel").onchange = function (e) { lsSet(K.ID, e.target.value); };
  }

  function syncStep2ToGas(data) {
    var gasUrl = getGasUrl();
    var auth = parseJson(lsGet(K.AUTH), null);
    if (!gasUrl || !auth || !window.fetch) return Promise.resolve({ ok: false });
    var swimmerId = lsGet(K.ID) || "OCT-0001";
    var bodyData = copyObj({ action: "sync_step2", account_id: getTargetAccountId(swimmerId) }, data);
    return fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(bodyData)
    }).then(function (r) { return r.json(); }).catch(function () { return { ok: false }; });
  }

  function fetchHistoryFromGas(swimmerId) {
    var gasUrl = getGasUrl();
    var plan = getPlan();
    if (!gasUrl || !swimmerId || !window.fetch) return Promise.resolve({ ok: false, logs: [] });
    return fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "get_history", swimmer_id: swimmerId, plan_type: plan })
    }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, logs: [] }; });
  }

  function playOctoSaving(msgText, onDone) {
    var ov = document.getElementById("octSaveLoadOv");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "octSaveLoadOv";
      ov.style.cssText = "position:fixed;inset:0;z-index:200;background:rgba(7,11,20,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;";
      ov.innerHTML =
        '<canvas id="octSaveLoadCv" width="48" height="16" style="image-rendering:pixelated;width:144px;height:48px;"></canvas>' +
        '<div id="octSaveLoadMsg" style="font-size:15px;font-weight:700;color:#38bdf8;letter-spacing:0.08em;"></div>';
      document.body.appendChild(ov);
    }
    var msgEl = document.getElementById("octSaveLoadMsg");
    if (msgEl) msgEl.textContent = msgText || "ボウケンノショニ カキコミチュウ...";
    ov.style.display = "flex";

    var cv = document.getElementById("octSaveLoadCv");
    var ctx = cv ? cv.getContext("2d") : null;
    var HALF = ["00000222", "00002222", "00022222", "00022322", "00022322", "00022222", "00002222", "00020220", "00202020", "00020202"];
    var PAL = { "2": "#bae6fd", "3": "#070b14" };
    var grid = [];
    for (var y = 0; y < 10; y++) {
      var h = HALF[y];
      grid.push(h + h.split("").reverse().join(""));
    }

    var tick = 0, last = 0, animFinished = false, apiFinished = false, apiRes = null;
    function drawMini(ox, oy, bob, spin) {
      if (!ctx) return;
      for (var y = 0; y < 10; y++) {
        for (var x = 3; x < 13; x++) {
          var c = grid[y].charAt(x);
          if (c === "0") continue;
          if (y >= 7 && bob && (x + tick) % 2 === 0) continue;
          var dx = spin ? (15 - x) : x;
          ctx.fillStyle = PAL[c];
          ctx.fillRect(ox + dx - 3, oy + y + (bob ? -1 : 0), 1, 1);
        }
      }
    }
    function tryFinish() { if (animFinished && apiFinished) { ov.style.display = "none"; if (onDone) onDone(apiRes); } }
    function frame(ts) {
      if (ts - last >= 120) {
        last = ts;
        if (ctx) {
          ctx.clearRect(0, 0, 48, 16);
          var bob = tick % 2 === 0;
          if (tick < 5) drawMini(4 + tick * 2, 3, bob, false);
          else if (tick < 10) { drawMini(6, 3, bob, false); drawMini(19, 3, !bob, false); drawMini(32, 3, bob, false); }
          else { var spin = tick % 2 === 1; drawMini(6, 3, false, spin); drawMini(19, 3, true, !spin); drawMini(32, 3, false, spin); }
        }
        tick++;
      }
      if (tick >= 12 && apiFinished) { animFinished = true; tryFinish(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return function completeApi(res) { apiRes = res; apiFinished = true; if (tick >= 12) { animFinished = true; tryFinish(); } };
  }

  function injectNextActions() {
    var sumText = document.getElementById("sumText");
    if (!sumText || !sumText.parentNode) return;
    var mdl = sumText.parentNode;

    var oldBox = document.getElementById("octNextActions");
    if (oldBox) oldBox.parentNode.removeChild(oldBox);

    var btns = mdl.querySelectorAll("button");
    var closeBtn = null;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent.indexOf("閉じる") >= 0 || btns[i].textContent.indexOf("解析を続ける") >= 0) closeBtn = btns[i];
    }

    if (isFreePlan()) {
      if (closeBtn) { closeBtn.style.display = ""; closeBtn.textContent = "閉じる"; }
      return;
    }

    if (closeBtn) closeBtn.style.display = "none";
    var box = document.createElement("div");
    box.id = "octNextActions";
    box.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:4px;";
    box.innerHTML =
      '<button type="button" class="btn-3d is-primary" id="octGoSync" style="width:100%">▶ 感覚を記録する</button>' +
      '<button type="button" class="btn-3d" id="octGoResult" style="width:100%">▶ 履歴とグラフへ移動</button>' +
      '<button type="button" class="btn-3d" id="octGoContinue" style="width:100%">解析を続ける</button>';
    mdl.appendChild(box);

    document.getElementById("octGoSync").onclick = function () { location.href = "syncnote.html"; };
    document.getElementById("octGoResult").onclick = function () { location.href = "result.html"; };
    document.getElementById("octGoContinue").onclick = function () {
      if (window.closeSum) window.closeSum();
      else { var ov = document.getElementById("sumOv"); if (ov) ov.style.display = "none"; }
    };
  }

  function renderFooter() {
    var el = document.getElementById("octCommonFooter");
    if (!el) return;
    el.innerHTML =
      '<footer class="common-footer"><div class="memo-block">' +
      '<label class="memo-label" for="octMemo">気づき・メモ</label>' +
      '<textarea id="octMemo" class="memo-textarea" placeholder="泳ぎの感覚や気づいた点を入力"></textarea></div>' +
      '<div class="footer-actions">' +
      '<button type="button" class="btn-3d is-primary" id="octSaveBtn">▶ データと気づきをまとめる</button>' +
      '<button type="button" class="btn-3d" id="octResetBtn">全リセット</button></div>' +
      '<div class="footer-notes">' +
      "<div>※1 時間は秒（s）、距離はメートル（m）、速度は秒速（m/s）です。数値欄をタップして修正できます。</div>" +
      "<div>※2 撮影位置や画角・角度により誤差が生じるため、計測値は参考値としてご活用ください。</div>" +
      "<div>※3 ヒントや数値傾向は一般的な参考例です。目的に合わせてご判断ください。</div></div>" +
      '<div class="footer-brand">octagon system / RewritEx — analyze_race v1.3</div></footer>';

    var saveBtn = document.getElementById("octSaveBtn");
    var memo = document.getElementById("octMemo");
    var timer = null;

    function openResultModal(modalText) {
      if (window.OctAnalyzePage && window.OctAnalyzePage.showModal) window.OctAnalyzePage.showModal(modalText);
      injectNextActions();
    }

    function finishLocalSave(pageData, memoText, serverLogId, serverCreatedAt) {
      var nowIso = serverCreatedAt || new Date().toISOString();
      var entry = copyObj({ log_id: serverLogId || ("LOG-" + Date.now()), id: lsGet(K.ID) || "OCT-0001", memo: memoText, savedAt: nowIso }, pageData);
      var logs = parseJson(lsGet(K.LOGS), []);
      logs.unshift(entry);
      lsSet(K.LOGS, JSON.stringify(logs));
      ssSet(K.DRAFT, JSON.stringify(entry));
      if (pageData.copyText && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pageData.copyText).catch(function () {});
      openResultModal(pageData.modalText);
      saveBtn.disabled = false;
      saveBtn.classList.add("is-success");
      saveBtn.textContent = "まとめました";
      clearTimeout(timer);
      timer = setTimeout(function () { saveBtn.classList.remove("is-success"); saveBtn.textContent = "▶ データと気づきをまとめる"; }, 2000);
    }

    saveBtn.onclick = function () {
      var plan = getPlan(), masterMode = isMasterPlan(), freeMode = plan === "free", liteMode = plan === "lite";
      var fCnt = parseInt(lsGet(K.FREE_CNT) || "0", 10), rem = parseInt(lsGet(K.REM) || "0", 10);
      if (freeMode && fCnt <= 0) { alert("今月の体験枠（3回）は終了しました。"); return; }
      if (liteMode && rem <= 0) { alert("残回数が0回です。"); return; }

      var memoText = memo.value.replace(/^\s+|\s+$/g, "");
      var pageData = (window.OctAnalyzePage && window.OctAnalyzePage.getExportData) ? window.OctAnalyzePage.getExportData({ isFree: freeMode, memo: memoText }) : null;
      if (!pageData || !pageData.modalText) { alert("計測データがありません。"); return; }
      if (pageData.hasErr && !confirm("赤枠（未入力または数値異常）があります。このまま続けますか？")) return;

      var gasUrl = getGasUrl(), swimmerId = lsGet(K.ID) || "OCT-0001", targetAccId = getTargetAccountId(swimmerId);

      if (freeMode) {
        var nextF = Math.max(0, fCnt - 1);
        if (!confirm("体験枠を1回消費してまとめますか？（今月残" + fCnt + "回 → " + nextF + "回）")) return;
        if (!gasUrl || !targetAccId) { lsSet(K.FREE_CNT, String(nextF)); document.getElementById("octRem").textContent = getRemainText(); openResultModal(pageData.modalText); return; }
        saveBtn.disabled = true;
        var finishFreeOcto = playOctoSaving("タイケンワクヲ カクニンチュウ...", function (res) {
          saveBtn.disabled = false;
          if (!res || !res.ok) {
            if (res && res.lite_remaining != null) { lsSet(K.FREE_CNT, String(res.lite_remaining)); document.getElementById("octRem").textContent = getRemainText(); }
            alert((res && res.message) ? res.message : "体験枠の確認に失敗しました。");
            return;
          }
          lsSet(K.FREE_CNT, String(res.lite_remaining));
          document.getElementById("octRem").textContent = getRemainText();
          openResultModal(pageData.modalText);
        });
        fetch(gasUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "consume_free", account_id: targetAccId }) })
          .then(function (r) { return r.json(); }).then(function (res) { finishFreeOcto(res); }).catch(function () { finishFreeOcto({ ok: false }); });
        return;
      }

      if (liteMode && !confirm("残回数を1回消費して保存しますか？（残" + rem + "回 → " + Math.max(0, rem - 1) + "回）")) return;
      if (!gasUrl || !targetAccId) {
        if (liteMode) { lsSet(K.REM, String(Math.max(0, rem - 1))); document.getElementById("octRem").textContent = getRemainText(); }
        finishLocalSave(pageData, memoText, null, null);
        return;
      }

      saveBtn.disabled = true;
      var finishOcto = playOctoSaving("カイセキデータヲ ホゾンチュウ...", function (res) {
        if (!res || !res.ok) { saveBtn.disabled = false; alert((res && res.message) ? res.message : "サーバーへの保存に失敗しました。"); return; }
        if (liteMode && res.lite_remaining != null) { lsSet(K.REM, String(res.lite_remaining)); document.getElementById("octRem").textContent = getRemainText(); }
        finishLocalSave(pageData, memoText, res.log_id, res.created_at);
      });

      var metaObj = pageData.metaInfo || {};
      if (pageData.lane && !metaObj.lane) metaObj.lane = pageData.lane;
      fetch(gasUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "save_analysis", tx_token: generateTxToken(), account_id: targetAccId, swimmer_id: swimmerId, is_master: masterMode, tool_type: pageData.distance || pageData.toolType || getToolType(), stroke: pageData.stroke || "", meta_info: metaObj, summary_text: pageData.summaryText || pageData.modalText || "", csv_data: pageData.csv || pageData.csvText || "", step2_data: memoText ? JSON.stringify({ memo: memoText }) : "" })
      }).then(function (r) { return r.json(); }).then(function (res) { finishOcto(res); }).catch(function () { finishOcto({ ok: false }); });
    };

    document.getElementById("octResetBtn").onclick = function () { memo.value = ""; if (window.OctAnalyzePage && window.OctAnalyzePage.resetAll) window.OctAnalyzePage.resetAll(); };
  }

  window.OctCommon = { K: K, getPlan: getPlan, isFreePlan: isFreePlan, isMasterPlan: isMasterPlan, getActiveId: function () { return lsGet(K.ID) || "OCT-0001"; }, getTargetAccountId: getTargetAccountId, syncStep2ToGas: syncStep2ToGas, fetchHistoryFromGas: fetchHistoryFromGas, playOctoSaving: playOctoSaving };

  document.addEventListener("DOMContentLoaded", function () {
    if (!ssGet(K.BOOT) || !lsGet(K.AUTH)) { location.href = "index.html"; return; }
    initStorage(); renderHeader(); renderFooter();
    if (window.OctAnalyzePage && window.OctAnalyzePage.refresh) window.OctAnalyzePage.refresh();
  });
})();
