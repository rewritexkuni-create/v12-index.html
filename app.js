/* octagon system / RewritEx — analyze_race v1.3 (app.js) */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  var K = { AUTH: "oct_auth_v1", ID: "oct_active_id_v1", PLAN: "oct_plan_v1", REM: "oct_remain_v1", SWIM: "oct_swimmers_v1", FREE_YM: "oct_free_ym_v1", FREE_CNT: "oct_free_cnt_v1", BOOT: "oct_boot_v1" };
  var GAS_URL = "";
  var firstMode = "tut";

  function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }
  function ssSet(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} }

  ssSet(K.BOOT, "1");

  /* ボタン操作音（Web Audio API・iPad対応） */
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

  document.addEventListener("touchstart", function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.classList && (t.classList.contains("cmd") || t.classList.contains("t-cmd") || t.classList.contains("m-btn") || t.classList.contains("btn-out"))) {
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
      if (t.classList && (t.classList.contains("cmd") || t.classList.contains("t-cmd") || t.classList.contains("m-btn") || t.classList.contains("btn-out"))) {
        playBeep(920, 0.04);
        break;
      }
      t = t.parentNode;
    }
  });

  function getFreeRemain() {
    var d = new Date();
    var mm = String(d.getMonth() + 1);
    if (mm.length < 2) mm = "0" + mm;
    var ym = d.getFullYear() + "-" + mm;
    if (lsGet(K.FREE_YM) !== ym) { lsSet(K.FREE_YM, ym); lsSet(K.FREE_CNT, "3"); }
    return Math.max(0, parseInt(lsGet(K.FREE_CNT) || "3", 10));
  }

  function bindInputs(rows, inputs, goBtn) {
    for (var i = 0; i < inputs.length; i++) {
      (function (el, idx) {
        el.onfocus = function () {
          for (var j = 0; j < rows.length; j++) rows[j].classList.toggle("is-blink", j === idx);
          goBtn.classList.remove("is-blink");
        };
        el.onkeydown = function (e) {
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (idx + 1 < inputs.length) inputs[idx + 1].focus();
          else {
            el.blur();
            for (var j = 0; j < rows.length; j++) rows[j].classList.remove("is-blink");
            goBtn.classList.add("is-blink");
          }
        };
      })(inputs[i], i);
    }
  }
  bindInputs([$("rowEmail"), $("rowPass")], [$("inEmail"), $("inPass")], $("btnStart"));
  bindInputs([$("rRowName"), $("rRowEmail"), $("rRowPass")], [$("regName"), $("regEmail"), $("regPass")], $("btnFirstGo"));

  function sha256(str) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
      var arr = new Uint8Array(buf);
      var hex = "";
      for (var i = 0; i < arr.length; i++) {
        var h = arr[i].toString(16);
        hex += (h.length < 2 ? "0" + h : h);
      }
      return hex;
    });
  }

  function saveAccount(data) {
    lsSet(K.AUTH, JSON.stringify({ loggedIn: true, email: data.email || "", name: data.name || "" }));
    if (!lsGet(K.SWIM)) lsSet(K.SWIM, JSON.stringify(data.swimmers || [{ id: "OCT-0001" }, { id: "OCT-0002" }, { id: "OCT-0003" }]));
    if (!lsGet(K.ID)) lsSet(K.ID, data.activeId || "OCT-0001");
    lsSet(K.PLAN, data.plan || "free");
    if (data.plan === "lite") lsSet(K.REM, String(data.remain != null ? data.remain : 7));
  }

  function showTop() {
    $("loadOv").classList.add("hidden");
    $("logoWrap").classList.add("hidden");
    $("loginScreen").classList.add("hidden");
    $("topScreen").classList.remove("hidden");
    window.OctIntro.drawWatermark();
    var plan = lsGet(K.PLAN) || "free";
    $("topId").textContent = lsGet(K.ID) || "OCT-0001";
    $("topRem").textContent = plan === "free" ? "今月残" + getFreeRemain() + "回" : (plan === "lite" ? "残" + (lsGet(K.REM) || "0") + "回" : "");
    var locks = document.querySelectorAll(".t-cmd[data-lock='1']");
    for (var i = 0; i < locks.length; i++) {
      var isLock = plan === "free";
      locks[i].classList.toggle("is-lock", isLock);
      locks[i].querySelector(".ico").textContent = isLock ? "🔒" : "";
    }
  }

  $("cmdCont").onclick = function () {
    $("loginCenter").classList.add("is-form-open");
    $("cmdCont").classList.remove("is-blink"); $("cmdCont").classList.add("is-lit");
    $("cmdFirst").classList.remove("is-lit", "is-blink");
    $("panFirst").classList.add("hidden"); $("panCont").classList.remove("hidden"); $("inEmail").focus();
  };
  $("cmdFirst").onclick = function () {
    $("loginCenter").classList.add("is-form-open");
    $("cmdFirst").classList.remove("is-blink"); $("cmdFirst").classList.add("is-lit");
    $("cmdCont").classList.remove("is-lit", "is-blink");
    $("panCont").classList.add("hidden"); $("panFirst").classList.remove("hidden");
  };

  $("subTut").onclick = function () {
    firstMode = "tut";
    $("subTut").classList.remove("is-lit"); $("subTut").classList.add("is-blink");
    $("subReg").classList.remove("is-lit", "is-blink");
    $("boxReg").classList.add("hidden"); $("btnFirstGo").classList.add("is-blink");
  };
  $("subReg").onclick = function () {
    firstMode = "reg";
    $("subReg").classList.remove("is-blink"); $("subReg").classList.add("is-lit");
    $("subTut").classList.remove("is-lit", "is-blink");
    $("boxReg").classList.remove("hidden"); $("btnFirstGo").classList.remove("is-blink"); $("regName").focus();
  };

  $("btnStart").onclick = function () {
    $("loginErr").classList.add("hidden");
    var email = $("inEmail").value.replace(/^\s+|\s+$/g, "");
    var pass = $("inPass").value;
    if (!email || !pass) { $("loginErr").textContent = "メールアドレスと合言葉を入力してください。"; $("loginErr").classList.remove("hidden"); return; }
    if (!GAS_URL) { saveAccount({ email: email, plan: lsGet(K.PLAN) || "free" }); window.OctIntro.playOctoLoad(false, showTop); return; }
    sha256(pass).then(function (hash) {
      return fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action: "login", email: email, pass_hash: hash }) });
    }).then(function (res) { return res.json(); }).then(function (data) {
      if (!data.ok) { $("loginErr").textContent = data.message || "ログインできませんでした。"; $("loginErr").classList.remove("hidden"); return; }
      saveAccount(data); window.OctIntro.playOctoLoad(false, showTop);
    }).catch(function () {
      $("loginErr").textContent = "通信エラーが発生しました。"; $("loginErr").classList.remove("hidden");
    });
  };

  $("btnFirstGo").onclick = function () {
    if (firstMode === "tut") { location.href = "tutorial.html"; return; }
    var name = $("regName").value.replace(/^\s+|\s+$/g, "");
    var email = $("regEmail").value.replace(/^\s+|\s+$/g, "");
    var pass = $("regPass").value;
    if (!name || !email || !pass) { alert("お名前・メールアドレス・合言葉をすべて入力してください。"); return; }
    saveAccount({ name: name, email: email, plan: "free" });
    window.OctIntro.playOctoLoad(false, function () {
      $("loadOv").classList.add("hidden");
      var hideIds = ["menuTop", "panCont", "panFirst"];
      for (var i = 0; i < hideIds.length; i++) $(hideIds[i]).classList.add("hidden");
      $("doneInfo").innerHTML = "お名前：" + name + " 様<br>選手ID：" + (lsGet(K.ID) || "OCT-0001") + "<br>体験枠：15m計測（今月あと" + getFreeRemain() + "回）";
      $("panDone").classList.remove("hidden");
    });
  };
  $("btnToQuest").onclick = showTop;

  var tCmds = document.querySelectorAll(".t-cmd[data-url]");
  for (var i = 0; i < tCmds.length; i++) {
    (function (btn) {
      btn.onclick = function () {
        var plan = lsGet(K.PLAN) || "free";
        var url = btn.getAttribute("data-url");
        if (plan === "free" && btn.getAttribute("data-lock") === "1") { $("lockModal").classList.remove("hidden"); return; }
        if (!btn.classList.contains("is-lit")) {
          for (var j = 0; j < tCmds.length; j++) tCmds[j].classList.remove("is-blink", "is-lit");
          btn.classList.add("is-lit");
          return;
        }
        if (plan === "free" && url === "15sprint.html" && getFreeRemain() <= 0) { alert("今月の体験枠（3回）を使い切りました。来月1日にリセットされます。"); return; }
        playBeep(1180, 0.08);
        window.OctIntro.playOctoLoad(true, function () { location.href = url; });
      };
    })(tCmds[i]);
  }

  $("mClose").onclick = function () { $("lockModal").classList.add("hidden"); };
  $("mTestUnlock").onclick = function () { lsSet(K.PLAN, "lite"); lsSet(K.REM, "7"); $("lockModal").classList.add("hidden"); showTop(); };
  $("btnLogout").onclick = function () { lsDel(K.AUTH); location.reload(); };
  $("btnQuit").onclick = function () { if (confirm("冒険の書（端末内の登録・ログデータ）を消去して退会しますか？")) { try { localStorage.clear(); } catch (e) {} location.reload(); } };

  window.addEventListener("pageshow", function () { $("loadOv").classList.add("hidden"); });
  if (lsGet(K.AUTH)) showTop(); else window.OctIntro.playLogoDrop();
})();
