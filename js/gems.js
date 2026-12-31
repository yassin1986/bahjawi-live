"use strict";
/* =========================================================
   gems.js · نظام الجواهر (معاينة فقط، مسودة 31 Dec)
   حتى يفعّل ياسين database/gems-DRAFT1231A.sql بموافقة منفصلة
   ونسخة احتياطية مختبرة، الرصيد يبقى 0 بلا بيانات وهمية.
   المقترح للمراجعة (ماشي قرار نهائي): المستقبل كيربح جوهرة
   على كل 10 كوينز توصلاتو كهدية، و1 جوهرة = 10 كوينز فالتحويل.
   بلا زر تحويل وهمي هنا؛ الصوت/الكوينز/الدخول ما يتبدلوش.
   ========================================================= */
(function(){
  var PROPOSED = { coinsReceivedPerGem: 10, coinsPerGemOnConvert: 10 };
  var balance = 0, applied = false, started = false;
  function $(id){ return document.getElementById(id); }
  function wallet(){ return window.BahjawiServerWallet || null; }
  function paint(){
    var v = $("meGemsVal"); if(v) v.textContent = String(balance);
    var h = $("meGemsHint");
    if(h) h.textContent = applied
      ? "الجواهر كتجي من الهدايا اللي كتوصل بيها، وتقدر تحوّلها لعملات من المحفظة."
      : "الجواهر كتجي من الهدايا اللي كتوصل بيها — مسودة معاينة، نظام الجواهر مازال ما مطبق فالخادم حتى يفعّلو ياسين.";
  }
  function load(){
    paint();
    var w = wallet();
    if(!w || !w.rpc || !w.userId || !w.userId()) return;
    w.rpc("gems_get_mine", {}).then(function(res){
      if(res && res.ok && res.data && typeof res.data.gems !== "undefined"){
        balance = Math.max(0, Math.floor(Number(res.data.gems) || 0));
        applied = true; paint();
      }
    }).catch(function(){ /* مسودة: RPC ما كاينش بعد، نبقاو على 0 الصادق */ });
  }
  window.BahjawiGems = { status: function(){ return applied ? "applied" : "draft-not-applied"; }, balance: function(){ return balance; }, proposedRates: PROPOSED, paint: paint, load: load };
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
  document.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest('[data-tab="me"], a[href="#meWalletCard"]') : null;
    if(t && started !== true){ started = true; setTimeout(load, 300); }
  });
})();
