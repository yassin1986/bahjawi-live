"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 2) Slot · سلوت بهجاوي (فردية)
   3 بكرات، 6 رموز مغربية. الرموز موزونة (الندرة) لكي اللعبة تبقى معقولة.
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  /* id, emoji, weight, pay3 (مضاعف الربح لو 3 بحال بحال), pay2 */
  var SYM = [
    { id:"coffee", e:"☕", w:6, p3:5,  p2:0.4, name:{ar:"أتاي",fr:"Thé",en:"Tea"} },
    { id:"pot",    e:"🫖", w:5, p3:6,  p2:0.5, name:{ar:"براد",fr:"Théière",en:"Teapot"} },
    { id:"cheb",   e:"🍯", w:4, p3:8,  p2:0.6, name:{ar:"عسل",fr:"Miel",en:"Honey"} },
    { id:"star",   e:"⭐", w:3, p3:12, p2:0.8, name:{ar:"نجمة",fr:"Étoile",en:"Star"} },
    { id:"moon",   e:"🌙", w:2, p3:20, p2:0,   name:{ar:"هلال",fr:"Croissant",en:"Crescent"} },
    { id:"khamsa", e:"🧿", w:1, p3:40, p2:0,   name:{ar:"خميسة",fr:"Khamsa",en:"Khamsa"} }
  ];
  var BAG = [];
  SYM.forEach(function(s){ for(var i = 0; i < s.w; i++) BAG.push(s); });
  var STAKES = [10, 25, 50, 100];

  function pick(){ return BAG[Math.floor(Math.random() * BAG.length)]; }
  function symById(id){ for(var i = 0; i < SYM.length; i++) if(SYM[i].id === id) return SYM[i]; return null; }

  CasinoCore.register({
    id: "slot",
    ico: "🎰",
    art: "🎰",
    type: "solo",
    name: { ar:"سلوت بهجاوي", fr:"Slot Bahjawi", en:"Bahjawi Slot" },
    tag:  { ar:"3 بكرات · 6 رموز", fr:"3 rouleaux · 6 symboles", en:"3 reels · 6 symbols" },
    typeNote: { ar:"ضد الدار: الماكينة هي الخصم", fr:"Contre la machine", en:"Against the machine" },
    rules: {
      ar: [
        "اللعب فردي: أنت ضد الماكينة، دون لاعبين آخرين.",
        "اختار الرهان ثم دور. 3 بكرات يتوقفون على رموز عشوائية موزونة.",
        "3 رموز بحال بحال = الربح حسب الجدول. جوج بحال بحال = ربح صغير على بعض الرموز.",
        "خميسة 🧿 هي أندر رمز وأكبر ربح (×40)، الهلال 🌙 ×20.",
        "الوضع المجاني يتيح لك تجرب دون عملات، والربح ما كيتزادش فالرصيد.",
        "العملات هي نفس عملات بهجاوي الموحدة، افتراضية فقط ليس نقود حقيقية. السجل محلي فهذا المتصفح."
      ],
      fr: [
        "Jeu solo : vous contre la machine.",
        "Choisissez une mise puis lancez. 3 rouleaux s'arrêtent sur des symboles pondérés.",
        "3 symboles identiques = gain selon le tableau. 2 identiques = petit gain sur certains symboles.",
        "Le Khamsa 🧿 est le plus rare et le mieux payé (×40), le croissant 🌙 ×20.",
        "Le mode gratuit permet d'essayer sans jetons, sans créditer les gains.",
        "Jetons virtuels uniquement, pas d'argent réel, historique local."
      ],
      en: [
        "Solo play: you against the machine.",
        "Pick a stake and spin. 3 weighted reels stop on random symbols.",
        "3 matching symbols pay per the table. 2 matching pay a small prize on some symbols.",
        "Khamsa 🧿 is the rarest and biggest (×40); crescent 🌙 ×20.",
        "Free play lets you try without chips and without crediting wins.",
        "Virtual chips only, no real money, local history."
      ]
    },
    mount: function(stage, api){
      var stake = 25, busy = false, timers = [];

      var payRows = SYM.map(function(s){
        return '<span>' + s.e + ' ×3<b>' + s.p3 + '</b></span>';
      }).join("") + SYM.filter(function(s){ return s.p2 > 0; }).map(function(s){
        return '<span>' + s.e + ' ×2<b>' + s.p2 + '</b></span>';
      }).join("");

      stage.innerHTML =
        '<div class="csSlotCabinet" data-ui="cabinet">' +
          '<div class="csSlotMarquee">• BAHJAWI SLOT •</div>' +
          '<div class="csSlotLever" data-ui="lever"><i></i></div>' +
          '<div class="csReels"><div class="csSlotPayline"></div>' +
          '<div class="csReel" data-reel="0"><span class="csReelSpin">🫖☕⭐🧿🌙</span><b data-face>☕</b></div>' +
          '<div class="csReel" data-reel="1"><span class="csReelSpin">⭐🧿🌙🫖☕</span><b data-face>⭐</b></div>' +
          '<div class="csReel" data-reel="2"><span class="csReelSpin">🌙☕🧿⭐🫖</span><b data-face>🌙</b></div>' +
          '</div>' +
          '<div class="csSlotTray" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '</div>' +
        '<div class="csRow between" style="margin-top:11px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<div class="csPay">' + payRows + '</div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<button class="csBtn primary block" type="button" data-ui="spin">' +
          api.esc(api.tr({ar:"دور السلوت",fr:"Tourner",en:"Spin"})) + '</button>';

      var reels = [].slice.call(stage.querySelectorAll("[data-reel]"));
      var faces = reels.map(function(r){ return r.querySelector("[data-face]"); });
      var spinners = reels.map(function(r){ return r.querySelector(".csReelSpin"); });
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var msg = stage.querySelector("[data-ui=msg]");
      var spinBtn = stage.querySelector("[data-ui=spin]");
      var cabinet = stage.querySelector("[data-ui=cabinet]");
      var lever = stage.querySelector("[data-ui=lever]");

      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }

      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }

      function clearHit(){ reels.forEach(function(r){ r.classList.remove("hit"); }); }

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
        if(!srv && api.stake(stake) === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
        busy = true; spinBtn.disabled = true; clearHit(); setMsg("");
        if(cabinet) cabinet.classList.remove("win");
        if(lever){ lever.classList.add("pull"); timers.push(setTimeout(function(){ lever.classList.remove("pull"); }, 520)); }
        chipsBusy(true);
        api.sfx("spin");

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
        busy = false; spinBtn.disabled = false; chipsBusy(false);
        var a = out[0], b = out[1], c = out[2];
        var profit = 0, tag = "·";

        if(a.id === b.id && b.id === c.id){
          profit = Math.round(stake * a.p3);
          tag = "×" + a.p3;
          if(cabinet) cabinet.classList.add("win");
          reels.forEach(function(r){ r.classList.add("hit"); });
        }else{
          var pair = (a.id === b.id) ? a : (b.id === c.id) ? b : (a.id === c.id) ? a : null;
          if(pair && pair.p2 > 0){
            profit = Math.round(stake * pair.p2);
            tag = "×" + pair.p2;
            if(cabinet) cabinet.classList.add("win");
            reels.forEach(function(r, i){
              var f = out[i];
              if(f.id === pair.id) r.classList.add("hit");
            });
          }
        }

        if(srv && srv.payout != null) profit = Math.round(Number(srv.payout) || 0);
        if(profit > 0){
          if(!srv) api.pay(profit);
          api.sfx("win");
          setMsg(api.tr({ar:"ربحت",fr:"Gagné",en:"Won"}) + " " + api.fmt(profit) + " 🪙 (" + tag + ")" +
            (api.demo() ? " · " + api.t("demoTag") : ""), "good");
          api.record({ g:"slot", bet:stake, delta: api.demo() ? 0 : profit - stake, out:tag,
            detail: a.e + b.e + c.e + " " + tag });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"دون ربح هذا الدورة",fr:"Rien cette fois",en:"No win this spin"}), "bad");
          api.record({ g:"slot", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss",
            detail: a.e + b.e + c.e });
        }
        api.refreshBal && api.refreshBal();
      }

      function chipsBusy(off){
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b){ b.disabled = !!off; });
      }

      stage.addEventListener("click", function(ev){
        var b = ev.target.closest("button"); if(!b) return;
        if(b.dataset.stake){ if(busy) return; stake = Number(b.dataset.stake); api.sfx("click"); paintChips(); return; }
        if(b === spinBtn) spin();
      });

      paintChips();

      return { destroy: function(){ busy = false; timers.forEach(clearTimeout); timers.length = 0; } };
    }
  });
})();
