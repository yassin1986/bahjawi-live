"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 7) طاولة بهجاوي · Bahjawi Table
   عجلة أكل مغربية بـ8 قطاعات ومضاعفات (×45 طاجين HOT، ×25
   كسكس، ×15 حريرة، ×10 أتاي، ×5 تمر/برتقال/زيتون/عسل).
   اللاعب كيحط رهانات على البيوت بالشرائح، كيدوّر، والبيت
   الفائز كيخلّص المضاعف ديالو. نفس روح نموذج Fruit Machine
   بأصول بهجاوي أصلية (إيموجي + CSS)، بلا أي أصل منسوخ.
   التسوية محلية فالمتصفح فهذه المرحلة (بحال بلاك جاك وبينغو):
   الرهان كيتخصم من نفس رصيد بهجاوي غير ملي كتدور العجلة،
   ومكتوب بوضوح فالقواعد. عملات افتراضية، ليس نقود حقيقية.
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  /* الوزن × المضاعف ≈ متوازن: كل بيت مردودو المتوقع قريب من 1 */
  var SECTORS = [
    { id:"tajine",   e:"🥘", mult:45, w:2,  hot:true,  name:{ar:"طاجين",fr:"Tajine",en:"Tajine"} },
    { id:"couscous", e:"🍛", mult:25, w:3,  name:{ar:"كسكس",fr:"Couscous",en:"Couscous"} },
    { id:"harira",   e:"🍲", mult:15, w:6,  name:{ar:"حريرة",fr:"Harira",en:"Harira"} },
    { id:"tea",      e:"🍵", mult:10, w:9,  name:{ar:"أتاي بالنعناع",fr:"Thé à la menthe",en:"Mint Tea"} },
    { id:"dates",    e:"🌰", mult:5,  w:16, name:{ar:"تمر",fr:"Dattes",en:"Dates"} },
    { id:"orange",   e:"🍊", mult:5,  w:16, name:{ar:"برتقال",fr:"Orange",en:"Orange"} },
    { id:"olives",   e:"🫒", mult:5,  w:16, name:{ar:"زيتون",fr:"Olives",en:"Olives"} },
    { id:"honey",    e:"🍯", mult:5,  w:16, name:{ar:"عسل حر",fr:"Miel",en:"Honey"} }
  ];
  var BAG = [];
  SECTORS.forEach(function(s, i){ for(var k = 0; k < s.w; k++) BAG.push(i); });
  function pickSector(){ return BAG[Math.floor(Math.random() * BAG.length)]; }
  var STAKES = [10, 25, 50, 100];

  var LION_SVG = "<svg class='fwLion' viewBox='0 0 100 100' aria-hidden='true'><circle cx='50' cy='52' r='45' fill='#c97a26'/><circle cx='50' cy='10' r='10' fill='#c97a26'/><circle cx='82' cy='22' r='10' fill='#e09a3a'/><circle cx='90' cy='50' r='10' fill='#c97a26'/><circle cx='82' cy='80' r='10' fill='#e09a3a'/><circle cx='62' cy='93' r='10' fill='#c97a26'/><circle cx='38' cy='93' r='10' fill='#e09a3a'/><circle cx='18' cy='80' r='10' fill='#c97a26'/><circle cx='10' cy='50' r='10' fill='#e09a3a'/><circle cx='18' cy='22' r='10' fill='#c97a26'/><circle cx='27' cy='36' r='9' fill='#e8a94e'/><circle cx='73' cy='36' r='9' fill='#e8a94e'/><ellipse cx='50' cy='56' rx='28' ry='26' fill='#f4c98b'/><ellipse cx='50' cy='70' rx='13' ry='9' fill='#ffe3b3'/><ellipse cx='33' cy='65' rx='5' ry='3' fill='#f2a18a' opacity='.55'/><ellipse cx='67' cy='65' rx='5' ry='3' fill='#f2a18a' opacity='.55'/><path d='M21 47 Q23 15 50 13 Q77 15 79 47 L72 60 Q50 39 28 60 Z' fill='#ffffff' opacity='.97'/><path d='M25 33 Q50 19 75 33' stroke='#1c1c1c' stroke-width='5' fill='none' stroke-linecap='round'/><path d='M34 49 Q40 46 46 49' stroke='#34200e' stroke-width='2' fill='none'/><path d='M54 49 Q60 46 66 49' stroke='#34200e' stroke-width='2' fill='none'/><circle cx='40' cy='57' r='3.2' fill='#34200e'/><circle cx='60' cy='57' r='3.2' fill='#34200e'/><ellipse cx='50' cy='67' rx='5' ry='3.6' fill='#8a4b2a'/><path d='M50 70 Q50 76 43 77 M50 70 Q50 76 57 77' stroke='#34200e' stroke-width='2' fill='none' stroke-linecap='round'/></svg>";

  CasinoCore.register({
    id: "fruitwheel",
    ico: "🥘",
    art: "🥘",
    type: "solo",
    name: { ar:"طاولة بهجاوي", fr:"Table Bahjawi", en:"Bahjawi Table" },
    tag:  { ar:"8 بيوت · ×45 طاجين HOT", fr:"8 cases · tajine ×45", en:"8 houses · HOT tajine ×45" },
    typeNote: { ar:"ضد العجلة: حط رهاناتك على البيوت قبل الدوران", fr:"Contre la roue", en:"Against the wheel" },
    rules: {
      ar: [
        "اللعب فردي: نتا ضد عجلة طاولة بهجاوي، دون لاعبين آخرين.",
        "اختار شريحة رهان (10 · 25 · 50 · 100)، واضغط على البيوت باش تحط رهاناتك. كل ضغطة كتزيد نفس الشريحة على داك البيت.",
        "ملي تدوّر، الرهانات كاملين كيتخصمو مرة وحدة من نفس رصيد بهجاوي. البيت اللي كيوقف عليه المؤشر كيخلّص المضاعف ديالو (×5 · ×10 · ×15 · ×25 · ×45 للطاجين HOT). الرهانات على البيوت الأخرى كتخسر.",
        "الطاجين 🥘 ×45 نادر جداً، التمر والبرتقال والزيتون والعسل ×5 كيجيبو غالباً.",
        "زر «تلقائي» كيعاود نفس الرهانات فكل دورة حتى توقفو ولا يسالي الرصيد.",
        "هذه اللعبة كتسوّى محلياً فالمتصفح فهذه المرحلة (تجريبي، بحال بلاك جاك وبينغو) دون تسجيل فالخادم. العملات افتراضية، ليس نقود حقيقية، دون شراء."
      ],
      fr: [
        "Jeu solo : vous contre la roue Bahjawi, sans autres joueurs.",
        "Choisissez un jeton (10 · 25 · 50 · 100) et touchez les cases pour miser. Chaque toucher ajoute ce jeton à la case.",
        "Au lancement, toutes les mises sont débitées en une fois du même solde Bahjawi. La case sous le curseur paie son multiplicateur (×5 · ×10 · ×15 · ×25 · ×45 pour le tajine HOT). Les autres mises sont perdues.",
        "Le tajine 🥘 ×45 est très rare ; dattes, orange, olives et miel ×5 tombent souvent.",
        "Le bouton « auto » rejoue les mêmes mises à chaque tour jusqu'à l'arrêt ou l'épuisement du solde.",
        "Ce jeu est réglé localement dans le navigateur à ce stade (démo, comme le blackjack et le bingo), sans enregistrement serveur. Jetons virtuels, pas d'argent réel, aucun achat."
      ],
      en: [
        "Solo play: you against the Bahjawi wheel, no other players.",
        "Pick a chip (10 · 25 · 50 · 100) and tap houses to bet. Each tap adds that chip to the house.",
        "On spin, all bets are charged once from the same Bahjawi balance. The house under the pointer pays its multiplier (×5 · ×10 · ×15 · ×25 · HOT tajine ×45). Bets on other houses are lost.",
        "Tajine 🥘 ×45 is very rare; dates, orange, olives and honey ×5 land often.",
        "The “auto” button replays the same bets every round until you stop it or run out of balance.",
        "This game settles locally in the browser at this stage (demo, like blackjack and bingo), with no server settlement. Virtual coins, no real money, no purchases."
      ]
    },
    mount: function(stage, api){
      var chip = 25, bets = {}, spinning = false, auto = false;
      var rot = 0, round = 0, today = 0, results = [], timers = [];
      SECTORS.forEach(function(s){ bets[s.id] = 0; });

      function totalBet(){
        var t = 0; SECTORS.forEach(function(s){ t += bets[s.id] || 0; }); return t;
      }
      function houseHtml(s, i){
        var ang = (-90 + i * 45) * Math.PI / 180;
        var x = 50 + 34 * Math.cos(ang), y = 50 + 34 * Math.sin(ang);
        return '<button class="fwHouse" type="button" data-fw="' + s.id + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%" aria-label="' + api.esc(api.tr(s.name)) + '">' +
          '<span class="fwFood" aria-hidden="true">' + s.e + '</span>' +
          (s.hot ? '<span class="fwHotTag">HOT</span>' : '') +
          '<span class="fwBet" data-fwb="' + s.id + '" hidden></span>' +
          '<span class="fwHouseBody"><span class="fwPaws" aria-hidden="true">🐾🐾</span></span>' +
          '<span class="fwMult">×' + s.mult + '</span>' +
          '<span class="fwName">' + api.esc(api.tr(s.name)) + '</span></button>';
      }
      var spokes = SECTORS.map(function(s, i){
        var a2 = (-90 + i * 45) * Math.PI / 180;
        var sx = (50 + 34 * Math.cos(a2)).toFixed(1), sy = (50 + 34 * Math.sin(a2)).toFixed(1);
        var mx = (50 + 20 * Math.cos(a2)).toFixed(1), my = (50 + 20 * Math.sin(a2)).toFixed(1);
        return '<line x1="50" y1="50" x2="' + sx + '" y2="' + sy + '" stroke="#a8732f" stroke-width="3.2" stroke-linecap="round"/><circle cx="' + mx + '" cy="' + my + '" r="1.8" fill="#7a4a12"/>';
      }).join("");
      var houses = SECTORS.map(houseHtml).join("");
      var chips = STAKES.map(function(v){
        return '<button class="fwChip' + (v === chip ? " on" : "") + '" type="button" data-chip="' + v + '">' +
          '<small>🪙</small>' + (v >= 1000 ? (v / 1000) + "k" : v) + '</button>';
      }).join("");

      stage.innerHTML =
        '<div class="fwScene">' +
          '<span class="fwCloud c1" aria-hidden="true"></span><span class="fwCloud c2" aria-hidden="true"></span><span class="fwCloud c3" aria-hidden="true"></span>' +
          '<div class="fwTop"><span class="fwRound" data-ui="round">الجولة: 0</span>' +
          '<span class="fwHot">🔥 طاجين ×45 HOT</span></div>' +
          '<div class="fwWheel"><div class="fwPin"></div>' +
            '<div class="fwRing" data-ui="ring"><svg class="fwSpokes" viewBox="0 0 100 100" aria-hidden="true">' + spokes + '</svg>' + houses + '</div>' +
            '<div class="fwCore">' + LION_SVG + '<span class="fwMedal"><span class="fwCoreCount" data-ui="count"></span></span></div>' +
          '</div>' +
          '<div class="fwPanel">' +
            '<div class="fwCards">' +
              '<div class="fwCard"><span class="fwCardIco">🏆</span><span><b data-ui="winner">—</b><span data-ui="winnerSub">بانتظار أول دورة</span></span><span class="fwDots">‹</span></div>' +
              '<div class="fwCard"><span class="fwCardIco">📝</span><span><b>سجلّي</b><span data-ui="recordSub">0 دورة</span></span><span class="fwDots">‹</span></div>' +
            '</div>' +
            '<div class="fwResultHead"><span>Result</span><span class="fwNew">NEW</span></div>' +
            '<div class="fwResults" data-ui="results"><span class="fwResEmpty">ما كاين حتى نتيجة بعد — حط رهان ودوّر</span></div>' +
            '<div class="fwChipsRow">' + chips + '</div>' +
            '<div class="fwBottom">' +
              '<span class="fwBal">🪙 <b data-ui="bal">' + api.fmt(api.bal()) + '</b></span>' +
              '<span class="fwProfit">أربح اليوم <b data-ui="today">0</b></span>' +
              '<button class="fwAuto" type="button" data-ui="auto" aria-pressed="false">تلقائي</button>' +
            '</div>' +
            '<div class="fwActions">' +
              '<button class="fwAct" type="button" data-ui="clear">مسح الرهانات</button>' +
              '<button class="fwAct primary" type="button" data-ui="spin">دوّر العجلة</button>' +
            '</div>' +
            '<p class="fwMsg" data-ui="msg"></p>' +
            '<p class="fwNote">اضغط البيوت باش تحط الرهان · الرهان كيتخصم غير ملي تدوّر · ×45 للطاجين HOT · عملات افتراضية، ليس نقود حقيقية</p>' +
          '</div>' +
        '</div>';

      var ring = stage.querySelector("[data-ui=ring]");
      var msgEl = stage.querySelector("[data-ui=msg]");
      var countEl = stage.querySelector("[data-ui=count]");
      var spinBtn = stage.querySelector("[data-ui=spin]");
      var autoBtn = stage.querySelector("[data-ui=auto]");
      var clearBtn = stage.querySelector("[data-ui=clear]");

      function setMsg(t, cls){ msgEl.textContent = t || ""; msgEl.className = "fwMsg" + (cls ? " " + cls : ""); }
      function paintBets(){
        SECTORS.forEach(function(s){
          var b = stage.querySelector("[data-fwb=" + s.id + "]");
          var h = stage.querySelector("[data-fw=" + s.id + "]");
          if(b){
            if(bets[s.id] > 0){ b.hidden = false; b.textContent = bets[s.id]; }
            else { b.hidden = true; b.textContent = ""; }
          }
          if(h) h.classList.toggle("sel", bets[s.id] > 0);
        });
        spinBtn.disabled = spinning || totalBet() <= 0;
        clearBtn.disabled = spinning || totalBet() <= 0;
      }
      function paintChips(){
        Array.prototype.forEach.call(stage.querySelectorAll("[data-chip]"), function(b){
          b.classList.toggle("on", Number(b.dataset.chip) === chip);
        });
      }
      function paintMeta(){
        stage.querySelector("[data-ui=round]").textContent = "الجولة: " + round;
        stage.querySelector("[data-ui=bal]").textContent = api.fmt(api.bal());
        stage.querySelector("[data-ui=today]").textContent = (today > 0 ? "+" : "") + api.fmt(today);
        stage.querySelector("[data-ui=recordSub]").textContent = results.length + " دورة";
        var box = stage.querySelector("[data-ui=results]");
        box.innerHTML = results.length
          ? results.slice(0, 10).map(function(id){
              var s = SECTORS.filter(function(x){ return x.id === id; })[0];
              return '<span class="fwRes" title="' + api.esc(api.tr(s.name)) + ' ×' + s.mult + '">' + s.e + '</span>';
            }).join("")
          : '<span class="fwResEmpty">ما كاين حتى نتيجة بعد — حط رهان ودوّر</span>';
      }
      function later(fn, ms){ var t = setTimeout(fn, ms); timers.push(t); return t; }
      function clearTimers(){ timers.forEach(clearTimeout); timers = []; }

      function done(idx, total, placed){
        spinning = false;
        var s = SECTORS[idx];
        var winBet = placed[s.id] || 0;
        var payout = Math.round(winBet * s.mult);
        var delta = payout - total;
        if(!api.demo()){
          if(payout > 0) api.pay(payout);
          today += delta;
        }
        round++; results.unshift(s.id);
        countEl.textContent = "";
        api.sfx(payout > 0 ? "win" : "lose");
        stage.querySelector("[data-ui=winner]").textContent = s.e + " " + api.tr(s.name) + " ×" + s.mult;
        stage.querySelector("[data-ui=winnerSub]").textContent =
          payout > 0 ? ("+ " + api.fmt(payout) + " 🪙") : ("− " + api.fmt(total) + " 🪙");
        if(payout > 0){
          setMsg((api.demo() ? "×" + s.mult + " · " : "") + api.tr(s.name) + " · " +
            api.tr({ar:"ربحت",fr:"Gagné",en:"Won"}) + " " + api.fmt(payout) +
            (api.demo() ? " (" + api.t("demoTag") + ")" : " 🪙"), "good");
        }else{
          setMsg(s.e + " " + api.tr(s.name) + " ×" + s.mult + " · " +
            api.tr({ar:"خسرت الرهانات",fr:"Mises perdues",en:"Bets lost"}) + " −" + api.fmt(total) +
            (api.demo() ? " (" + api.t("demoTag") + ")" : ""), "bad");
        }
        api.record({ g:"fruitwheel", bet:total, delta: api.demo() ? 0 : delta,
          out:"×" + s.mult, detail: api.tr(s.name) + " ×" + s.mult });
        if(!auto){
          SECTORS.forEach(function(x){ bets[x.id] = 0; });
        }
        paintBets(); paintMeta();
        if(api.refreshBal) api.refreshBal();
        if(auto && !api.demo() && total > 0 && totalBet() > api.bal()){
          auto = false; autoBtn.classList.remove("on"); autoBtn.setAttribute("aria-pressed", "false");
          setMsg(api.t("stakeErr"), "bad"); paintBets();
        }else if(auto){
          later(function(){ if(auto) spin(); }, 1000);
        }
      }

      function spin(){
        if(spinning) return;
        var total = totalBet();
        if(total <= 0){ setMsg(api.tr({ar:"حط رهان على بيت واحد على الأقل",fr:"Misez sur une case d'abord",en:"Bet on a house first"}), "bad"); return; }
        var placed = {};
        SECTORS.forEach(function(x){ placed[x.id] = bets[x.id] || 0; });
        if(!api.demo()){
          var cost = api.stake(total);
          if(cost === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
        }
        spinning = true; paintBets(); setMsg("");
        api.sfx("spin");
        var idx = pickSector();
        var turns = 4 + Math.floor(Math.random() * 2);
        var base = Math.ceil(rot / 360) * 360;
        var target = base + 360 * turns - idx * 45;
        while(target <= rot + 360) target += 360;
        rot = target;
        /* عدّاد الوسط قبل الدوران، بحال النموذج */
        var c = 3;
        countEl.textContent = String(c);
        api.sfx("tick");
        var iv = setInterval(function(){
          c--;
          if(c >= 0){ countEl.textContent = String(c); api.sfx("tick"); }
          else { clearInterval(iv); }
        }, 320);
        timers.push(iv);
        ring.style.transform = "rotate(" + target + "deg)";
        later(function(){ done(idx, total, placed); }, 3750);
      }

      stage.addEventListener("click", function(ev){
        var b = ev.target.closest ? ev.target.closest("button") : null;
        if(!b || spinning) return;
        if(b.dataset.chip){
          chip = Number(b.dataset.chip); api.sfx("click"); paintChips(); return;
        }
        if(b.dataset.fw){
          bets[b.dataset.fw] = (bets[b.dataset.fw] || 0) + chip;
          api.sfx("coin"); paintBets(); return;
        }
        if(b === clearBtn){
          if(auto){ auto = false; autoBtn.classList.remove("on"); autoBtn.setAttribute("aria-pressed", "false"); }
          SECTORS.forEach(function(x){ bets[x.id] = 0; });
          api.sfx("click"); setMsg(""); paintBets(); return;
        }
        if(b === autoBtn){
          auto = !auto;
          autoBtn.classList.toggle("on", auto);
          autoBtn.setAttribute("aria-pressed", auto ? "true" : "false");
          api.sfx("click");
          if(auto && !spinning && totalBet() > 0) spin();
          return;
        }
        if(b === spinBtn){ spin(); }
      });

      paintChips(); paintBets(); paintMeta();

      return { destroy: function(){
        spinning = false; auto = false;
        clearTimers();
        try{ ring.style.transform = "rotate(" + rot + "deg)"; }catch(e){}
      } };
    }
  });
})();
