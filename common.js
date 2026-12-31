/* octagon system / RewritEx — analyze_race v1.3 (common.js - 前半) */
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

  function getGasUrl() {
    return lsGet(K.GAS) || DEFAULT_GAS_URL;
  }

  /* ボタン操作音（計測画面の計測ボタン限定・標準音量） */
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
      if (t.classList && t.classList.contains("btn-3d")) {
        playBeep(920, 0.04);
        return;
      }
      t = t.parentNode;
    }
  }

  document.addEventListener("touchstart", handleMeasureTap, { passive: true });
  document.addEventListener("mousedown", function (e) {
    if ("ontouchstart" in window) return;
    handleMeasureTap(e);
  });

  function getCurrentYM() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    if (m.length < 2) m = "0" + m;
    return d.getFullYear() + "-" + m;
  }

  function getPlan() { return lsGet(K.PLAN) || "free"; }
  function isFreePlan() { return getPlan() === "free"; }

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
    var bodyData = copyObj({ action: "sync_step2", account_id: auth.account_id || "" }, data);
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
      body: JSON.stringify({
        action: "get_history",
        swimmer_id: swimmerId,
        plan_type: plan
      })
    }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, logs: [] }; });
  }
    /* common.js - 後半（次アクション導線＆GAS項目完全同期版） */
  function injectNextActions() {
    var sumText = document.getElementById("sumText");
    if (!sumText || !sumText.parentNode) return;
    var mdl = sumText.parentNode;

    var oldBox = document.getElementById("octNextActions");
    if (oldBox) oldBox.parentNode.removeChild(oldBox);

    // 既存の「閉じる」ボタンを探して取得
    var btns = mdl.querySelectorAll("button");
    var closeBtn = null;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent.indexOf("閉じる") >= 0 || btns[i].textContent.indexOf("解析を続ける") >= 0) {
        closeBtn = btns[i];
      }
    }

    // 体験枠（Free）の場合は従来の「閉じる」のみ
    if (isFreePlan()) {
      if (closeBtn) {
        closeBtn.style.display = "";
        closeBtn.textContent = "閉じる";
      }
      return;
    }

    // 本登録（Lite / Standard）の場合は3つの次アクションボタンを表示
    if (closeBtn) closeBtn.style.display = "none";

    var box = document.createElement("div");
    box.id = "octNextActions";
    box.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:4px;";
    box.innerHTML =
      '<button type="button" class="btn-3d is-primary" id="octGoSync" style="width:100%">▶ 感覚の同期を記録する</button>' +
      '<button type="button" class="btn-3d" id="octGoResult" style="width:100%">▶ 履歴とグラフへ移動</button>' +
      '<button type="button" class="btn-3d" id="octGoContinue" style="width:100%">解析を続ける</button>';
    mdl.appendChild(box);

    document.getElementById("octGoSync").onclick = function () {
      location.href = "syncnote.html";
    };
    document.getElementById("octGoResult").onclick = function () {
      location.href = "result.html";
    };
    document.getElementById("octGoContinue").onclick = function () {
      if (window.closeSum) window.closeSum();
      else {
        var ov = document.getElementById("sumOv");
        if (ov) ov.style.display = "none";
      }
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
      if (window.OctAnalyzePage && window.OctAnalyzePage.showModal) {
        window.OctAnalyzePage.showModal(modalText);
      }
      injectNextActions();
    }

    function finishLocalSave(pageData, memoText, serverLogId, serverCreatedAt) {
      var nowIso = serverCreatedAt || new Date().toISOString();
      var entry = copyObj({
        log_id: serverLogId || ("LOG-" + Date.now()),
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

      openResultModal(pageData.modalText);

      saveBtn.disabled = false;
      saveBtn.classList.add("is-success");
      saveBtn.textContent = "まとめました";
      clearTimeout(timer);
      timer = setTimeout(function () {
        saveBtn.classList.remove("is-success");
        saveBtn.textContent = "▶ データと気づきをまとめる";
      }, 2000);
    }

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
        openResultModal(pageData.modalText);
        saveBtn.classList.add("is-success");
        saveBtn.textContent = "まとめました";
        clearTimeout(timer);
        timer = setTimeout(function () {
          saveBtn.classList.remove("is-success");
          saveBtn.textContent = "▶ データと気づきをまとめる";
        }, 2000);
        return;
      }

      if (liteMode) {
        var nextR = Math.max(0, rem - 1);
        if (!confirm("残回数を1回消費して保存しますか？（残" + rem + "回 → " + nextR + "回）")) return;
      }

      var auth = parseJson(lsGet(K.AUTH), {});
      var gasUrl = getGasUrl();
      var swimmerId = lsGet(K.ID) || "OCT-0001";

      if (!gasUrl || !auth.account_id) {
        if (liteMode) {
          lsSet(K.REM, String(Math.max(0, rem - 1)));
          document.getElementById("octRem").textContent = getRemainText();
        }
        finishLocalSave(pageData, memoText, null, null);
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = "保存中...";

      var metaObj = pageData.metaInfo || {};
      if (pageData.lane && !metaObj.lane) metaObj.lane = pageData.lane;

      var payload = {
        action: "save_analysis",
        tx_token: generateTxToken(),
        account_id: auth.account_id,
        swimmer_id: swimmerId,
        tool_type: pageData.distance || pageData.toolType || getToolType(),
        stroke: pageData.stroke || "",
        meta_info: metaObj,
        summary_text: pageData.summaryText || pageData.modalText || "",
        csv_data: pageData.csv || pageData.csvText || "",
        step2_data: memoText ? JSON.stringify({ memo: memoText }) : ""
      };

      fetch(gasUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.ok) {
            saveBtn.disabled = false;
            saveBtn.textContent = "▶ データと気づきをまとめる";
            alert((res && res.message) ? res.message : "サーバーへの保存に失敗しました。通信状況を確認してください。");
            return;
          }
          if (liteMode && res.lite_remaining != null) {
            lsSet(K.REM, String(res.lite_remaining));
            document.getElementById("octRem").textContent = getRemainText();
          }
          finishLocalSave(pageData, memoText, res.log_id, res.created_at);
        })
        .catch(function () {
          saveBtn.disabled = false;
          saveBtn.textContent = "▶ データと気づきをまとめる";
          alert("通信エラーが発生しました。電波の良い場所で再度お試しください。");
        });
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
    syncStep2ToGas: syncStep2ToGas,
    fetchHistoryFromGas: fetchHistoryFromGas
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (!ssGet(K.BOOT) || !lsGet(K.AUTH)) { location.href = "index.html"; return; }
    initStorage();
    renderHeader();
    renderFooter();
    if (window.OctAnalyzePage && window.OctAnalyzePage.refresh) window.OctAnalyzePage.refresh();
  });
})();
