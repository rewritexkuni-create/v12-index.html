/* octagon system / RewritEx — analyze_race v1.2.1 (app.js) */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const K = { AUTH: "oct_auth_v1", ID: "oct_active_id_v1", PLAN: "oct_plan_v1", REM: "oct_remain_v1", SWIM: "oct_swimmers_v1", FREE_YM: "oct_free_ym_v1", FREE_CNT: "oct_free_cnt_v1", BOOT: "oct_boot_v1" };
  const GAS_URL = "";
  let firstMode = "tut";

  function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }
  function ssSet(key, val) { try { sessionStorage.setItem(key, val); } catch (e) {} }

  ssSet(K.BOOT, "1");

  function getFreeRemain() {
    const d = new Date(), ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
    if (lsGet(K.FREE_YM) !== ym) { lsSet(K.FREE_YM, ym); lsSet(K.FREE_CNT, "3"); }
    return Math.max(0, parseInt(lsGet(K.FREE_CNT) || "3", 10));
  }

  function bindInputs(rows, inputs, goBtn) {
    inputs.forEach((el, idx) => {
      el.onfocus = () => { rows.forEach((r, i) => r.classList.toggle("is-blink", i === idx)); goBtn.classList.remove("is-blink"); };
      el.onkeydown = e => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        if (idx + 1 < inputs.length) inputs[idx + 1].focus();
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
    const plan = lsGet(K.PLAN) || "free";
    $("topId").textContent = lsGet(K.ID) || "OCT-0001";
    $("topRem").textContent = plan === "free" ? "今月残" + getFreeRemain() + "回" : (plan === "lite" ? "残" + (lsGet(K.REM) || "0") + "回" : "");
    document.querySelectorAll(".t-cmd[data-lock='1']").forEach(btn => {
      const isLock = plan === "free";
      btn.classList.toggle("is-lock", isLock);
      btn.querySelector(".ico").textContent = isLock ? "🔒" : "";
    });
  }
  $("cmdCont").onclick = () => {
    $("loginCenter").classList.add("is-form-open");
    $("cmdCont").classList.remove("is-blink"); $("cmdCont").classList.add("is-lit");
    $("cmdFirst").classList.remove("is-lit", "is-blink");
    $("panFirst").classList.add("hidden"); $("panCont").classList.remove("hidden"); $("inEmail").focus();
  };
  $("cmdFirst").onclick = () => {
    $("loginCenter").classList.add("is-form-open");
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
    if (!GAS_URL) { saveAccount({ email, plan: lsGet(K.PLAN) || "free" }); window.OctIntro.playOctoLoad(false, showTop); return; }
    try {
      const res = await fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action: "login", email, pass_hash: await sha256(pass) }) });
      const data = await res.json();
      if (!data.ok) { $("loginErr").textContent = data.message || "ログインできませんでした。"; $("loginErr").classList.remove("hidden"); return; }
      saveAccount(data); window.OctIntro.playOctoLoad(false, showTop);
    } catch (e) { $("loginErr").textContent = "通信エラーが発生しました。"; $("loginErr").classList.remove("hidden"); }
  };

  $("btnFirstGo").onclick = () => {
    if (firstMode === "tut") { location.href = "tutorial.html"; return; }
    const name = $("regName").value.trim(), email = $("regEmail").value.trim(), pass = $("regPass").value;
    if (!name || !email || !pass) { alert("お名前・メールアドレス・合言葉をすべて入力してください。"); return; }
    saveAccount({ name, email, plan: "free" });
    window.OctIntro.playOctoLoad(false, () => {
      $("loadOv").classList.add("hidden");
      ["menuTop", "panCont", "panFirst"].forEach(id => $(id).classList.add("hidden"));
      $("doneInfo").innerHTML = "お名前：" + name + " 様<br>選手ID：" + (lsGet(K.ID) || "OCT-0001") + "<br>体験枠：15m計測（今月あと" + getFreeRemain() + "回）";
      $("panDone").classList.remove("hidden");
    });
  };
  $("btnToQuest").onclick = showTop;

  /* TOP画面：1回目タップで点灯（確定） ➔ 2回目タップでローディング＆移動 */
  const tCmds = document.querySelectorAll(".t-cmd[data-url]");
  tCmds.forEach(btn => {
    btn.onclick = () => {
      const plan = lsGet(K.PLAN) || "free", url = btn.getAttribute("data-url");
      if (plan === "free" && btn.getAttribute("data-lock") === "1") { $("lockModal").classList.remove("hidden"); return; }
      if (!btn.classList.contains("is-lit")) {
        tCmds.forEach(b => b.classList.remove("is-blink", "is-lit"));
        btn.classList.add("is-lit");
        return;
      }
      if (plan === "free" && url === "15sprint.html" && getFreeRemain() <= 0) { alert("今月の体験枠（3回）を使い切りました。来月1日にリセットされます。"); return; }
      window.OctIntro.playOctoLoad(true, () => { location.href = url; });
    };
  });

  $("mClose").onclick = () => $("lockModal").classList.add("hidden");
  $("mTestUnlock").onclick = () => { lsSet(K.PLAN, "lite"); lsSet(K.REM, "7"); $("lockModal").classList.add("hidden"); showTop(); };
  $("btnLogout").onclick = () => { lsDel(K.AUTH); location.reload(); };
  $("btnQuit").onclick = () => { if (confirm("冒険の書（端末内の登録・ログデータ）を消去して退会しますか？")) { try { localStorage.clear(); } catch (e) {} location.reload(); } };

  window.addEventListener("pageshow", () => { $("loadOv").classList.add("hidden"); });
  if (lsGet(K.AUTH)) showTop(); else window.OctIntro.playLogoDrop();
})();
