"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 1) Lucky Wheel · عجلة الحظ (فردية)
   عجلة 12 قطاع، كل قطاع عندو مضاعف. الرهان كيتضاعف بالمضاعف الذي يظهر.
   الرسوم canvas، الحركة rAF. معاينة خاصة، عملات افتراضية.
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  /* table: m = مضاعف الربح (0 = خسارة). الألوان من هوية بهجاوي. */
  var SEG = [
    { m:0,   fill:"#3a0a12", ink:"#f7dfb4" },
    { m:1.2, fill:"#c8323e", ink:"#fff4dd" },
    { m:0,   fill:"#180509", ink:"#e9bd58" },
    { m:0,   fill:"#3a0a12", ink:"#f7dfb4" },
    { m:2,   fill:"#e9bd58", ink:"#2a1305" },
    { m:0,   fill:"#180509", ink:"#e9bd58" },
    { m:1.5, fill:"#8f2231", ink:"#fff4dd" },
    { m:0,   fill:"#3a0a12", ink:"#f7dfb4" },
    { m:0,   fill:"#180509", ink:"#e9bd58" },
    { m:1.2, fill:"#c8323e", ink:"#fff4dd" },
    { m:3,   fill:"#f3d493", ink:"#2a1305" },
    { m:0,   fill:"#3a0a12", ink:"#f7dfb4" }
  ];
  var STAKES = [10, 25, 50, 100];

  CasinoCore.register({
    id: "wheel",
    ico: "🎡",
    art: "🎡",
    type: "solo",
    name: { ar:"عجلة الحظ", fr:"Roue de la fortune", en:"Lucky Wheel" },
    tag:  { ar:"دورة وحدة · 12 قطاع", fr:"Un tour · 12 secteurs", en:"One spin · 12 sectors" },
    typeNote: { ar:"ضد الدار: العجلة هي الخصم، لا يوجد لاعب آخر", fr:"Contre la maison", en:"Against the house" },
    rules: {
      ar: [
        "اللعب فردي: نتا ضد العجلة، دون لاعبين آخرين.",
        "اختار الرهان (10 · 25 · 50 · 100 كوين تجريبي) وأدر العجلة.",
        "القطاع الذي يتوقف عليه المؤشر كيعطي المضاعف المكتوب فيه.",
        "مضاعف 0 معناها خسرت الرهان. مضاعف 2 معناها رجع ليك ضعف الرهان.",
        "الوضع المجاني يتيح لك تلعب دون ما تنقص العملات، والربح ما كيتزادش.",
        "العملات هي نفس عملات بهجاوي الخاص بـ الغرفة والهدايا، افتراضية ليس نقود حقيقية. سجل الجولات يُسجَّل غير فهذا المتصفح."
      ],
      fr: [
        "Jeu solo : vous jouez contre la roue, sans autres joueurs.",
        "Choisissez une mise (10 · 25 · 50 · 100 jetons démo) puis lancez la roue.",
        "Le secteur sous le curseur donne le multiplicateur affiché.",
        "Multiplicateur 0 = mise perdue. Multiplicateur 2 = vous recevez 2 fois la mise.",
        "Le mode gratuit permet de jouer sans débiter ni créditer de jetons.",
        "Mêmes jetons Bahjawi que les salles et cadeaux, virtuels, pas d'argent réel. Historique local uniquement."
      ],
      en: [
        "Solo play: you against the wheel, no other players.",
        "Pick a stake (10 · 25 · 50 · 100 demo chips) and spin.",
        "The sector under the pointer shows its multiplier.",
        "Multiplier 0 means the stake is lost. Multiplier 2 pays twice the stake.",
        "Free play mode lets you spin without charging or crediting chips.",
        "Chips are virtual and local, not real money. History stays in this browser."
      ]
    },
    mount: function(stage, api){
      var stake = 25, spinning = false, ang = 0, raf = 0, vis = {}, winIdx = -1, histArr = [];

      stage.innerHTML =
        '<div class="csWheelWrap">' +
          '<div class="csWheelPin"></div>' +
          '<canvas class="csWheelCanvas" width="660" height="660"></canvas>' +
          '<div class="csWheelCore">🎡</div>' +
        '</div>' +
        '<div class="csWheelHist"><span class="csWheelHistLbl">' + api.esc(api.tr({ar:"آخر المضاعفات",fr:"Derniers multiplicateurs",en:"Last multipliers"})) + '</span><span data-ui="whist"></span></div>' +
        '<div class="csRow between" style="margin-top:10px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<button class="csBtn primary block" type="button" data-ui="spin">' + api.esc(api.tr({ar:"أدر العجلة",fr:"Lancer la roue",en:"Spin the wheel"})) + '</button>';

      var cv = stage.querySelector("canvas");
      var ctx = cv.getContext("2d");
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var msg = stage.querySelector("[data-ui=msg]");
      var spinBtn = stage.querySelector("[data-ui=spin]");
      var whist = stage.querySelector("[data-ui=whist]");
      function paintHist(){
        if(!whist) return;
        whist.innerHTML = histArr.map(function(m){ return '<span class="wheelHistBall ' + (m > 0 ? "w" : "x") + '">' + (m === 0 ? "✕" : "×" + m) + '</span>'; }).join("");
      }

      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }

      function draw(){
        var n = SEG.length, R = 330, cx = 330, cy = 330;
        ctx.clearRect(0, 0, 660, 660);
        var step = (Math.PI * 2) / n;

        /* حافة خشبية */
        var wood = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
        wood.addColorStop(0, "#8a5a33"); wood.addColorStop(0.55, "#603a1c"); wood.addColorStop(0.85, "#3d2310"); wood.addColorStop(1, "#241105");
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fillStyle = wood; ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,230,171,.55)"; ctx.lineWidth = 3; ctx.stroke();

        /* v7: مصابيح حافة العجلة (زينة فقط، بلا تغيير منطق) */
        var bulbPulse = spinning ? (Math.floor(Date.now() / 180) % 2) : 2;
        for(var b = 0; b < 24; b++){
          var ba = (b / 24) * Math.PI * 2;
          var bx = cx + Math.cos(ba) * (R - 4), by = cy + Math.sin(ba) * (R - 4);
          var lit = (bulbPulse === 2 || (b % 2) === bulbPulse);
          var bg = ctx.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, 5);
          if(lit){ bg.addColorStop(0, "#fff7d6"); bg.addColorStop(0.55, "#ffd23a"); bg.addColorStop(1, "#8a6420"); }
          else { bg.addColorStop(0, "#e9bd58"); bg.addColorStop(1, "#5a3d10"); }
          ctx.beginPath(); ctx.arc(bx, by, lit ? 5 : 4, 0, Math.PI * 2);
          ctx.fillStyle = bg; ctx.fill();
          ctx.beginPath(); ctx.arc(bx - 1.2, by - 1.2, 1.4, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fill();
        }

        for(var i = 0; i < n; i++){
          var a0 = ang + i * step - Math.PI / 2 - step / 2;
          var a1 = a0 + step;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, R - 8, a0, a1);
          ctx.closePath();
          ctx.fillStyle = SEG[i].fill; ctx.fill();
          var gg = ctx.createRadialGradient(cx, cy, R * 0.28, cx, cy, R - 8);
          gg.addColorStop(0, "rgba(255,255,255,.20)"); gg.addColorStop(0.55, "rgba(255,255,255,0)"); gg.addColorStop(1, "rgba(0,0,0,.32)");
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R - 8, a0, a1); ctx.closePath();
          ctx.fillStyle = gg; ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 2; ctx.stroke();

          /* النص = المضاعف */
          var mid = a0 + step / 2;
          ctx.save();
          ctx.translate(cx + Math.cos(mid) * (R - 96), cy + Math.sin(mid) * (R - 96));
          ctx.rotate(mid + Math.PI / 2);
          ctx.fillStyle = SEG[i].ink;
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.font = "800 40px Tajawal,Segoe UI,Tahoma,sans-serif";
          ctx.fillText(SEG[i].m === 0 ? "✕" : "×" + (SEG[i].m % 1 === 0 ? SEG[i].m : SEG[i].m.toFixed(1)), 0, 0);
          ctx.restore();
        }

        /* توهج القطاع الفائز */
        if(winIdx >= 0){
          var wa0 = ang + winIdx * step - Math.PI / 2 - step / 2, wa1 = wa0 + step;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R - 8, wa0, wa1); ctx.closePath();
          ctx.fillStyle = "rgba(255,210,58,.20)"; ctx.fill();
          ctx.beginPath(); ctx.arc(cx, cy, R - 10, wa0, wa1);
          ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 7; ctx.stroke();
        }

        /* حلقات زليج */
        ctx.beginPath(); ctx.arc(cx, cy, R - 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(233,189,88,.85)"; ctx.lineWidth = 5; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(233,189,88,.55)"; ctx.lineWidth = 2; ctx.stroke();
        for(var k = 0; k < n; k++){
          var ad = ang + k * step - Math.PI / 2 - step / 2;
          var px = cx + Math.cos(ad) * (R - 8), py = cy + Math.sin(ad) * (R - 8);
          ctx.beginPath(); ctx.arc(px + 2, py + 3, 6, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fill();
          var mg = ctx.createRadialGradient(px - 2, py - 2, 1, px, py, 6.5);
          mg.addColorStop(0, "#fff3cf"); mg.addColorStop(0.55, "#e9bd58"); mg.addColorStop(1, "#8a6420");
          ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fillStyle = mg; ctx.fill();
          ctx.beginPath(); ctx.arc(px - 2, py - 2, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fill();
        }
      }

      function indexUnderPointer(){
        var n = SEG.length, step = (Math.PI * 2) / n;
        /* المؤشر فوق (زاوية -90°) */
        var a = (-Math.PI / 2 - ang + Math.PI / 2 + step / 2) % (Math.PI * 2);
        if(a < 0) a += Math.PI * 2;
        return Math.floor(a / step) % n;
      }

      function setMsg(txt, cls){
        msg.textContent = txt || "";
        msg.className = "csMsg" + (cls ? " " + cls : "");
      }

      async function spin(){
        if(spinning) return;
        var srv = null;
        if(!api.demo()){
          spinning = true; spinBtn.disabled = true;
          try{ srv = await api.serverPlay("wheel", stake, null); }catch(e){ srv = null; }
          if(!srv || srv.error || srv.insufficient){
            spinning = false; spinBtn.disabled = false;
            setMsg((srv && srv.insufficient) ? api.t("stakeErr") : api.serverErr(), "bad");
            return;
          }
        }
        var cost;
        if(srv){ cost = stake; } /* الخادم صاوب الخصم والنتيجة والدفع */
        else{
          cost = api.stake(stake);
          if(cost === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
        }
        spinning = true; spinBtn.disabled = true;
        chipBtns(true);
        winIdx = -1;
        var wrapEl = stage.querySelector(".csWheelWrap"); if(wrapEl) wrapEl.classList.add("spinning");
        setMsg("");
        api.sfx("spin");

        var n = SEG.length, step = (Math.PI * 2) / n;
        var target = (srv && srv.sector != null) ? Math.max(0, Math.min(n - 1, Number(srv.sector) || 0)) : Math.floor(Math.random() * n);
        /* الزاوية النهائية باش القطاع target يوقف تحت المؤشر */
        var targetAng = Math.PI / 2 - (target * step + step / 2);
        var turns = 5 + Math.floor(Math.random() * 3);
        var from = ang;
        var to = targetAng + Math.PI * 2 * turns;
        while(to < from + Math.PI * 2 * 4) to += Math.PI * 2;
        var dur = 3500, t0 = performance.now(), lastTick = -1;

        function fr(now){
          var p = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(1 - p, 3.1);
          ang = from + (to - from) * e;
          draw();
          var tickIdx = Math.floor(ang / step);
          if(tickIdx !== lastTick){ lastTick = tickIdx; api.sfx("tick"); }
          if(p < 1){ raf = requestAnimationFrame(fr); }
          else { ang = to % (Math.PI * 2); winIdx = target; draw(); done(target, cost, srv); }
        }
        raf = requestAnimationFrame(fr);
      }

      function done(idx, cost, srv){
        spinning = false; spinBtn.disabled = false; chipBtns(false);
        var wrapEl2 = stage.querySelector(".csWheelWrap"); if(wrapEl2) wrapEl2.classList.remove("spinning");
        histArr.unshift(SEG[idx].m); if(histArr.length > 10) histArr.length = 10; paintHist();
        var m = SEG[idx].m;
        var payout = (srv && srv.payout != null) ? Math.round(Number(srv.payout) || 0) : Math.round(stake * m);
        if(m > 0){
          var paid = srv ? 0 : api.pay(payout);
          api.sfx("win");
          setMsg((api.demo() ? "×" + m + " · " : "×" + m + " · ") +
            api.tr({ar:"ربحت",fr:"Gagné",en:"Won"}) + " " + api.fmt(payout) +
            (api.demo() ? " (" + api.t("demoTag") + ")" : " 🪙"), "good");
          api.record({ g:"wheel", bet:stake, delta: api.demo() ? 0 : payout - stake,
            out:"×" + m, detail:"×" + m + " → " + payout });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"✕ خسرت الرهان",fr:"✕ Mise perdue",en:"✕ Stake lost"}), "bad");
          api.record({ g:"wheel", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss", detail:"✕ " + stake });
        }
        api.refreshBal && api.refreshBal();
      }

      function chipBtns(off){
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b){ b.disabled = !!off; });
      }

      stage.addEventListener("click", function(ev){
        var b = ev.target.closest("button"); if(!b) return;
        if(b.dataset.stake){ stake = Number(b.dataset.stake); api.sfx("click"); paintChips(); return; }
        if(b === spinBtn) spin();
      });

      paintChips(); draw();
      if(vis.dpr){ /* noop */ }

      return { destroy: function(){ if(raf) cancelAnimationFrame(raf); spinning = false; } };
    }
  });
})();
