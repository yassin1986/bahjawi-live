"use strict";
/* =============================================================
   BAHJAWI PREMIUM · Super Slot 777 (فردية، كازينو)
   عرض أصلي جديد (777 ذهبي) فوق نفس عقد الخادم "slot" الموجود:
   نفس الرموز الموزونة، نفس جدول الأرباح، نفس حد الرهان 100،
   ونفس حماية الخادم (idempotency + بلا رجوع محلي صامت ملي الخادم يفشل).
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  /* id كيبقى نفس id الخادم باش العقد ما يتبدلش؛ العرض (emoji) جديد كلياً.
     coffee→🍒 ×5 · pot→🍋 ×6 · cheb→🔔 ×8 · star→⭐ ×12 · moon→💎 ×20 · khamsa→7️⃣ ×40 */
  var SYM = [
    { id:"coffee", e:"🍒", w:6, p3:5,  p2:0.4, name:{ar:"كرز",fr:"Cerise",en:"Cherry"} },
    { id:"pot",    e:"🍋", w:5, p3:6,  p2:0.5, name:{ar:"ليمون",fr:"Citron",en:"Lemon"} },
    { id:"cheb",   e:"🔔", w:4, p3:8,  p2:0.6, name:{ar:"جرس",fr:"Cloche",en:"Bell"} },
    { id:"star",   e:"⭐", w:3, p3:12, p2:0.8, name:{ar:"نجمة",fr:"Étoile",en:"Star"} },
    { id:"moon",   e:"💎", w:2, p3:20, p2:0,   name:{ar:"جوهرة",fr:"Gemme",en:"Gem"} },
    { id:"khamsa", e:"7️⃣", w:1, p3:40, p2:0,   name:{ar:"777 الجائزة الكبرى",fr:"Jackpot 777",en:"777 Jackpot"} }
  ];
  var BAG = [];
  SYM.forEach(function(s){ for(var i = 0; i < s.w; i++) BAG.push(s); });
  var STAKES = [10, 25, 50, 100];

  function pick(){ return BAG[Math.floor(Math.random() * BAG.length)]; }
  function symById(id){ for(var i = 0; i < SYM.length; i++) if(SYM[i].id === id) return SYM[i]; return null; }

  CasinoCore.register({
    id: "super777",
    ico: "7️⃣",
    art: "7️⃣",
    type: "solo",
    name: { ar:"Super Slot 777", fr:"Super Slot 777", en:"Super Slot 777" },
    tag:  { ar:"3 بكرات · الجائزة 777 ×40", fr:"3 rouleaux · jackpot 777 ×40", en:"3 reels · 777 jackpot ×40" },
    typeNote: { ar:"ضد الدار: الماكينة هي الخصم", fr:"Contre la machine", en:"Against the machine" },
    rules: {
      ar: [
        "اللعب فردي: نتا والماكينة الذهبية 777، بلا لاعبين آخرين.",
        "اختار الرهان ثم دور البكرات الثلاث. الرموز موزونة بالندرة بحال سلوت بهجاوي.",
        "3 كرز 🍒 = ×5 · 3 ليمون 🍋 = ×6 · 3 جرس 🔔 = ×8 · 3 نجمة ⭐ = ×12 · 3 جوهرة 💎 = ×20.",
        "الجائزة الكبرى: 7️⃣7️⃣7️⃣ = ×40. جوج بحال بحال كيعطيو ربح صغير على الكرز والليمون والجرس والنجمة.",
        "النتائج كتتسجل فالخادم فنفس عقد السلوت الموجود ملي محفظة الخادم مفعلة؛ ملي الخادم ما يجاوبش، اللعبة كتوقف بلا ما تقطع الكوينز وبلا لعب محلي خفي.",
        "الوضع المجاني كيخليك تجرب بلا كوينز وبلا ربح. الكوينز افتراضية فقط، ماشي فلوس حقيقية، بلا شراء وبلا سحب."
      ],
      fr: [
        "Jeu solo contre la machine dorée 777.",
        "Choisissez une mise puis lancez les 3 rouleaux. Symboles pondérés comme le slot Bahjawi.",
        "3 cerises 🍒 = ×5 · 3 citrons 🍋 = ×6 · 3 cloches 🔔 = ×8 · 3 étoiles ⭐ = ×12 · 3 gemmes 💎 = ×20.",
        "Jackpot : 7️⃣7️⃣7️⃣ = ×40. Deux identiques paient un petit gain sur les 4 premiers symboles.",
        "Résultats enregistrés côté serveur via le même contrat slot quand il est actif ; si le serveur ne répond pas, aucun prélèvement et aucun jeu local caché.",
        "Mode gratuit sans jetons ni gains. Jetons virtuels uniquement, pas d'argent réel, aucun achat ni retrait."
      ],
      en: [
        "Solo play against the golden 777 machine.",
        "Pick a stake and spin the 3 reels. Symbols are weighted by rarity, same as Bahjawi Slot.",
        "3 cherries 🍒 = ×5 · 3 lemons 🍋 = ×6 · 3 bells 🔔 = ×8 · 3 stars ⭐ = ×12 · 3 gems 💎 = ×20.",
        "Jackpot: 7️⃣7️⃣7️⃣ = ×40. Two matching pay a small prize on the first four symbols.",
        "Results settle on the server through the existing slot contract when the server wallet is active; if the server fails, no charge and no silent local play.",
        "Free play tries without chips and without payouts. Virtual chips only, no real money, no purchases, no cash-out."
      ]
    },
    mount: function(stage, api){
      var stake = 25, busy = false, timers = [];

      var payRows = SYM.map(function(s){
        return '<span>' + s.e + ' ×3<b>' + s.p3 + '</b></span>';
      }).join("") + SYM.filter(function(s){ return s.p2 > 0; }).map(function(s){
        return '<span>' + s.e + ' ×2<b>' + s.p2 + '</b></span>';
      }).join("");

      var bulbs = "";
      for(var bi = 0; bi < 14; bi++) bulbs += '<i class="s777bulb" style="--d:' + (bi * 0.08).toFixed(2) + 's"></i>';

      stage.innerHTML =
        '<div class="s777cabinet" data-ui="cabinet">' +
        '<div class="s777marq" aria-hidden="true"><div class="s777bulbs">' + bulbs + '</div><div class="s777title"><span>★</span><b>SUPER SLOT 777</b><span>★</span></div></div>' +
        '<div class="s777body">' +
          '<div class="csReels">' +
            '<div class="csReel" data-reel="0"><span class="csReelSpin">7️⃣💎⭐🍒🍋</span><b data-face>7️⃣</b><span class="s777shine"></span></div>' +
            '<div class="csReel" data-reel="1"><span class="csReelSpin">⭐🍒🔔💎7️⃣</span><b data-face>💎</b><span class="s777shine"></span></div>' +
            '<div class="csReel" data-reel="2"><span class="csReelSpin">🍋🔔7️⃣⭐🍒</span><b data-face>⭐</b><span class="s777shine"></span></div>' +
          '</div>' +
          '<button class="s777lever" type="button" data-ui="lever" aria-label="' + api.esc(api.tr({ar:"دور 777",fr:"Tourner 777",en:"Spin 777"})) + '"><span class="s777leverArm"><i></i></span><em>777</em></button>' +
        '</div>' +
        '<div class="s777fx" data-ui="fx" aria-hidden="true"></div>' +
        '<div class="csRow between" style="margin-top:11px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<div class="csPay">' + payRows + '</div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<button class="csBtn primary block" type="button" data-ui="spin">' +
          api.esc(api.tr({ar:"دور 777",fr:"Tourner 777",en:"Spin 777"})) + '</button>' +
        '<div class="s777splash" data-ui="splash" aria-hidden="true"><div class="s777splash7">777</div><div class="s777splashT">SUPER SLOT</div><div class="s777splashAr">جاري التحميل…</div><div class="s777load"><i></i></div></div>' +
        '</div>';

      var reels = [].slice.call(stage.querySelectorAll("[data-reel]"));
      var faces = reels.map(function(r){ return r.querySelector("[data-face]"); });
      var spinners = reels.map(function(r){ return r.querySelector(".csReelSpin"); });
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var msg = stage.querySelector("[data-ui=msg]");
      var spinBtn = stage.querySelector("[data-ui=spin]");
      var marq = stage.querySelector(".s777marq");
      var cab = stage.querySelector("[data-ui=cabinet]");
      var fx = stage.querySelector("[data-ui=fx]");
      var splash = stage.querySelector("[data-ui=splash]");
      var leverBtn = stage.querySelector("[data-ui=lever]");
      if(splash){
        timers.push(setTimeout(function(){ if(splash) splash.classList.add("gone"); timers.push(setTimeout(function(){ if(splash) splash.remove(); }, 500)); }, 1500));
      }
      function burstFx(big){
        if(!fx) return;
        var colsFx = ["#ffd76a","#ff5d8f","#57d7ff","#fff3c4","#7ce7d8","#ff8a3c"];
        var html = "";
        var countFx = big ? 44 : 26;
        for(var fi = 0; fi < countFx; fi++){
          var leftFx = (6 + Math.random() * 88).toFixed(1);
          var dxFx = Math.round((Math.random() - 0.5) * 220);
          var rotFx = Math.round(Math.random() * 640 - 320);
          var delFx = (Math.random() * 0.25).toFixed(2);
          html += '<span class="s777bit" style="left:' + leftFx + '%;--c:' + colsFx[fi % colsFx.length] + ';--dx:' + dxFx + 'px;--r:' + rotFx + 'deg;animation-delay:' + delFx + 's"></span>';
        }
        fx.innerHTML = html;
        timers.push(setTimeout(function(){ fx.innerHTML = ""; if(cab) cab.classList.remove("win"); }, 2000));
      }

      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }
      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }
      function clearHit(){ reels.forEach(function(r){ r.classList.remove("hit"); }); if(marq) marq.classList.remove("jackpot"); if(cab) cab.classList.remove("win"); }
      function chipsBusy(off){
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b){ b.disabled = !!off; });
      }

      async function spin(){
        if(busy) return;
        var srv = null;
        if(!api.demo()){
          busy = true; spinBtn.disabled = true;
          try{ srv = await api.serverPlay("slot", stake, null); }catch(e){ srv = null; }
          if(!srv || srv.error || srv.insufficient){
            busy = false; spinBtn.disabled = false;
            setMsg((srv && srv.insufficient) ? api.t("stakeErr") : api.serverErr(), "bad");
            return;
          }
        }
        if(!srv && api.stake(stake) === -1){ busy = false; spinBtn.disabled = false; setMsg(api.t("stakeErr"), "bad"); return; }
        busy = true; spinBtn.disabled = true; clearHit(); setMsg("");
        chipsBusy(true);
        api.sfx("spin");
        if(leverBtn){ leverBtn.classList.add("pulled"); leverBtn.disabled = true; timers.push(setTimeout(function(){ leverBtn.classList.remove("pulled"); }, 480)); }

        var out = null;
        if(srv && srv.symbols && srv.symbols.length === 3){
          out = srv.symbols.map(symById);
          if(out.indexOf(null) >= 0) out = null;
        }
        if(!out) out = [pick(), pick(), pick()];
        reels.forEach(function(r, i){
          r.classList.add("rolling");
          spinners[i].style.display = "grid";
        });
        out.forEach(function(s, i){
          timers.push(setTimeout(function(){
            faces[i].textContent = s.e;
            reels[i].classList.remove("rolling");
            spinners[i].style.display = "none";
            api.sfx("tick");
            if(i === out.length - 1) settle(out, srv);
          }, 700 + i * 480));
        });
      }

      function settle(out, srv){
        busy = false; spinBtn.disabled = false; if(leverBtn) leverBtn.disabled = false; chipsBusy(false);
        var a = out[0], b = out[1], c = out[2];
        var profit = 0, tag = "·", jackpot = false;

        if(a.id === b.id && b.id === c.id){
          profit = Math.round(stake * a.p3);
          tag = "×" + a.p3;
          jackpot = (a.id === "khamsa");
          reels.forEach(function(r){ r.classList.add("hit"); });
          if(jackpot && marq) marq.classList.add("jackpot");
        }else{
          var pair = (a.id === b.id) ? a : (b.id === c.id) ? b : (a.id === c.id) ? a : null;
          if(pair && pair.p2 > 0){
            profit = Math.round(stake * pair.p2);
            tag = "×" + pair.p2;
            reels.forEach(function(r, i){
              if(out[i].id === pair.id) r.classList.add("hit");
            });
          }
        }

        if(srv && srv.payout != null) profit = Math.round(Number(srv.payout) || 0);
        if(profit > 0){
          if(!srv) api.pay(profit);
          api.sfx("win");
          if(cab) cab.classList.add("win");
          burstFx(jackpot);
          if(jackpot) api.sfx("coin");
          var head = jackpot
            ? api.tr({ar:"🎉 777 JACKPOT! الجائزة الكبرى",fr:"🎉 JACKPOT 777 !",en:"🎉 777 JACKPOT!"})
            : api.tr({ar:"ربحت",fr:"Gagné",en:"Won"});
          setMsg(head + " " + api.fmt(profit) + " 🪙 (" + tag + ")" +
            (api.demo() ? " · " + api.t("demoTag") : ""), "good");
          api.record({ g:"super777", bet:stake, delta: api.demo() ? 0 : profit - stake, out:tag,
            detail: a.e + b.e + c.e + " " + tag });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"بلا ربح هاد الدورة",fr:"Rien cette fois",en:"No win this spin"}), "bad");
          api.record({ g:"super777", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss",
            detail: a.e + b.e + c.e });
        }
        if(api.refreshBal) api.refreshBal();
      }

      stage.addEventListener("click", function(ev){
        var b = ev.target.closest("button"); if(!b) return;
        if(b.dataset.stake){ if(busy) return; stake = Number(b.dataset.stake); api.sfx("click"); paintChips(); return; }
        if(b === spinBtn || b === leverBtn) spin();
      });

      paintChips();

      return { destroy: function(){ busy = false; timers.forEach(clearTimeout); timers.length = 0; if(fx) fx.innerHTML = ""; } };
    }
  });
})();
