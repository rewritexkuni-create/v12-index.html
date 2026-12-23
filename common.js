/* octagon system / RewritEx — analyze_race v1.2 (common.js) */
(function () {
  "use strict";
  const K = {
    AUTH: "oct_auth_v1",
    ID: "oct_active_id_v1",
    PLAN: "oct_plan_v1",
    REM: "oct_remain_v1",
    SWIM: "oct_swimmers_v1",
    FREE_YM: "oct_free_ym_v1",
    FREE_CNT: "oct_free_cnt_v1",
    LOGS: "oct_logs_v1",
    DRAFT: "oct_draft_sync_v1"
  };

  function getCurrentYM() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return y + "-" + m;
  }

  function getPlan() {
    return localStorage.getItem(K.PLAN) || "free";
  }

  function isFreePlan() {
    return getPlan() === "free";
  }

  function initStorage() {
    if (!localStorage.getItem(K.SWIM)) {
      localStorage.setItem(K.SWIM, JSON.stringify([{ id: "OCT-0001" }, { id: "OCT-0002" }, { id: "OCT-0003" }]));
    }
    if (!localStorage.getItem(K.ID)) localStorage.setItem(K.ID, "OCT-0001");
    if (!localStorage.getItem(K.PLAN)) localStorage.setItem(K.PLAN, "free");

    if (getPlan() === "lite" && localStorage.getItem(K.REM) === null) {
      localStorage.setItem(K.REM, "7");
    }

    const ym = getCurrentYM();
    if (localStorage.getItem(K.FREE_YM) !== ym) {
      localStorage.setItem(K.FREE_YM, ym);
      localStorage.setItem(K.FREE_CNT, "3");
    }
  }

  function getRemainText() {
    const plan = getPlan();
    if (plan === "free") {
      const cnt = Math.max(0, parseInt(localStorage.getItem(K.FREE_CNT) || "0", 10));
      return "今月残" + cnt + "回";
    }
    if (plan === "lite") {
      const rem = Math.max(0, parseInt(localStorage.getItem(K.REM) || "0", 10));
      return "残" + rem + "回";
    }
    return "";
  }
  function renderHeader() {
    const el = document.getElementById("octCommonHeader");
    if (!el) return;
    const list = JSON.parse(localStorage.getItem(K.SWIM) || "[]").slice(0, 3);
    const cur = localStorage.getItem(K.ID) || "OCT-0001";
    let opts = "";
    for (let i = 0; i < list.length; i++) {
      const id = list.at(i).id;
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
      "<li>枠タップで青枠選択 ➔ 上ボタン再押し上書き、または直接タップで数値修正できます。</li>" +
      "<li>画面下の「データと気づきをまとめる」で出力します。</li>" +
      '</ul><div class="guide-close-row"><button type="button" class="btn-guide-close" id="octGuideClose">閉じる</button></div></div>';

    const box = document.getElementById("octGuideBox");
    document.getElementById("octGuideBtn").onclick = function () { box.classList.toggle("is-open"); };
    document.getElementById("octGuideClose").onclick = function () { box.classList.remove("is-open"); };
    document.getElementById("octIdSel").onchange = function (e) { localStorage.setItem(K.ID, e.target.value); };
  }

  function renderFooter() {
    const el = document.getElementById("octCommonFooter");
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
      '<div class="footer-brand">octagon system / RewritEx — analyze_race v1.2</div></footer>';

    const saveBtn = document.getElementById("octSaveBtn");
    const memo = document.getElementById("octMemo");
    let timer = null;

    saveBtn.onclick = function () {
      const plan = getPlan();
      const freeMode = plan === "free";
      const liteMode = plan === "lite";
      const fCnt = parseInt(localStorage.getItem(K.FREE_CNT) || "0", 10);
      const rem = parseInt(localStorage.getItem(K.REM) || "0", 10);

      if (freeMode && fCnt <= 0) { alert("今月の体験枠（3回）は終了しました。"); return; }
      if (liteMode && rem <= 0) { alert("残回数が0回です。"); return; }

      const memoText = memo.value.trim();
      const pageData = (window.OctAnalyzePage && window.OctAnalyzePage.getExportData)
        ? window.OctAnalyzePage.getExportData({ isFree: freeMode, memo: memoText })
        : null;

      if (!pageData || !pageData.modalText) { alert("計測データがありません。"); return; }
      if (pageData.hasErr && !confirm("赤枠（未入力または数値異常）があります。このまま続けますか？")) return;

      if (freeMode) {
        const nextF = Math.max(0, fCnt - 1);
        if (!confirm("体験枠を1回消費してまとめますか？（今月残" + fCnt + "回 → " + nextF + "回）")) return;
        localStorage.setItem(K.FREE_CNT, String(nextF));
        document.getElementById("octRem").textContent = getRemainText();
      } else if (liteMode) {
        const nextR = Math.max(0, rem - 1);
        if (!confirm("残回数を1回消費して保存しますか？（残" + rem + "回 → " + nextR + "回）")) return;
        localStorage.setItem(K.REM, String(nextR));
        document.getElementById("octRem").textContent = getRemainText();
      }

      if (!freeMode) {
        const entry = Object.assign(
          { id: localStorage.getItem(K.ID), memo: memoText, savedAt: new Date().toISOString() },
          pageData
        );
        const logs = JSON.parse(localStorage.getItem(K.LOGS) || "[]");
        logs.unshift(entry);
        localStorage.setItem(K.LOGS, JSON.stringify(logs));
        sessionStorage.setItem(K.DRAFT, JSON.stringify(entry));

        if (pageData.copyText && navigator.clipboard) {
          navigator.clipboard.writeText(pageData.copyText).catch(function () {});
        }
      }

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
    getActiveId: function () { return localStorage.getItem(K.ID) || "OCT-0001"; }
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (!localStorage.getItem(K.AUTH)) { location.href = "index.html"; return; }
    initStorage();
    renderHeader();
    renderFooter();
    if (window.OctAnalyzePage && window.OctAnalyzePage.refresh) window.OctAnalyzePage.refresh();
  });
})();
