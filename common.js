/* octagon system / RewritEx — analyze_race v1.3 (common.js) */
(function () {
  "use strict";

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

  /* ボタン操作音（Web Audio API・外部ファイル不要・iPad対応） */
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
      osc.frequency.value = freq || 880;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.045));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + (dur || 0.045));
    } catch (e) {}
  }

  document.addEventListener("touchstart", function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.classList && (t.classList.contains("btn-3d") || t.classList.contains("sel-btn") || t.classList.contains("tab-btn"))) {
        playBeep(920, 0.04);
        break;
      }
      t = t.parentNode;
    }
  }, { passive: true });

  document.addEventListener("mousedown", function (e) {
    if ("ontouchstart" in window) return;
    var t = e.target;
    while (t && t !== document) {
      if (t.classList && (t.classList.contains("btn-3d") || t.classList.contains("sel-btn") || t.classList.contains("tab-btn"))) {
        playBeep(920, 0.04);
        break;
      }
      t = t.parentNode;
    }
  });

  function getCurrentYM() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    if (m.length < 2) m = "0" + m;
    return y + "-" + m;
  }

  function getPlan() {
    return lsGet(K.PLAN) || "free";
  }

  function isFreePlan() {
    return getPlan() === "free";
  }

  function initStorage() {
    if (!lsGet(K.SWIM)) {
      lsSet(K.SWIM, JSON.stringify([{ id: "OCT-0001" }, { id: "OCT-0002" }, { id: "OCT-0003" }]));
    }
    if (!lsGet(K.ID)) lsSet(K.ID, "OCT-0001");
    if (!lsGet(K.PLAN)) lsSet(K.PLAN, "free");
    if (getPlan() === "lite" && lsGet(K.REM) === null) {
      lsSet(K.REM, "7");
    }
    var ym = getCurrentYM();
    if (lsGet(K.FREE_YM) !== ym) {
      lsSet(K.FREE_YM, ym);
      lsSet(K.FREE_CNT, "3");
    }
  }

  function getRemainText() {
    var plan = getPlan();
    if (plan === "free") {
      var cnt = Math.max(0, parseInt(lsGet(K.FREE_CNT) || "0", 10));
      return "今月残" + cnt + "回";
    }
    if (plan === "lite") {
      var rem = Math.max(0, parseInt(lsGet(K.REM) || "0", 10));
      return "残" + rem + "回";
    }
    return "";
  }
  function copyObj(target, src) {
    for (var key in src) {
      if (Object.prototype.hasOwnProperty.call(src, key)) {
        target[key] = src[key];
      }
    }
    return target;
  }

  function renderHeader() {
    var el = document.getElementById("octCommonHeader");
    if (!el) return;
    var list = parseJson(lsGet(K.SWIM), []).slice(0, 3);
    var cur = lsGet(K.ID) || "OCT-0001";
    var opts = "";
    for (var i = 0; i < list.length; i++) {
      var id = (list[i] && list[i].id) ? list[i].id : ("OCT-000" + (i + 1));
      opts += '<option value="' + id + '"' + (id === cur ? " selected" : "") + ">" + id + "</option>";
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
    var gasUrl = lsGet(K.GAS);
    var auth = parseJson(lsGet(K.AUTH), null);
    if (!gasUrl || !auth || !window.fetch) return;
    var bodyData = copyObj({ action: "update_step2", account_id: auth.account_id || "" }, data);
    fetch(gasUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(bodyData)
    }).catch(function () {});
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

    saveBtn.onclick = function () {
      var plan = getPlan();
      var freeMode = plan === "free";
      var liteMode = plan === "lite";
      var fCnt = parseInt(lsGet(K.FREE_CNT) || "0", 10);
      var rem = parseInt(lsGet(K.REM) || "0", 10);

      if (freeMode && fCnt <= 0) { alert("今月の体験枠（3回）は終了しました。"); return; }
      if (liteMode && rem <= 0) { alert("残回数が0回です。"); return; }

      var memoText = memo.value.replace(/^\s+|\s+$/g, "");
      var pageData = (window.OctAnalyzePage && window.OctAnalyzePage.getExportData)
        ? window.OctAnalyzePage.getExportData({ isFree: freeMode, memo: memoText })
        : null;

      if (!pageData || !pageData.modalText) { alert("計測データがありません。"); return; }
      if (pageData.hasErr && !confirm("赤枠（未入力または数値異常）があります。このまま続けますか？")) return;

      if (freeMode) {
        var nextF = Math.max(0, fCnt - 1);
        if (!confirm("体験枠を1回消費してまとめますか？（今月残" + fCnt + "回 → " + nextF + "回）")) return;
        lsSet(K.FREE_CNT, String(nextF));
        document.getElementById("octRem").textContent = getRemainText();
      } else if (liteMode) {
        var nextR = Math.max(0, rem - 1);
        if (!confirm("残回数を1回消費して保存しますか？（残" + rem + "回 → " + nextR + "回）")) return;
        lsSet(K.REM, String(nextR));
        document.getElementById("octRem").textContent = getRemainText();
      }

      if (!freeMode) {
        var nowIso = new Date().toISOString();
        var entry = copyObj({
          log_id: "LOG-" + Date.now(),
          id: lsGet(K.ID) || "OCT-0001",
          memo: memoText,
          savedAt: nowIso
        }, pageData);
        var logs = parseJson(lsGet(K.LOGS), []);
        logs.unshift(entry);
        lsSet(K.LOGS, JSON.stringify(logs));
        ssSet(K.DRAFT, JSON.stringify(entry));

        if (pageData.copyText && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pageData.copyText).catch(function () {});
        }
      }

      playBeep(1180, 0.08);

      if (window.OctAnalyzePage && window.OctAnalyzePage.showModal) {
        window.OctAnalyzePage.showModal(pageData.modalText);
      }

      saveBtn.classList.add("is-success");
      saveBtn.textContent = "まとめました";
      clearTimeout(timer);
      timer = setTimeout(function () {
        saveBtn.classList.remove("is-success");
        saveBtn.textContent = "▶ データと気づきをまとめる";
      }, 2000);
    };

    document.getElementById("octResetBtn").onclick = function () {
      memo.value = "";
      if (window.OctAnalyzePage && window.OctAnalyzePage.resetAll) window.OctAnalyzePage.resetAll();
    };
  }

  window.OctCommon = {
    K: K,
    getPlan: getPlan,
    isFreePlan: isFreePlan,
    getActiveId: function () { return lsGet(K.ID) || "OCT-0001"; },
    playBeep: playBeep,
    syncStep2ToGas: syncStep2ToGas
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (!ssGet(K.BOOT) || !lsGet(K.AUTH)) { location.href = "index.html"; return; }
    initStorage();
    renderHeader();
    renderFooter();
    if (window.OctAnalyzePage && window.OctAnalyzePage.refresh) window.OctAnalyzePage.refresh();
  });
})();
