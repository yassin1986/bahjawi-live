"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 5) Dice · الزهر (فردية)
   زهرين 1-6. رهانات: فوق 7 · تحت 7 · بالضبط 7 · جوج بحال بحال.
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  var DOTS = { 1:[4], 2:[0,8], 3:[0,4,8], 4:[0,2,6,8], 5:[0,2,4,6,8], 6:[0,2,3,5,6,8] };
  var STAKES = [10, 25, 50, 100];
  var BETS = [
    { id:"over",  pay:1, odds:15, name:{ar:"فوق 7",fr:"Plus de 7",en:"Over 7"} },
    { id:"under", pay:1, odds:15, name:{ar:"تحت 7",fr:"Moins de 7",en:"Under 7"} },
    { id:"seven", pay:4, odds:6,  name:{ar:"بالضبط 7",fr:"Exactement 7",en:"Exactly 7"} },
    { id:"dbl",   pay:4, odds:6,  name:{ar:"جوج بحال بحال",fr:"Double",en:"Doubles"} }
  ];

  function faceHtml(n){
    var on = DOTS[n] || [];
    var h = "";
    for(var i = 0; i < 9; i++) h += '<span class="' + (on.indexOf(i) >= 0 ? "on" : "") + '"></span>';
    return h;
  }

  CasinoCore.register({
    id: "dice",
    ico: "🎲",
    art: "🎲",
    type: "solo",
    name: { ar:"الزهر", fr:"Dés", en:"Dice" },
    tag:  { ar:"زهرين · 4 رهانات", fr:"2 dés · 4 mises", en:"2 dice · 4 bets" },
    typeNote: { ar:"ضد الدار: فردية فهذا المعاينة", fr:"Contre la maison", en:"Against the house" },
    rules: {
      ar: [
        "فردية: أنت ضد الكازينو، دون لاعبين آخرين.",
        "اختار الرهان ثم اختار واحد من الخيارات الأربعة:",
        "فوق 7 (8 حتى 12) يدفع ×1 · تحت 7 (2 حتى 6) يدفع ×1.",
        "بالضبط 7 يدفع ×4 · جوج بحال بحال (1-1، 2-2…) يدفع ×4.",
        "الزهرين كيتغيرو عشوائياً فكل دورة. الرهان كيتخصم قبل الرمية.",
        "الوضع المجاني دون عملات، والعملات كلها افتراضية ليس نقود حقيقية."
      ],
      fr: [
        "Solo : vous contre la maison.",
        "Choisissez la mise puis une des quatre options :",
        "Plus de 7 (8 à 12) paie ×1 · Moins de 7 (2 à 6) paie ×1.",
        "Exactement 7 paie ×4 · Double (1-1, 2-2…) paie ×4.",
        "Les dés sont tirés au hasard à chaque manche, mise débitée avant le lancer.",
        "Mode gratuit sans jetons ; jetons virtuels, pas d'argent réel."
      ],
      en: [
        "Solo: you against the house.",
        "Pick a stake then one of four options:",
        "Over 7 (8 to 12) pays ×1 · Under 7 (2 to 6) pays ×1.",
        "Exactly 7 pays ×4 · Doubles (1-1, 2-2…) pay ×4.",
        "Both dice are random each roll, stake charged before the throw.",
        "Free play uses no chips; all chips are virtual, not real money."
      ]
    },
    mount: function(stage, api){
      var stake = 25, betId = "over", busy = false, timers = [];

      stage.innerHTML =
        '<div class="csDiceTable">' +
          '<div class="csDiceWrap">' +
            '<div class="csDieCell"><div class="csDie realDie" data-die="0">' + faceHtml(6) + '</div><div class="csDieShadow"></div></div>' +
            '<div class="csDieCell"><div class="csDie realDie" data-die="1">' + faceHtml(3) + '</div><div class="csDieShadow"></div></div>' +
          '</div>' +
          '<div class="csDiceSum" data-ui="sum">' + api.esc(api.tr({ar:"المجموع: —",fr:"Total : —",en:"Total: —"})) + '</div>' +
        '</div>' +
        '<div class="csRow between" style="margin:10px 0 3px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<p class="csP" style="margin:10px 0 5px">' + api.esc(api.tr({ar:"الخيار",fr:"Option",en:"Option"})) + '</p>' +
        '<div class="csChips" data-ui="bets"></div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<button class="csBtn primary block" type="button" data-ui="roll">' +
          api.esc(api.tr({ar:"رمّي الزهر",fr:"Lancer les dés",en:"Roll"})) + '</button>';

      var dice = [].slice.call(stage.querySelectorAll("[data-die]"));
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var betsBox = stage.querySelector("[data-ui=bets]");
      var msg = stage.querySelector("[data-ui=msg]");
      var rollBtn = stage.querySelector("[data-ui=roll]");
      var sumEl = stage.querySelector("[data-ui=sum]");

      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }
      function paintBets(){
        betsBox.innerHTML = BETS.map(function(b){
          return '<button class="csChip csBetOpt' + (b.id === betId ? " on" : "") + '" type="button" data-bet="' + b.id + '">' +
            api.esc(api.tr(b.name)) + ' ×' + b.pay + '</button>';
        }).join("");
      }
      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }

      async function roll(){
        if(busy) return;
        var myBet = betId;
        var srv = null;
        if(!api.demo()){
          busy = true;
          try{ srv = await api.serverPlay("dice", stake, myBet); }catch(e){ srv = null; }
          if(!srv || srv.error || srv.insufficient){
            busy = false;
            setMsg((srv && srv.insufficient) ? api.t("stakeErr") : api.serverErr(), "bad");
            return;
          }
        }else{
          if(api.stake(stake) === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
          busy = true;
        }
        rollBtn.disabled = true;
        Array.prototype.forEach.call(stage.querySelectorAll(".csChip"), function(b){ b.disabled = true; });
        if(sumEl) sumEl.textContent = api.tr({ar:"الزهر يدور…",fr:"Les dés roulent…",en:"Dice rolling…"});
        setMsg("");
        api.sfx("dice");

        var d1 = (srv && srv.r1 != null) ? Math.max(1, Math.min(6, Number(srv.r1) || 1)) : 1 + Math.floor(Math.random() * 6);
        var d2 = (srv && srv.r2 != null) ? Math.max(1, Math.min(6, Number(srv.r2) || 1)) : 1 + Math.floor(Math.random() * 6);

        dice.forEach(function(el){ el.classList.add("roll"); });
        /* دوران سريع للأوجه */
        var spins = 0;
        var iv = setInterval(function(){
          dice[0].innerHTML = faceHtml(1 + Math.floor(Math.random() * 6));
          dice[1].innerHTML = faceHtml(1 + Math.floor(Math.random() * 6));
          spins++;
          if(spins > 6) clearInterval(iv);
        }, 60);

        timers.push(setTimeout(function(){
          clearInterval(iv);
          dice.forEach(function(el){ el.classList.remove("roll"); });
          dice[0].innerHTML = faceHtml(d1);
          dice[1].innerHTML = faceHtml(d2);
          settle(d1, d2, srv);
        }, 620));
      }

      function settle(d1, d2, srv){
        busy = false; rollBtn.disabled = false;
        Array.prototype.forEach.call(stage.querySelectorAll(".csChip"), function(b){ b.disabled = false; });
        var sum = d1 + d2, isDbl = d1 === d2;
        if(sumEl) sumEl.textContent = api.tr({ar:"المجموع",fr:"Total",en:"Total"}) + " " + sum + (isDbl ? " · " + api.tr({ar:"جوج بحال بحال",fr:"Double",en:"Doubles"}) : "");
        var def = BETS.filter(function(b){ return b.id === betId; })[0];
        var won = false;
        if(betId === "over") won = sum > 7;
        else if(betId === "under") won = sum < 7;
        else if(betId === "seven") won = sum === 7;
        else if(betId === "dbl") won = isDbl;

        var payout = won ? stake * (def.pay + 1) : 0;
        if(srv && srv.payout != null) payout = Math.round(Number(srv.payout) || 0);
        var diceTx = d1 + " · " + d2 + " (" + sum + ")";
        if(won){
          if(!srv) api.pay(payout);
          api.sfx("win");
          setMsg(api.tr({ar:"ربحت",fr:"Gagné",en:"Won"}) + " " + api.fmt(stake * def.pay) + " 🪙 · " + diceTx +
            (api.demo() ? " · " + api.t("demoTag") : ""), "good");
          api.record({ g:"dice", bet:stake, delta: api.demo() ? 0 : stake * def.pay, out:"+" + def.pay,
            detail: api.tr(def.name) + " · " + diceTx });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"خسرت",fr:"Perdu",en:"Lost"}) + " · " + diceTx, "bad");
          api.record({ g:"dice", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss",
            detail: api.tr(def.name) + " · " + diceTx });
        }
        api.refreshBal && api.refreshBal();
      }

      stage.addEventListener("click", function(ev){
        var el = ev.target.closest("button"); if(!el) return;
        if(el.dataset.stake){ if(busy) return; stake = Number(el.dataset.stake); api.sfx("click"); paintChips(); return; }
        if(el.dataset.bet){ if(busy) return; betId = el.dataset.bet; api.sfx("click"); paintBets(); return; }
        if(el === rollBtn) roll();
      });

      paintChips(); paintBets();

      return { destroy: function(){ busy = false; timers.forEach(clearTimeout); timers.length = 0; } };
    }
  });
})();
