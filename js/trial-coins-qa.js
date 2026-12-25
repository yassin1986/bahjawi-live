/* TRIAL-COINS-PREVIEW only — isolated local test harness.
   Runs only in bahjawi-trial-coins-preview copy. Uses the app's own
   coinsGet/coinsSet/giftById functions. No server wallet (wallet-server.js
   is not loaded in this copy), no SQL, no publish, no LiveKit change. */
(function(){
  function run(){
    try{
      var before = (typeof coinsGet==="function") ? coinsGet() : null;
      var rose = (typeof giftById==="function") ? giftById("rose") : null;
      var catalog = (typeof GIFT_CATALOG!=="undefined" && Array.isArray(GIFT_CATALOG)) ? GIFT_CATALOG : [];
      var first7 = catalog.slice(0,7).map(function(g){ return (g.lb||g.id)+" "+g.cost; }).join(" · ");
      var srv = window.BahjawiServerWallet ? ("present mode="+(window.BahjawiServerWallet.mode?window.BahjawiServerWallet.mode():"?")) : "absent (local mode)";
      var q = new URLSearchParams(location.search);
      var didDeduct = false;
      if(q.get("deduct")==="1" && rose && typeof coinsGet==="function" && typeof coinsSet==="function"){
        if(coinsGet() >= rose.cost){ coinsSet(coinsGet() - rose.cost); didDeduct = true; }
      }
      var after = (typeof coinsGet==="function") ? coinsGet() : null;
      try{ if(typeof paintWalletVal==="function") paintWalletVal(); }catch(e){}
      var el = document.getElementById("walletVal");
      if(el) el.textContent = String(after);
      var panel = document.createElement("div");
      panel.id = "trialCoinsQA";
      panel.dir = "rtl";
      panel.style.cssText = "position:relative;z-index:9998;background:#1c1206;color:#ffe9a8;border:2px solid #b8862b;border-radius:12px;margin:10px;padding:10px 12px;font-size:14px;line-height:1.7;text-align:right";
      panel.innerHTML = "فحص تجريبي محلي من نفس المعاينة:<br>"
        + "محفظة الخادم: " + srv + "<br>"
        + "الرصيد قبل: " + before + " كوينز<br>"
        + "وردة (rose): " + (rose? rose.cost+" كوينز":"غير موجودة") + "<br>"
        + (didDeduct ? ("تم الخصم التجريبي مرة وحدة في هاد التحميل: الرصيد بعد: " + after + " كوينز<br>")
                     : ("بلا خصم في هاد التحميل: الرصيد بعد: " + after + " كوينز<br>"))
        + "أول هدايا من الكتالوغ: " + first7 + "<br>"
        + "هادا ماشي إصلاح لمشكل المحفظة الحي (الوردة 10 بانت 190 وما وصلاتش).";
      var main = document.querySelector("main#app") || document.body;
      if(main && main.parentNode) main.parentNode.insertBefore(panel, main);
      else document.body.appendChild(panel);
      document.title = "تجربة كوينزات محلية " + after;
    }catch(e){
      var p=document.createElement("div"); p.id="trialCoinsQA"; p.textContent="خطأ فحص تجريبي: "+e; document.body.appendChild(p);
    }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded", function(){ setTimeout(run,1200); });
  else setTimeout(run,1200);
})();
