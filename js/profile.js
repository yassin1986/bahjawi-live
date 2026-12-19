/* profile.js — صفحة «أنا» بهجاوي (معاينة T908)
   التنظيم بحال لقطة المرجع، ولكن كل قيمة مربوطة بحالة بهجاوي الحقيقية:
   الصورة bjmp.avatar، السمية bjmp.nick، الكوينز coinsGet/محفظة الخادم،
   النقط/المستوى/الفوز/الهدايا من bh_profile_v1 (features.js، محلي على الجهاز)،
   ID من جلسة الحساب الحقيقية (BahjawiServerWallet.userId) ملي كاينة.
   ما كاينش أرقام منسوخة من التطبيق المرجعي، وما كاينش VIP مدفوع: البانر
   بطاقة مستوى صادقة. */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  function setText(id, v){ var el = $(id); if(el && el.textContent !== String(v)) el.textContent = String(v); }
  function toast(m){ try{ if(typeof showToast === "function") showToast(m); }catch(e){} }

  function prof(){
    var o = {};
    try{ o = JSON.parse(localStorage.getItem("bh_profile_v1") || "{}") || {}; }catch(e){ o = {}; }
    o.points = typeof o.points === "number" ? o.points : 0;
    o.wins   = typeof o.wins   === "number" ? o.wins   : 0;
    o.draws  = typeof o.draws  === "number" ? o.draws  : 0;
    o.losses = typeof o.losses === "number" ? o.losses : 0;
    o.gifts  = typeof o.gifts  === "number" ? o.gifts  : 0;
    return o;
  }
  function lvlOf(p){ return 1 + Math.floor((p || 0) / 100); }

  function uidNow(){
    try{ if(window.BahjawiServerWallet){ var u = window.BahjawiServerWallet.userId(); if(u) return String(u); } }catch(e){}
    try{ if(typeof myAuthUid === "function"){ var u2 = myAuthUid(); if(u2) return String(u2); } }catch(e){}
    return "";
  }
  function coinsNow(){
    try{
      if(window.BahjawiServerWallet && window.BahjawiServerWallet.mode && window.BahjawiServerWallet.mode() === "server"){
        var b = window.BahjawiServerWallet.balance();
        if(b != null) return b;
      }
    }catch(e){}
    try{ if(typeof coinsGet === "function") return coinsGet(); }catch(e){}
    return 0;
  }

  var lastSig = "";
  function paintProfile(){
    if(!$("bhProfileHero")) return;
    var o = prof(), L = lvlOf(o.points), u = uidNow();
    var nick = "", av = "";
    try{ if(typeof app !== "undefined"){ nick = app.nick || ""; av = app.avatar || ""; } }catch(e){}
    var coins = coinsNow();
    var sig = [nick, av, coins, o.points, o.wins, o.gifts, u].join("|");
    if(sig === lastSig) return;
    lastSig = sig;

    setText("bhStatGifts", o.gifts);
    setText("bhLevelPill", "⭐ Lv " + L);
    setText("bhWinsPill", "🏆 " + o.wins + " فوز");
    setText("bhGiftsPill", "🎁 " + o.gifts + " هدية");
    setText("bhPointsVal", o.points);
    setText("bhLevelVal2", L);
    setText("bhBannerLevel", "Lv " + L + " · " + o.points + " نقطة · " + o.wins + " فوز");
    setText("bhGoldCoins", coins);

    var idEl = $("bhAccountId"), cp = $("bhCopyIdBtn");
    if(idEl) idEl.textContent = u ? ("ID: " + u.slice(0, 8) + "…") : "ID: دخّل بحسابك باش يبان ID ديالك";
    if(cp){ cp.hidden = !u; cp.dataset.uid = u; }

    var nm = $("meName");
    if(nm) nm.textContent = nick || "ضيف بهجاوي";

    var nav = $("navMeAv");
    if(nav && typeof bhAvatarHTML === "function"){
      nav.innerHTML = bhAvatarHTML(nick || "ب", av, "meAvIn");
    }

    /* بطاقة النقط والمستوى ديال features.js كتمشي فبلاصتها المخصصة */
    var slot = $("bhLevelSlot"), bj = $("bj3Me");
    if(slot && bj && bj.parentNode !== slot) slot.appendChild(bj);
  }

  function scrollToId(id, focusSel){
    var el = $(id);
    if(!el) return false;
    try{ el.scrollIntoView({ behavior: "smooth", block: "start" }); }catch(e){ el.scrollIntoView(); }
    if(focusSel){
      setTimeout(function(){
        var f = document.querySelector(focusSel);
        if(f && f.focus) try{ f.focus({ preventScroll: true }); }catch(e){ f.focus(); }
      }, 350);
    }
    return true;
  }

  function copyText(txt){
    function done(){ toast("تنسخ ID ديالك"); }
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(txt).then(done, function(){ fallback(); });
        return;
      }
    }catch(e){}
    fallback();
    function fallback(){
      try{
        var t = document.createElement("textarea");
        t.value = txt; t.setAttribute("readonly", "");
        t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select();
        document.execCommand("copy");
        t.remove(); done();
      }catch(e){ toast("ما قدرناش ننسخو. اختارو بيدك من بطاقة الحساب"); }
    }
  }

  document.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest("[data-bh-scroll], #bhEditNickBtn, #bhCopyIdBtn") : null;
    if(!t) return;
    if(t.id === "bhCopyIdBtn"){
      var u = uidNow() || t.dataset.uid || "";
      if(u) copyText(u);
      return;
    }
    if(t.id === "bhEditNickBtn"){
      scrollToId("bhNickCard", "#nickInput2");
      return;
    }
    var target = t.getAttribute("data-bh-scroll");
    if(target === "bhAuthSlot") scrollToId(target, "#bhEmail");
    else scrollToId(target);
  });

  document.addEventListener("bh-auth", function(){ lastSig = ""; paintProfile(); });

  paintProfile();
  setInterval(paintProfile, 1500);
  [300, 1000, 2500].forEach(function(ms){ setTimeout(function(){ lastSig = ""; paintProfile(); }, ms); });
})();
