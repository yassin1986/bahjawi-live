"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 6) Bingo · بينغو (جماعية فالأصل)
   فهذا المعاينة تبقى فردية: بطاقة وحدة، وأرقام كتخرج من سحب مولّد
   محلياً. لا يوجد لاعبين آخرين، وما كنوعدوش بمباراة جماعية.
   الهدف: خط كامل (5 فصف/عمود/قطر) ولا البطاقة كاملة.
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  var COLS = [
    { L:"B", min:1,  max:15 }, { L:"I", min:16, max:30 }, { L:"N", min:31, max:45 },
    { L:"G", min:46, max:60 }, { L:"O", min:61, max:75 }
  ];
  var STAKES = [10, 25, 50, 100];
  var GOALS = [
    { id:"line", pay:1.8, balls:50, name:{ar:"خط كامل",fr:"Une ligne",en:"One line"} },
    { id:"full", pay:12,  balls:60, name:{ar:"البطاقة كاملة",fr:"Carte pleine",en:"Full card"} }
  ];

  function makeCard(){
    var card = [], pick = {};
    for(var c = 0; c < 5; c++){
      var pool = [];
      for(var n = COLS[c].min; n <= COLS[c].max; n++) pool.push(n);
      for(var i = pool.length - 1; i > 0; i--){
        var j = Math.floor(Math.random() * (i + 1));
        var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      var col = pool.slice(0, 5).sort(function(a, b){ return a - b; });
      pick[c] = col;
    }
    for(var r = 0; r < 5; r++){
      card[r] = [];
      for(var cc = 0; cc < 5; cc++) card[r][cc] = pick[cc][r];
    }
    card[2][2] = 0; /* الخانة المجانية فالوسط */
    return card;
  }
  function linesOf(card){
    var L = [];
    for(var r = 0; r < 5; r++) L.push([[r,0],[r,1],[r,2],[r,3],[r,4]]);
    for(var c = 0; c < 5; c++) L.push([[0,c],[1,c],[2,c],[3,c],[4,c]]);
    L.push([[0,0],[1,1],[2,2],[3,3],[4,4]]);
    L.push([[0,4],[1,3],[2,2],[3,1],[4,0]]);
    return L;
  }

  CasinoCore.register({
    id: "bingo",
    ico: "🎟️",
    art: "🎟️",
    type: "group",
    name: { ar:"بينغو", fr:"Bingo", en:"Bingo" },
    tag:  { ar:"بطاقة 5×5 · خط ولا كاملة", fr:"Carte 5×5 · ligne ou pleine", en:"5×5 card · line or full" },
    typeNote: { ar:"تعمل فهذا المعاينة وحدك بأرقام مولّدة، دون لاعبين آخرين", fr:"En solo ici avec tirages simulés, sans autres joueurs", en:"Played solo here with simulated draws, no other players" },
    rules: {
      ar: [
        "بينغو لعبة جماعية فالأصل، لكن فهذا المعاينة تبقى فردية: بطاقة وحدة وأرقام كتخرج من سحب مولّد محلياً. لا يوجد لاعبين آخرين ولا مباراة حقيقية.",
        "اختار الرهان والهدف: خط كامل يدفع ×1.8، ولا البطاقة كاملة كتدفع ×12.",
        "كل «اسحب رقم» يظهر رقم جديد من 1 حتى 75. الأرقام يُشطبو أوتوماتيكياً على البطاقة.",
        "الخط يُحسب فصف، عمود، ولا قطر. الوسط مجاني.",
        "خط كامل: عندك حتى 50 رقم. البطاقة كاملة: 60 رقم. إلا سالو دون هدف، الرهان كيتخسر.",
        "الوضع المجاني دون عملات، والعملات افتراضية ليس نقود حقيقية."
      ],
      fr: [
        "Le bingo est multijoueur à l'origine ; ici en aperçu c'est du solo : une carte, des tirages générés localement. Aucun autre joueur, aucune vraie partie.",
        "Choisissez la mise et l'objectif : une ligne paie ×1.8, la carte pleine ×12.",
        "Chaque « Tirer » sort un numéro de 1 à 75, marqué automatiquement sur la carte.",
        "Une ligne = rangée, colonne ou diagonale. Le centre est gratuit.",
        "Ligne : 50 tirages max. Carte pleine : 60. Sans objectif atteint, la mise est perdue.",
        "Mode gratuit sans jetons ; jetons virtuels, pas d'argent réel."
      ],
      en: [
        "Bingo is multiplayer by design; in this preview it is solo: one card, locally generated draws. No other players, no real match.",
        "Pick a stake and a goal: one line pays ×1.8, full card ×12.",
        "Each Draw pulls a number from 1 to 75, auto-marked on your card.",
        "A line is a row, column or diagonal. The centre is free.",
        "Line: 50 draws max. Full card: 60. Miss the goal and the stake is lost.",
        "Free play uses no chips; chips are virtual, not real money."
      ]
    },
    mount: function(stage, api){
      var stake = 25, goalId = "line", busy = false, timers = [];
      var card = makeCard(), drawn = [], marked = {}, started = false, done = false;

      stage.innerHTML =
        '<div class="csBingoMachine"><div class="csBingoTop" data-ui="balls"></div></div>' +
        '<div class="csRow between" style="margin:2px 0 8px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<p class="csP" style="margin:10px 0 5px">' + api.esc(api.tr({ar:"الهدف",fr:"Objectif",en:"Goal"})) + '</p>' +
        '<div class="csChips" data-ui="goals"></div>' +
        '<div class="csBingoCard" data-ui="card" style="margin-top:11px"></div>' +
        '<div class="csBingoDraw" data-ui="draw"></div>' +
        '<div class="csBingoProg"><i data-ui="prog" style="width:0%"></i></div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<div class="csRow" style="gap:7px">' +
          '<button class="csBtn primary" type="button" data-ui="next" style="flex:1">' +
            api.esc(api.tr({ar:"اسحب رقم",fr:"Tirer",en:"Draw"})) + '</button>' +
          '<button class="csBtn ghost" type="button" data-ui="new" style="flex:0 0 auto">' +
            api.esc(api.tr({ar:"بطاقة جديدة",fr:"Nouvelle carte",en:"New card"})) + '</button>' +
        '</div>';

      var ballsBox = stage.querySelector("[data-ui=balls]");
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var goalsBox = stage.querySelector("[data-ui=goals]");
      var cardBox = stage.querySelector("[data-ui=card]");
      var drawBox = stage.querySelector("[data-ui=draw]");
      var msg = stage.querySelector("[data-ui=msg]");
      var nextBtn = stage.querySelector("[data-ui=next]");
      var newBtn = stage.querySelector("[data-ui=new]");
      var progEl = stage.querySelector("[data-ui=prog]");
      function rangeOf(n){ return n <= 15 ? 1 : (n <= 30 ? 2 : (n <= 45 ? 3 : (n <= 60 ? 4 : 5))); }

      function goal(){ return GOALS.filter(function(g){ return g.id === goalId; })[0]; }

      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }
      function paintGoals(){
        goalsBox.innerHTML = GOALS.map(function(g){
          return '<button class="csChip' + (g.id === goalId ? " on" : "") + '" type="button" data-goal="' + g.id + '">' +
            api.esc(api.tr(g.name)) + ' ×' + g.pay + '</button>';
        }).join("");
      }

      function cellHtml(v, r, c){
        var isFree = (r === 2 && c === 2);
        var cls = "csBCell" + (isFree ? " free" : "") + (marked[v] && v ? " hit" : "");
        return '<div class="' + cls + '" data-v="' + v + '">' + (isFree ? "★" : v) + '</div>';
      }
      function paintCard(winLines){
        var h = COLS.map(function(c){ return '<div class="csBingoHead">' + c.L + '</div>'; }).join("");
        for(var r = 0; r < 5; r++){
          for(var c = 0; c < 5; c++){
            h += '<div style="display:contents">' + cellHtml(card[r][c], r, c) + '</div>';
          }
        }
        cardBox.innerHTML = h;
        if(winLines && winLines.length){
          winLines.forEach(function(line){
            line.forEach(function(rc){
              var v = card[rc[0]][rc[1]];
              var el = cardBox.querySelector('[data-v="' + v + '"]');
              if(el) el.classList.add("line");
            });
          });
        }
      }

      function paintDraw(){
        var g = goal();
        var last = drawn.slice(-8);
        drawBox.innerHTML = '<span>' + api.esc(api.tr({ar:"آخر الأرقام",fr:"Derniers",en:"Last"})) + ':</span>' +
          (last.length ? last.map(function(n){ return '<b>' + n + '</b>'; }).join(" · ") : "·") +
          ' <span style="margin-inline-start:auto">' + drawn.length + "/" + g.balls + '</span>';
        if(progEl) progEl.style.width = Math.round(100 * drawn.length / Math.max(1, g.balls)) + "%";
      }
      function paintBalls(){
        var last = drawn.slice(-5).reverse();
        var h = "";
        for(var i = 0; i < 5; i++){
          h += '<div class="csBingoBall' + (last[i] ? (" rng" + rangeOf(last[i]) + (i === 0 ? " latest" : "")) : " miss") + '">' + (last[i] || "·") + '</div>';
        }
        ballsBox.innerHTML = h;
      }

      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }

      function winLines(){
        var out = [];
        linesOf(card).forEach(function(line){
          var all = line.every(function(rc){
            var v = card[rc[0]][rc[1]];
            return v === 0 || marked[v];
          });
          if(all) out.push(line);
        });
        return out;
      }
      function isFullHouse(){
        for(var r = 0; r < 5; r++) for(var c = 0; c < 5; c++){
          var v = card[r][c];
          if(v !== 0 && !marked[v]) return false;
        }
        return true;
      }

      function start(){
        if(started) return false;
        var cost = api.stake(stake);
        if(cost === -1){ setMsg(api.t("stakeErr"), "bad"); return false; }
        started = true; done = false;
        drawn = []; marked = {};
        card = makeCard();
        setMsg("");
        paintCard(); paintDraw(); paintBalls();
        api.sfx("click");
        return true;
      }

      function drawOne(){
        if(done) return;
        if(!started && !start()) return;
        var g = goal();
        if(drawn.length >= g.balls){ end(false); return; }

        /* سحب رقم موش مستعمل */
        var n, guard = 0;
        do{ n = 1 + Math.floor(Math.random() * 75); guard++; }
        while(drawn.indexOf(n) >= 0 && guard < 400);
        if(drawn.indexOf(n) >= 0) return;

        drawn.push(n);
        var inCard = false;
        for(var r = 0; r < 5; r++) for(var c = 0; c < 5; c++){ if(card[r][c] === n) inCard = true; }
        if(inCard) marked[n] = true;

        api.sfx(inCard ? "coin" : "tick");
        paintBalls(); paintDraw(); paintCard();

        if(goalId === "line" && winLines().length){ end(true); return; }
        if(goalId === "full" && isFullHouse()){ end(true); return; }
        if(drawn.length >= g.balls){ end(false); }
      }

      function end(won){
        done = true; started = false;
        var g = goal();
        if(won){
          var profit = Math.round(stake * g.pay);
          api.pay(profit + stake);
          api.sfx("win");
          setMsg(api.tr({ar:"بينغو! ربحت",fr:"Bingo ! Gagné",en:"Bingo! Won"}) + " +" + api.fmt(profit) + " 🪙 · " +
            drawn.length + "/" + g.balls + (api.demo() ? " · " + api.t("demoTag") : ""), "good");
          api.record({ g:"bingo", bet:stake, delta: api.demo() ? 0 : profit, out:won ? "win" : "loss",
            detail: api.tr(g.name) + " · " + drawn.length + " رقم" });
        }else{
          api.sfx("lose");
          setMsg(api.tr({ar:"سالى السحب دون هدف · خسرت",fr:"Tirages épuisés · perdu",en:"Draws exhausted · lost"}), "bad");
          api.record({ g:"bingo", bet:stake, delta: api.demo() ? 0 : -stake, out:"loss",
            detail: api.tr(g.name) + " · " + drawn.length + " رقم" });
        }
        paintCard(winLines());
        api.refreshBal && api.refreshBal();
      }

      function newCard(){
        if(!started){ card = makeCard(); marked = {}; drawn = []; paintCard(); paintBalls(); paintDraw(); setMsg(""); }
        else setMsg(api.tr({ar:"كمّل هذا البطاقة قبل ما تبدلها",fr:"Termine cette carte d'abord",en:"Finish this card first"}), "bad");
      }

      stage.addEventListener("click", function(ev){
        var el = ev.target.closest("button"); if(!el) return;
        if(el.dataset.stake){ if(started) return; stake = Number(el.dataset.stake); api.sfx("click"); paintChips(); return; }
        if(el.dataset.goal){ if(started) return; goalId = el.dataset.goal; api.sfx("click"); paintGoals(); paintDraw(); return; }
        if(el === nextBtn) drawOne();
        else if(el === newBtn) newCard();
      });

      paintChips(); paintGoals(); paintCard(); paintDraw(); paintBalls();

      return { destroy: function(){ done = true; started = false; timers.forEach(clearTimeout); timers.length = 0; } };
    }
  });
})();
