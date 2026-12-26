"use strict";
/* settings.js - لوحة إعدادات مستقلة (معاينة). تسجل نفسها في TABS/VIEW_IDS وتلف paint
   بنفس نمط casino-core، بلا مساس بـ shell/engine. تربط فقط وظائف موجودة فعلاً:
   الاسم (bjmp.nick)، اللغة (data-lang)، إظهار الغرفة (bjmp.lobbyHidden)،
   بطاقات «أنا»، وتسجيل الخروج (BHAuth + BahjawiServerWallet). الباقي «غير متاحة» صراحة.
   ما كتبدل لا الصوت ولا LiveKit ولا المحفظة ولا الألعاب. */
(function(){
  var S = window;
  function $(id){ return document.getElementById(id); }
  function toast(msg){ try{ if(typeof S.showToast === "function") S.showToast(msg); }catch(e){} }
  function tr(key, fallback){
    try{ if(typeof S.t === "function"){ var v = S.t(key); if(v && v !== key) return v; } }catch(e){}
    return fallback;
  }
  /* جلسة «حقيقي» = جلسة بريد فـBHAuth فيها توكنات كاملة الشكل (access JWT بثلاثة
     أجزاء + refresh) وuid وإيميل. جلسة محفظة الضيف المجهولة (wallet-server كيصاوبها
     وحدو باش الرصيد يعيش) ما كتعتبرش تسجيل دخول وما كتفعّلش زر الخروج، والجلسة
     الوهمية غير كاملة الشكل كتبقى زائر. auth.js بوحدو كيتحقق من الخادم ويمسح الجلسة
     إلا رد 401؛ هنا كنعرضو غير الحالة المحلية الموثوقة الشكل. */
  function realEmailSession(){
    try{
      var s = (S.BHAuth && BHAuth.current && BHAuth.current()) || null;
      if(!s || !s.user || !s.user.id || !s.user.email || !s.access_token || !s.refresh_token) return null;
      if(String(s.access_token).split(".").length !== 3) return null;
      return s;
    }catch(e){ return null; }
  }
  function accountEmail(){
    var s = realEmailSession();
    return s ? (s.user.email || "") : "";
  }
  function hasEmailSession(){ return !!realEmailSession(); }
  function walletBal(){ try{ var w = S.BahjawiServerWallet; if(w && typeof w.balance === "function") return w.balance(); }catch(e){} return null; }
  function walletMode(){ try{ return S.BahjawiServerWallet ? (BahjawiServerWallet.mode() || "local") : "local"; }catch(e){ return "local"; } }
  function walletEarn(){ try{ var w = S.BahjawiServerWallet; if(w && typeof w.earnings === "function") return w.earnings(); }catch(e){} return null; }
  function curLang(){ try{ return (S.app && app.lang) || "ar"; }catch(e){ return "ar"; } }
  function langName(l){ return l === "fr" ? "Français" : (l === "en" ? "English" : "العربية"); }

  function renderSettings(){
    var inp = $("setNickInput");
    if(inp && document.activeElement !== inp){ inp.value = (S.app && app.nick) || ""; }
    var email = accountEmail();
    var st = $("setAccountState");
    if(st){
      st.textContent = email ? ("مسجل بالبريد: " + email) : "زائر دابا — سجل بالبريد من بطاقة الحساب فـ«أنا» باش يتحفظ التقدم ديالك";
      st.classList.toggle("ltr", !!email);
    }
    var ws = $("setWalletState");
    if(ws){
      var b = walletBal();
      var earnSuffix = "";
      var we = walletEarn();
      if(we !== null && we !== undefined && walletMode() === "server") earnSuffix = " · أرباح الهدايا: " + we + " 🪙 (منفصلة)";
      if(b === null || b === undefined) ws.textContent = "…";
      else if(realEmailSession()) ws.textContent = "الرصيد: " + b + " كوينز" + earnSuffix + " · " + (walletMode() === "server" ? "مربوط بالسيرفر" : "محلي على هاد الجهاز");
      else ws.textContent = "الرصيد: " + b + " كوينز" + earnSuffix + " · وضع الزائر (بلا حساب بريد)";
    }
    var sw = $("setLobbyToggle");
    if(sw && typeof lobbyHidden === "function"){
      sw.setAttribute("aria-checked", lobbyHidden() ? "false" : "true");
    }
    var lr = $("setLangRow");
    if(lr){
      var btns = lr.querySelectorAll("button[data-lang]");
      for(var i = 0; btns.length > i; i++){
        btns[i].classList.toggle("on", btns[i].getAttribute("data-lang") === curLang());
      }
    }
    var ls = $("setLangState");
    if(ls) ls.textContent = "اللغة الحالية: " + langName(curLang()) + " — كتحفظ على هاد الجهاز";
    var hasE = hasEmailSession();
    var out = $("setLogoutBtn"), hint = $("setLogoutHint");
    if(out) out.disabled = !hasE;
    if(hint){
      hint.textContent = hasE
        ? ("مسجل بالبريد: " + email + " — تسجيل الخروج كيمسح الجلسة من هاد الجهاز.")
        : "نتا زائر دابا — ما كاين حتى حساب بريد مسجل على هاد الجهاز، والزر معطل.";
    }
  }

  function saveNick(){
    var inp = $("setNickInput"); if(!inp) return;
    var v = (inp.value || "").trim().slice(0, 16);
    if(!v){ toast(tr("nickEmpty", "كتب سميتك أولا")); return; }
    if(S.app) app.nick = v;
    try{ localStorage.setItem("bjmp.nick", v); }catch(e){}
    ["nickInput", "nickInput2"].forEach(function(id){ var el = $(id); if(el) el.value = v; });
    if(S.app && app.code && typeof S.send === "function"){
      try{
        S.send({ t: "hello", from: app.peerId, name: app.nick, joinedAt: app.joinedAt, lang: app.lang,
          wu: (typeof S.myAuthUid === "function" ? S.myAuthUid() : null),
          pic: (typeof S.myPicUrl === "function" ? (S.myPicUrl() || null) : null) });
      }catch(e){}
    }
    try{ if(typeof lobbyAnnounce === "function") lobbyAnnounce(); }catch(e){}
    try{ if(typeof renderHomeRooms === "function") renderHomeRooms(); }catch(e){}
    toast(tr("nickSaved", "تحفظ الاسم"));
    renderSettings();
    try{ if(typeof S.paint === "function") S.paint(); }catch(e){}
  }

  function goMeTo(ids){
    if(typeof S.goTab === "function") S.goTab("me");
    setTimeout(function(){
      for(var i = 0; ids.length > i; i++){
        var c = $(ids[i]);
        if(c){ try{ c.scrollIntoView({ behavior: "smooth", block: "start" }); }catch(e){} break; }
      }
    }, 80);
  }

  function doLogout(){
    /* الخروج كيتفعّل غير بجلسة بريد حقيقية الشكل؛ من بعدها كنمسحو حتى جلسة
       المحفظة المحلية فهاد الجهاز (نفس سلوك «خروج» فبطاقة الحساب + المحفظة). */
    if(!hasEmailSession()) return;
    var p = Promise.resolve();
    if(S.BHAuth && BHAuth.signOut){
      p = p.then(function(){ return BHAuth.signOut(); }).catch(function(){});
    }
    if(S.BahjawiServerWallet && BahjawiServerWallet.signOut){
      p = p.then(function(){ return BahjawiServerWallet.signOut(); }).catch(function(){});
    }
    p.then(function(){
      renderSettings();
      try{ if(typeof S.paint === "function") S.paint(); }catch(e){}
      toast("تسجل الخروج من هاد الجهاز");
    });
  }

  function bind(){
    var back = $("setBackBtn");
    if(back) back.addEventListener("click", function(){ if(typeof S.goTab === "function") S.goTab("me"); });
    var entry = $("setEntryBtn");
    if(entry) entry.addEventListener("click", function(){ if(typeof S.goTab === "function") S.goTab("settings"); });
    var save = $("setNickSave");
    if(save) save.addEventListener("click", saveNick);
    var nickInp = $("setNickInput");
    if(nickInp) nickInp.addEventListener("keydown", function(ev){ if(ev.key === "Enter") saveNick(); });
    var sw = $("setLobbyToggle");
    if(sw){
      var flip = function(){
        if(typeof setLobbyHidden !== "function") return;
        setLobbyHidden(!(typeof lobbyHidden === "function" ? lobbyHidden() : false));
        if(typeof paintLobbyToggle === "function") paintLobbyToggle();
        if(typeof paintLobbyUi === "function") paintLobbyUi();
        renderSettings();
        toast((typeof lobbyHidden === "function" && lobbyHidden()) ? "غرفتك ما غتبانش فاللائحة دابا" : "غرفتك باينة فاللائحة");
      };
      sw.addEventListener("click", flip);
      sw.addEventListener("keydown", function(ev){ if(ev.key === " " || ev.key === "Enter"){ ev.preventDefault(); flip(); } });
    }
    var goAuth = $("setGoAuth"); if(goAuth) goAuth.addEventListener("click", function(){ goMeTo(["bhAuthCard", "bhAuthSlot"]); });
    var goWal = $("setGoWallet"); if(goWal) goWal.addEventListener("click", function(){ goMeTo(["meWalletCard"]); });
    var goNot = $("setGoNotif"); if(goNot) goNot.addEventListener("click", function(){ goMeTo(["meNotifCard"]); });
    var goAdm = $("setGoAdmin"); if(goAdm) goAdm.addEventListener("click", function(){ goMeTo(["adminCard"]); });
    var lr = $("setLangRow");
    if(lr) lr.addEventListener("click", function(){ setTimeout(renderSettings, 0); });
    var out = $("setLogoutBtn");
    if(out) out.addEventListener("click", doLogout);
  }

  function hookPaint(){
    if(typeof S.paint !== "function") return;
    var _p = S.paint;
    S.paint = function(){
      _p.apply(null, arguments);
      try{ if(S.app && app.screen === "settings") renderSettings(); }catch(e){}
    };
  }

  (function init(){
    try{
      if(S.TABS && S.TABS.indexOf("settings") === -1) S.TABS.push("settings");
      if(S.VIEW_IDS) S.VIEW_IDS.settings = "vSettings";
    }catch(e){}
    bind();
    hookPaint();
    try{ document.addEventListener("bh-auth", function(){ renderSettings(); }); }catch(e){}
    setTimeout(function(){ try{ renderSettings(); }catch(e){} }, 400);
  })();

  S.BahjawiSettings = { render: renderSettings, saveNick: saveNick };
})();
