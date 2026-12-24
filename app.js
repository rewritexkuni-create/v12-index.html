/* octagon system / RewritEx — analyze_race v1.2.1 (app.js) */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const K = { AUTH: "oct_auth_v1", ID: "oct_active_id_v1", PLAN: "oct_plan_v1", REM: "oct_remain_v1", SWIM: "oct_swimmers_v1", FREE_YM: "oct_free_ym_v1", FREE_CNT: "oct_free_cnt_v1" };
  const GAS_URL = "";
  let firstMode = "tut";

  function getFreeRemain() {
    const d = new Date(), ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    if (localStorage.getItem(K.FREE_YM) !== ym) { localStorage.setItem(K.FREE_YM, ym); localStorage.setItem(K.FREE_CNT, "3"); }
    return Math.max(0, parseInt(localStorage.getItem(K.FREE_CNT) || "3", 10));
  }

  function bindInputs(rows, inputs, goBtn) {
    inputs.forEach((el, idx) => {
      el.onfocus = () => { rows.forEach((r, i) => r.classList.toggle("is-blink", i === idx)); goBtn.classList.remove("is-blink"); };
      el.onkeydown = e => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (idx + 1 < inputs.length) inputs.at(idx + 1).focus();
        else { el.blur(); rows.forEach(r => r.classList.remove("is-blink")); goBtn.classList.add("is-blink"); }
      };
    });
  }
  bindInputs([$("rowEmail"), $("rowPass")], [$("inEmail"), $("inPass")], $("btnStart"));
  bindInputs([$("rRowName"), $("rRowEmail"), $("rRowPass")], [$("regName"), $("regEmail"), $("regPass")], $("btnFirstGo"));

  async function sha256(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function saveAccount(data) {
    localStorage.setItem(K.AUTH, JSON.stringify({ loggedIn: true, email: data.email || "", name: data.name || "" }));
    if (!localStorage.getItem(K.SWIM)) localStorage.setItem(K.SWIM, JSON.stringify(data.swimmers || [{ id: "OCT-0001" }, { id: "OCT-0002" }, { id: "OCT-0003" }]));
    if (!localStorage.getItem(K.ID)) localStorage.setItem(K.ID, data.activeId || "OCT-0001");
    localStorage.setItem(K.PLAN, data.plan || "free");
    if (data.plan === "lite") localStorage.setItem(K.REM, String(data.remain ?? 7));
  }

  function showTop() {
    $("logoWrap").classList.add("hidden"); $("loginScreen").classList.add("hidden"); $("topScreen").classList.remove("hidden");
    window.OctIntro.drawWatermark();
    const plan = localStorage.getItem(K.PLAN) || "free";
    $("topId").textContent = localStorage.getItem(K.ID) || "OCT-0001";
    $("topRem").textContent = plan === "free" ? "今月残" + getFreeRemain() + "回" : (plan === "lite" ? "残" + (localStorage.getItem(K.REM) || "0") + "回" : "");
    document.querySelectorAll(".t-cmd[data-lock='1']").forEach(btn => {
      const isLock = plan === "free";
      btn.classList.toggle("is-lock", isLock);
      btn.querySelector(".ico").textContent = isLock ? "🔒" : "";
    });
  }

  function loadAndShow(afterFn) {
    ["menuTop", "panCont", "panFirst"].forEach(id => $(id).classList.add("hidden"));
    $("panLoad").classList.remove("hidden");
    window.OctIntro.playOctoLoad("loadCanvas", () => { $("panLoad").classList.add("hidden"); afterFn(); });
  }

  $("cmdCont").onclick = () => {
    $("cmdCont").classList.remove("is-blink"); $("cmdCont").classList.add("is-lit");
    $("cmdFirst").classList.remove("is-lit", "is-blink");
    $("panFirst").classList.add("hidden"); $("panCont").classList.remove("hidden"); $("inEmail").focus();
  };
  $("cmdFirst").onclick = () => {
    $("cmdFirst").classList.remove("is-blink"); $("cmdFirst").classList.add("is-lit");
    $("cmdCont").classList.remove("is-lit", "is-blink");
    $("panCont").classList.add("hidden"); $("panFirst").classList.remove("hidden");
  };

  $("subTut").onclick = () => {
    firstMode = "tut";
    $("subTut").classList.remove("is-lit"); $("subTut").classList.add("is-blink");
    $("subReg").classList.remove("is-lit", "is-blink");
    $("boxReg").classList.add("hidden"); $("btnFirstGo").classList.add("is-blink");
  };
  $("subReg").onclick = () => {
    firstMode = "reg";
    $("subReg").classList.remove("is-blink"); $("subReg").classList.add("is-lit");
    $("subTut").classList.remove("is-lit", "is-blink");
    $("boxReg").classList.remove("hidden"); $("btnFirstGo").classList.remove("is-blink"); $("regName").focus();
  };

  $("btnStart").onclick = async () => {
    $("loginErr").classList.add("hidden");
    const email = $("inEmail").value.trim(), pass = $("inPass").value;
    if (!email || !pass) { $("loginErr").textContent = "メールアドレスと合言葉を入力してください。"; $("loginErr").classList.remove("hidden"); return; }
    if (!GAS_URL) { saveAccount({ email, plan: localStorage.getItem(K.PLAN) || "free" }); loadAndShow(showTop); return; }
    try {
      const res = await fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action: "login", email, pass_hash: await sha256(pass) }) });
      const data = await res.json();
      if (!data.ok) { $("loginErr").textContent = data.message || "ログインできませんでした。"; $("loginErr").classList.remove("hidden"); return; }
      saveAccount(data); loadAndShow(showTop);
    } catch { $("loginErr").textContent = "通信エラーが発生しました。"; $("loginErr").classList.remove("hidden"); }
  };

  $("btnFirstGo").onclick = () => {
    if (firstMode === "tut") { location.href = "tutorial.html"; return; }
    const name = $("regName").value.trim(), email = $("regEmail").value.trim(), pass = $("regPass").value;
    if (!name || !email || !pass) { alert("お名前・メールアドレス・合言葉をすべて入力してください。"); return; }
    saveAccount({ name, email, plan: "free" });
    loadAndShow(() => {
      $("doneInfo").innerHTML = `お名前：${name} 様<br>選手ID：${localStorage.getItem(K.ID) || "OCT-0001"}<br>体験枠：15m計測（今月あと${getFreeRemain()}回）`;
      $("panDone").classList.remove("hidden");
    });
  };
  $("btnToQuest").onclick = showTop;

  const tCmds = document.querySelectorAll(".t-cmd[data-url]");
  tCmds.forEach(btn => {
    btn.onclick = () => {
      const plan = localStorage.getItem(K.PLAN) || "free", url = btn.getAttribute("data-url");
      if (plan === "free" && btn.getAttribute("data-lock") === "1") { $("lockModal").classList.remove("hidden"); return; }
      if (!btn.classList.contains("is-blink") && !btn.classList.contains("is-lit")) {
        tCmds.forEach(b => b.classList.remove("is-blink", "is-lit"));
        btn.classList.add("is-blink"); return;
      }
      if (btn.classList.contains("is-blink")) { btn.classList.remove("is-blink"); btn.classList.add("is-lit"); return; }
      if (plan === "free" && url === "15sprint.html" && getFreeRemain() <= 0) { alert("今月の体験枠（3回）を使い切りました。来月1日にリセットされます。"); return; }
      $("topMain").classList.add("hidden"); $("topLoad").classList.remove("hidden");
      window.OctIntro.playOctoLoad("topLoadCanvas", () => { location.href = url; });
    };
  });

  $("mClose").onclick = () => $("lockModal").classList.add("hidden");
  $("mTestUnlock").onclick = () => { localStorage.setItem(K.PLAN, "lite"); localStorage.setItem(K.REM, "7"); $("lockModal").classList.add("hidden"); showTop(); };
  $("btnLogout").onclick = () => { localStorage.removeItem(K.AUTH); location.reload(); };
  $("btnQuit").onclick = () => { if (confirm("冒険の書（端末内の登録・ログデータ）を消去して退会しますか？")) { localStorage.clear(); location.reload(); } };

  if (localStorage.getItem(K.AUTH)) showTop(); else window.OctIntro.playLogoDrop();
})();
