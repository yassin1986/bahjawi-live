"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 3) Roulette · الروليت (فردية)
   روليت أوروبي بصفر وأزل (37 خانة). خيارات: رقم، أحمر/أسود، فردي/زوجي،
   صغير/كبير، دزينات. الكرة كتحوم وتوقف على الرقم الفائز.
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  var ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  var RED = { 1:1,3:1,5:1,7:1,9:1,12:1,14:1,16:1,18:1,19:1,21:1,23:1,25:1,27:1,30:1,32:1,34:1,36:1 };
  var STAKES = [10, 25, 50, 100];

  function color(n){ return n === 0 ? "g" : (RED[n] ? "r" : "b"); }
  function posOnWheel(n){ return ORDER.indexOf(n); }

  CasinoCore.register({
    id: "roulette",
    ico: "🎯",
    art: "🎯",
    type: "solo",
    name: { ar:"الروليت", fr:"Roulette", en:"Roulette" },
    tag:  { ar:"صفر وأزل · 37 خانة", fr:"Zéro unique · 37 cases", en:"Single zero · 37 pockets" },
    typeNote: { ar:"ضد الدار: تلعب على الطاولة، دون لاعبين آخرين", fr:"Contre la maison", en:"Against the house" },
    rules: {
      ar: [
        "روليت أوروبي بصفر واحد (0 حتى 36)، فردي: أنت ضد الطاولة.",
        "اختار الرهان (10 · 25 · 50 · 100 كوين تجريبي)، ثم اختار واحد من الخيارات.",
        "رقم واحد يدفع ×35، أحمر/أسود · فردي/زوجي · صغير/كبير يدفعو ×1، الدزينة ×2.",
        "الصفر كيخسر جميع الرهانات الخارجية (أحمر/أسود، فردي/زوجي، دزينة...).",
        "رهان واحد فكل دورة، والكرة تتوقف على الخانة الفائزة.",
        "الوضع المجاني دون عملات، والعملات كلها افتراضية ليس نقود حقيقية."
      ],
      fr: [
        "Roulette européenne à zéro unique (0 à 36), solo : vous contre la table.",
        "Choisissez une mise (10 · 25 · 50 · 100 jetons démo) puis une case.",
        "Numéro plein ×35, rouge/noir · pair/impair · manque/passe ×1, douzaine ×2.",
        "Le zéro fait perdre toutes les chances extérieures.",
        "Une seule mise par tour, la bille s'arrête sur la case gagnante.",
        "Mode gratuit sans jetons ; jetons virtuels, pas d'argent réel."
      ],
      en: [
        "Single-zero European roulette (0 to 36), solo: you against the table.",
        "Pick a stake (10 · 25 · 50 · 100 demo chips), then one bet.",
        "Straight number pays ×35, red/black · odd/even · low/high ×1, dozen ×2.",
        "Zero loses every outside bet.",
        "One bet per spin, the ball lands on the winning pocket.",
        "Free play uses no chips; all chips are virtual, not real money."
      ]
    },
    mount: function(stage, api){
      var stake = 25, bet = null, busy = false, timers = [];

      function sectorPath(i, n, rOut, rIn, cx, cy){
        var step = (Math.PI * 2) / n;
        var a0 = i * step - Math.PI / 2 - step / 2;
        var a1 = a0 + step;
        function pt(r, a){ return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }
        var p0 = pt(rOut, a0), p1 = pt(rOut, a1), p2 = pt(rIn, a1), p3 = pt(rIn, a0);
        return "M" + p0[0].toFixed(1) + " " + p0[1].toFixed(1) +
               " A" + rOut + " " + rOut + " 0 0 1 " + p1[0].toFixed(1) + " " + p1[1].toFixed(1) +
               " L" + p2[0].toFixed(1) + " " + p2[1].toFixed(1) +
               " A" + rIn + " " + rIn + " 0 0 0 " + p3[0].toFixed(1) + " " + p3[1].toFixed(1) + " Z";
      }

      var S = 250, C = 125;
      var wheel = '<svg class="csRouWheel" viewBox="0 0 250 250" aria-hidden="true">' +
        '<defs>' +
        '<radialGradient id="rouWood" cx="50%" cy="42%" r="68%"><stop offset="0%" stop-color="#8a5a33"/><stop offset="55%" stop-color="#6b3d20"/><stop offset="85%" stop-color="#4a2812"/><stop offset="100%" stop-color="#2e1709"/></radialGradient>' +
        '<radialGradient id="rouCone" cx="50%" cy="38%" r="72%"><stop offset="0%" stop-color="#4a2c39"/><stop offset="60%" stop-color="#241119"/><stop offset="100%" stop-color="#0d0509"/></radialGradient>' +
        '<linearGradient id="rouMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f6e9c6"/><stop offset="38%" stop-color="#c39a47"/><stop offset="72%" stop-color="#7a5c22"/><stop offset="100%" stop-color="#e9bd58"/></linearGradient>' +
        '<radialGradient id="rouBallGrad" cx="35%" cy="30%" r="82%"><stop offset="0%" stop-color="#ffffff"/><stop offset="35%" stop-color="#e8edf2"/><stop offset="75%" stop-color="#9aa5b1"/><stop offset="100%" stop-color="#5b6672"/></radialGradient>' +
        '</defs>' +
        '<circle cx="125" cy="125" r="124" fill="url(#rouWood)"/>' +
        '<circle cx="125" cy="125" r="121" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="2"/>' +
        '<circle cx="125" cy="125" r="113" fill="none" stroke="url(#rouMetal)" stroke-width="7" opacity=".95"/>' +
        '<path d="M 38 68 A 113 113 0 0 1 108 15" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M 212 182 A 113 113 0 0 1 142 235" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="3" stroke-linecap="round"/>' +
        '<g id="rouRot">' +
        '<circle cx="125" cy="125" r="79" fill="url(#rouCone)" stroke="rgba(233,189,88,.45)" stroke-width="1.5"/>';
      ORDER.forEach(function(n, i){
        wheel += '<path class="rouPocket" data-pocket="' + n + '" d="' + sectorPath(i, 37, 104, 80, C, C) + '" fill="' +
          (n === 0 ? "#149a63" : (RED[n] ? "#b01e2e" : "#171016")) + '" stroke="rgba(0,0,0,.4)" stroke-width=".6"/>';
      });
      for(var fi = 0; fi < 37; fi++){
        var fa = fi * (Math.PI * 2 / 37) - Math.PI / 2 - (Math.PI / 37);
        wheel += '<line x1="' + (C + Math.cos(fa) * 80).toFixed(1) + '" y1="' + (C + Math.sin(fa) * 80).toFixed(1) +
          '" x2="' + (C + Math.cos(fa) * 104).toFixed(1) + '" y2="' + (C + Math.sin(fa) * 104).toFixed(1) +
          '" stroke="rgba(232,226,210,.8)" stroke-width="1.1"/>';
      }
      ORDER.forEach(function(n, i){
        var na = i * (Math.PI * 2 / 37) - Math.PI / 2;
        var nx = C + Math.cos(na) * 92, ny = C + Math.sin(na) * 92;
        wheel += '<text x="' + nx.toFixed(1) + '" y="' + ny.toFixed(1) + '" fill="#fff" font-size="8" font-weight="800" text-anchor="middle" dominant-baseline="central" transform="rotate(' + (na * 180 / Math.PI + 90).toFixed(1) + ' ' + nx.toFixed(1) + ' ' + ny.toFixed(1) + ')" font-family="Tajawal,Segoe UI,sans-serif">' + n + '</text>';
      });
      [[0],[90],[180],[270]].forEach(function(rot){
        wheel += '<g transform="rotate(' + rot[0] + ' 125 125)"><rect x="121" y="58" width="8" height="58" rx="4" fill="url(#rouMetal)" stroke="rgba(0,0,0,.35)" stroke-width=".6"/><circle cx="125" cy="57" r="6" fill="url(#rouMetal)" stroke="rgba(0,0,0,.4)" stroke-width=".6"/></g>';
      });
      wheel += '</g>' +
        '<circle cx="125" cy="125" r="18" fill="url(#rouMetal)" stroke="#6b4d18" stroke-width="1.2"/>' +
        '<circle cx="125" cy="125" r="14.5" fill="#160a10" stroke="rgba(255,255,255,.18)" stroke-width=".8"/>' +
        '<text x="125" y="125.5" fill="#e9bd58" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="central" id="rouWin" font-family="Tajawal,Segoe UI,sans-serif">·</text>' +
        '<g id="rouBallG" transform="translate(125 13)"><ellipse cx="2.5" cy="3" rx="6" ry="3" fill="rgba(0,0,0,.45)"/><circle r="6.2" fill="url(#rouBallGrad)" stroke="rgba(20,24,30,.35)" stroke-width=".6"/><circle cx="-2" cy="-2.2" r="1.8" fill="#fff" opacity=".95"/></g>' +
        '</svg>';

      var nums = "";
      for(var n = 1; n <= 36; n++){
        nums += '<button type="button" data-num="' + n + '" class="' + color(n) + '">' + n + '</button>';
      }

      stage.innerHTML =
        '<div class="csRouWrap">' + wheel + '</div>' +
        '<div class="csRouHist"><span class="csRouHistLbl">' + api.esc(api.tr({ar:"آخر الأرقام",fr:"Derniers numéros",en:"Last numbers"})) + '</span><span data-ui="histNums"></span></div>' +
        '<div class="csRow between" style="margin:8px 0 2px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips csRouChips" data-ui="chips"></div>' +
        '<div class="csRouTable">' +
          '<div class="csRouEven" data-ui="even">' +
            '<button type="button" data-bet="red" class="red">' + api.esc(api.tr({ar:"أحمر",fr:"Rouge",en:"Red"})) + '</button>' +
            '<button type="button" data-bet="black" class="blk">' + api.esc(api.tr({ar:"أسود",fr:"Noir",en:"Black"})) + '</button>' +
            '<button type="button" data-bet="odd">' + api.esc(api.tr({ar:"فردي",fr:"Impair",en:"Odd"})) + '</button>' +
            '<button type="button" data-bet="even">' + api.esc(api.tr({ar:"زوجي",fr:"Pair",en:"Even"})) + '</button>' +
            '<button type="button" data-bet="low">1‑18</button>' +
            '<button type="button" data-bet="high">19‑36</button>' +
            '<button type="button" data-bet="d1">1‑12</button>' +
            '<button type="button" data-bet="d2">13‑24</button>' +
            '<button type="button" data-bet="d3">25‑36</button>' +
          '</div>' +
          '<div class="csRouNum" data-ui="grid">' +
            '<button type="button" data-num="0" class="g">0</button>' + nums +
          '</div>' +
        '</div>' +
        '<p class="csMsg" data-ui="msg">' + api.esc(api.tr({ar:"اختار رهان من الطاولة",fr:"Choisis une mise",en:"Pick a bet"})) + '</p>' +
        '<button class="csBtn primary block" type="button" data-ui="spin">' +
          api.esc(api.tr({ar:"أدر الروليت",fr:"Lancer",en:"Spin"})) + '</button>';

      var ballG = stage.querySelector("#rouBallG");
      var rotG = stage.querySelector("#rouRot");
      var histNums = stage.querySelector("[data-ui=histNums]");
      var histArr = [], rafId = null, curWheel = 0, curPhi = 0;
      function setBall(phiDeg, radius){
        if(!ballG) return;
        var rad = phiDeg * Math.PI / 180;
        ballG.setAttribute("transform", "translate(" + (C + Math.sin(rad) * radius).toFixed(1) + " " + (C - Math.cos(rad) * radius).toFixed(1) + ")");
      }
      function setWheel(rot){ if(rotG) rotG.setAttribute("transform", "rotate(" + rot.toFixed(2) + " 125 125)"); }
      function paintHist(){
        if(!histNums) return;
        histNums.innerHTML = histArr.slice(0, 12).map(function(n){
          return '<span class="rouHistBall ' + color(n) + '">' + n + '</span>';
        }).join("");
      }
      function markWinCell(win){
        Array.prototype.forEach.call(stage.querySelectorAll(".csRouNum button"), function(el){
          el.classList.toggle("winCell", el.dataset.num === String(win));
        });
        Array.prototype.forEach.call(stage.querySelectorAll(".rouPocket"), function(el){
          el.classList.toggle("win", Number(el.getAttribute("data-pocket")) === win);
        });
      }
      var msg = stage.querySelector("[data-ui=msg]");
      var spinBtn = stage.querySelector("[data-ui=spin]");
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var winTx = stage.querySelector("#rouWin");

      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }

      function label(b){
        if(!b) return "";
        var m = { red:{ar:"أحمر",fr:"Rouge",en:"Red"}, black:{ar:"أسود",fr:"Noir",en:"Black"},
          odd:{ar:"فردي",fr:"Impair",en:"Odd"}, even:{ar:"زوجي",fr:"Pair",en:"Even"},
          low:{ar:"1‑18",fr:"1‑18",en:"1‑18"}, high:{ar:"19‑36",fr:"19‑36",en:"19‑36"},
          d1:{ar:"الدزينة 1",fr:"Douzaine 1",en:"1st dozen"}, d2:{ar:"الدزينة 2",fr:"Douzaine 2",en:"2nd dozen"},
          d3:{ar:"الدزينة 3",fr:"Douzaine 3",en:"3rd dozen"} };
        if(b.k === "num") return api.tr({ar:"رقم",fr:"Numéro",en:"Number"}) + " " + b.v;
        return api.tr(m[b.v] || b.v);
      }

      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }

      function highlight(b, on){
        Array.prototype.forEach.call(stage.querySelectorAll("[data-num],[data-bet]"), function(el){
          var match = b && ((b.k === "num" && el.dataset.num === String(b.v)) || (b.k === "even" && el.dataset.bet === b.v));
          el.classList.toggle("on", !!(on && match));
        });
      }

      async function spin(){
        if(busy) return;
        if(!bet){ setMsg(api.tr({ar:"اختار رهان الأول",fr:"Choisis une mise d'abord",en:"Pick a bet first"}), "bad"); return; }
        var myBet = bet;
        var choice = (myBet.k === "num") ? ("num:" + myBet.v) : String(myBet.v);
        var srv = null;
        if(!api.demo()){
          busy = true;
          try{ srv = await api.serverPlay("roulette", stake, choice); }catch(e){ srv = null; }
          if(!srv || srv.error || srv.insufficient){
            busy = false;
            setMsg((srv && srv.insufficient) ? api.t("stakeErr") : api.serverErr(), "bad");
            return;
          }
        }else{
          if(api.stake(stake) === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
          busy = true;
        }
        spinBtn.disabled = true;
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b){ b.disabled = true; });
        Array.prototype.forEach.call(stage.querySelectorAll(".winCell"), function(el){ el.classList.remove("winCell"); });
        Array.prototype.forEach.call(stage.querySelectorAll(".rouPocket.win"), function(el){ el.classList.remove("win"); });
        setMsg(api.tr({ar:"الكرة تدور…",fr:"La bille tourne…",en:"Ball rolling…"})); winTx.textContent = "·";
        api.sfx("spin");

        var win = (srv && srv.win != null) ? Math.max(0, Math.min(36, Number(srv.win) || 0)) : Math.floor(Math.random() * 37);
        var idx = posOnWheel(win);
        var stepDeg = 360 / 37;
        var wheelStart = curWheel, wheelTarget = wheelStart - (360 + 180);
        var desired = idx * stepDeg + wheelTarget;
        var ballTotal = 360 * 4 + (((desired - curPhi) % 360) + 360) % 360;
        var phiStart = curPhi;
        var dur = 4800, t0 = null, dropped = false;
        api.sfx("ball");
        function frame(ts){
          if(t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur);
          var wheelRot = wheelStart + (wheelTarget - wheelStart) * (1 - Math.pow(1 - p, 3));
          var phi = phiStart + ballTotal * (1 - Math.pow(1 - p, 4)), radius;
          if(p < 0.70){ radius = 113; }
          else{
            if(!dropped){ dropped = true; api.sfx("ball"); }
            var q = (p - 0.70) / 0.30;
            radius = 113 - (113 - 92) * (1 - Math.pow(1 - q, 2)) + Math.sin(q * Math.PI * 3) * (1 - q) * 3.5;
            if(q < 0.7) phi += Math.sin(q * 40) * 1.8 * (1 - q);
          }
          setWheel(wheelRot); setBall(phi, radius);
          if(p < 1){ rafId = requestAnimationFrame(frame); }
          else{ rafId = null; curWheel = wheelTarget; curPhi = desired; setWheel(curWheel); setBall(curPhi, 92); settle(win, myBet, srv); }
        }
        rafId = requestAnimationFrame(frame);
      }

      function settle(win, b, srv){
        busy = false; spinBtn.disabled = false;
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b2){ b2.disabled = false; });
        winTx.textContent = String(win);
        winTx.setAttribute("fill", win === 0 ? "#8ff0dd" : (RED[win] ? "#ff9aab" : "#fff7ef"));
        markWinCell(win);
        histArr.unshift(win); if(histArr.length > 14) histArr.length = 14; paintHist();

        var payout = 0, won = false;
        if(b.k === "num"){
          won = (win === b.v); payout = won ? stake * 36 : 0;   /* 35:1 + الرهان */
        }else{
          var outside = true;
          if(win === 0) outside = false;
          if(b.v === "red") won = outside && !!RED[win];
          else if(b.v === "black") won = outside && !RED[win];
          else if(b.v === "odd") won = outside && win % 2 === 1;
          else if(b.v === "even") won = outside && win % 2 === 0;
          else if(b.v === "low") won = outside && win >= 1 && win <= 18;
          else if(b.v === "high") won = outside && win >= 19 && win <= 36;
          else if(b.v === "d1") won = outside && win >= 1 && win <= 12;
          else if(b.v === "d2") won = outside && win >= 13 && win <= 24;
          else if(b.v === "d3") won = outside && win >= 25 && win <= 36;
          payout = won ? stake * (b.v.indexOf("d") === 0 ? 3 : 2) : 0;
        }

        if(srv && srv.payout != null) payout = Math.round(Number(srv.payout) || 0);
        if(won){
          if(!srv) api.pay(payout);
          api.sfx("win");
          setMsg(api.tr({ar:"ربحت",fr:"Gagné",en:"Won"}) + " " + api.fmt(payout) + " 🪙 · " +
            label(b) + " → " + win + (api.demo() ? " · " + api.t("demoTag") : ""), "good");
          api.record({ g:"roulette", bet:stake, delta: api.demo() ? 0 : payout - stake, out:"win",
            detail: label(b) + " → " + win });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"خسرت",fr:"Perdu",en:"Lost"}) + " · " + label(b) + " → " + win, "bad");
          api.record({ g:"roulette", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss",
            detail: label(b) + " → " + win });
        }
        api.refreshBal && api.refreshBal();
      }

      stage.addEventListener("click", function(ev){
        var el = ev.target.closest("button"); if(!el) return;
        if(el.dataset.stake){
          if(busy) return;
          stake = Number(el.dataset.stake); api.sfx("click"); paintChips(); return;
        }
        if(el.dataset.num !== undefined){
          if(busy) return;
          bet = { k:"num", v: Number(el.dataset.num) };
          api.sfx("click"); highlight(bet, true);
          setMsg(api.tr({ar:"الرهان",fr:"Mise",en:"Bet"}) + ": " + label(bet) + " · " + stake);
          return;
        }
        if(el.dataset.bet){
          if(busy) return;
          bet = { k:"even", v: el.dataset.bet };
          api.sfx("click"); highlight(bet, true);
          setMsg(api.tr({ar:"الرهان",fr:"Mise",en:"Bet"}) + ": " + label(bet) + " · " + stake);
          return;
        }
        if(el === spinBtn) spin();
      });

      paintChips();

      return { destroy: function(){ busy = false; if(rafId) cancelAnimationFrame(rafId); rafId = null; timers.forEach(clearTimeout); timers.length = 0; } };
    }
  });
})();
