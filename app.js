/* octagon system / RewritEx — analyze_race v1.3 (app.js - 前半 MASTER対応) */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  var K = {
    AUTH: "oct_auth_v1",
    ID: "oct_active_id_v1",
    PLAN: "oct_plan_v1",
    REM: "oct_remain_v1",
    SWIM: "oct_swimmers_v1",
    FREE_YM: "oct_free_ym_v1",
    FREE_CNT: "oct_free_cnt_v1",
    BOOT: "oct_boot_v1",
    GAS: "oct_gas_url_v1"
  };
  var GAS_URL = "https://script.google.com/macros/s/AKfycbz-81ep_ryP83YoT6G3tr8KJzXPAFOetaSlTTGFDmEONbfUyysGb_11q-4nbRCz_VQx/exec";
  var firstMode = "tut";

  function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }
  function ssSet(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} }

  ssSet(K.BOOT, "1");
  lsSet(K.GAS, GAS_URL);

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
    var acc = data.account || {};
    var plan = acc.plan_type || data.plan || "free";
    var rawSwimmers = Array.isArray(data.swimmers) ? data.swimmers : [];
    var mappedSwimmers = [];

    for (var i = 0; i < rawSwimmers.length; i++) {
      var s = rawSwimmers[i] || {};
      var sid = s.swimmer_id || s.id || "";
      if (sid) {
        mappedSwimmers.push({
          id: sid,
          account_id: s.account_id || acc.account_id || "",
          name: s.swimmer_name || s.name || "",
          grade: s.grade_age || "",
          stroke: s.main_stroke || ""
        });
      }
    }

    if (mappedSwimmers.length === 0) mappedSwimmers = [{ id: "OCT-0001", account_id: acc.account_id || "" }];

    lsSet(K.AUTH, JSON.stringify({
      loggedIn: true,
      account_id: acc.account_id || "",
      email: data.email || "",
      name: acc.contractor_name || data.name || "",
      status: data.status || "ACTIVE"
    }));
    lsSet(K.SWIM, JSON.stringify(mappedSwimmers));

    var curId = lsGet(K.ID);
    var exists = false;
    for (var j = 0; j < mappedSwimmers.length; j++) {
      if (mappedSwimmers[j].id === curId) { exists = true; break; }
    }
    lsSet(K.ID, exists ? curId : mappedSwimmers[0].id);

    lsSet(K.PLAN, plan);
    if (plan === "lite") {
      var remVal = acc.lite_remaining != null ? acc.lite_remaining : (data.remain != null ? data.remain : 7);
      lsSet(K.REM, String(remVal));
    } else if (plan === "free" && acc.lite_remaining != null) {
      var d = new Date();
      var mm = String(d.getMonth() + 1);
      if (mm.length < 2) mm = "0" + mm;
      lsSet(K.FREE_YM, d.getFullYear() + "-" + mm);
      lsSet(K.FREE_CNT, String(acc.lite_remaining));
    }
  }
  /* app.js - 後半 MASTER対応 */
  function showTop() {
    $("loadOv").classList.add("hidden");
    $("logoWrap").classList.add("hidden");
    $("loginScreen").classList.add("hidden");
    $("topScreen").classList.remove("hidden");
    window.OctIntro.drawWatermark();
    var plan = lsGet(K.PLAN) || "free";
    var curId = lsGet(K.ID) || "OCT-0001";
    var topIdEl = $("topId");
    var topSelEl = $("topIdSel");

    if (plan === "master" && topSelEl) {
      topIdEl.classList.add("hidden");
      topSelEl.classList.remove("hidden");
      var list = [];
      try { list = JSON.parse(lsGet(K.SWIM) || "[]"); } catch (e) {}
      var opts = "";
      for (var s = 0; s < list.length; s++) {
        var sid = list[s].id || "";
        var sname = list[s].name ? (" (" + list[s].name + ")") : "";
        opts += '<option value="' + sid + '"' + (sid === curId ? " selected" : "") + ">" + sid + sname + "</option>";
      }
      topSelEl.innerHTML = opts;
      topSelEl.onchange = function () { lsSet(K.ID, topSelEl.value); };
    } else {
      if (topSelEl) topSelEl.classList.add("hidden");
      topIdEl.classList.remove("hidden");
      topIdEl.textContent = curId;
    }

    $("topRem").textContent = plan === "master" ? "MASTER" : (plan === "free" ? "今月残" + getFreeRemain() + "回" : (plan === "lite" ? "残" + (lsGet(K.REM) || "0") + "回" : ""));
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
    var pass = $("inPass").value.replace(/^\s+|\s+$/g, "");
    var masterCand = (/^OCTM(\d)\1{3}$/i.test(email)) ? email.toUpperCase() : ((/^OCTM(\d)\1{3}$/i.test(pass)) ? pass.toUpperCase() : "");

    if (!masterCand && (!email || !pass)) {
      $("loginErr").textContent = "メールアドレスと合言葉を入力してください。";
      $("loginErr").classList.remove("hidden");
      return;
    }
    if (!GAS_URL) { saveAccount({ email: email, plan: lsGet(K.PLAN) || "free" }); window.OctIntro.playOctoLoad(false, showTop); return; }

    $("btnStart").disabled = true;
    var reqPromise = masterCand
      ? Promise.resolve({ action: "login", master_code: masterCand })
      : sha256(pass).then(function (hash) { return { action: "login", email: email, pass_hash: hash }; });

    reqPromise.then(function (payload) {
      return fetch(GAS_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
    }).then(function (res) { return res.json(); }).then(function (data) {
      $("btnStart").disabled = false;
      if (!data.ok) { $("loginErr").textContent = data.message || "ログインできませんでした。"; $("loginErr").classList.remove("hidden"); return; }
      data.email = masterCand ? "MASTER" : email;
      saveAccount(data);
      window.OctIntro.playOctoLoad(false, showTop);
    }).catch(function () {
      $("btnStart").disabled = false;
      $("loginErr").textContent = "通信エラーが発生しました。";
      $("loginErr").classList.remove("hidden");
    });
  };

  $("btnFirstGo").onclick = function () {
    if (firstMode === "tut") { location.href = "tutorial.html"; return; }
    var name = $("regName").value.replace(/^\s+|\s+$/g, "");
    var email = $("regEmail").value.replace(/^\s+|\s+$/g, "");
    var pass = $("regPass").value;
    if (!name || !email || !pass) { alert("お名前・メールアドレス・合言葉をすべて入力してください。"); return; }

    $("btnFirstGo").disabled = true;
    sha256(pass).then(function (hash) {
      return fetch(GAS_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "register_free", name: name, email: email, pass_hash: hash })
      });
    }).then(function (res) { return res.json(); }).then(function (data) {
      $("btnFirstGo").disabled = false;
      if (!data || !data.ok) { alert((data && data.message) ? data.message : "体験登録に失敗しました。"); return; }
      data.email = email;
      saveAccount(data);
      window.OctIntro.playOctoLoad(false, function () {
        $("loadOv").classList.add("hidden");
        var hideIds = ["menuTop", "panCont", "panFirst"];
        for (var i = 0; i < hideIds.length; i++) $(hideIds[i]).classList.add("hidden");
        $("doneInfo").innerHTML = "お名前：" + name + " 様<br>選手ID：" + (lsGet(K.ID) || "OCT-0001") + "<br>体験枠：15m計測（今月あと" + getFreeRemain() + "回）";
        $("panDone").classList.remove("hidden");
      });
    }).catch(function () {
      $("btnFirstGo").disabled = false;
      alert("通信エラーが発生しました。電波の良い場所で再度お試しください。");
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
        if (!btn.classList.contains("is-blink") && !btn.classList.contains("is-lit")) {
          for (var j = 0; j < tCmds.length; j++) tCmds[j].classList.remove("is-blink", "is-lit");
          btn.classList.add("is-blink");
          return;
        }
        if (plan === "free" && url === "15sprint.html" && getFreeRemain() <= 0) { alert("今月の体験枠（3回）を使い切りました。来月1日にリセットされます。"); return; }
        btn.classList.remove("is-blink");
        btn.classList.add("is-lit");
        setTimeout(function () {
          window.OctIntro.playOctoLoad(true, function () { location.href = url; });
        }, 180);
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
