"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · 4) Blackjack · بلاك جاك (فردية)
   رول واحد 52 ورقة، الديلر يتوقف على 17. بلاك جاك يدفع 3:2.
   دون سبليت وبلا تأمين (مكتوب فالقواعد).
   ============================================================= */
(function(){
  if(!window.CasinoCore) return;

  var SUITS = [
    { s:"♠", red:false }, { s:"♥", red:true }, { s:"♦", red:true }, { s:"♣", red:false }
  ];
  var RANKS = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  var STAKES = [10, 25, 50, 100];

  function newDeck(){
    var d = [];
    SUITS.forEach(function(su){ RANKS.forEach(function(r){ d.push({ r:r, s:su.s, red:su.red }); }); });
    for(var i = d.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = d[i]; d[i] = d[j]; d[j] = t;
    }
    return d;
  }
  function val(c){ if(c.r === "A") return 11; if(c.r === "J" || c.r === "Q" || c.r === "K" || c.r === "10") return 10; return parseInt(c.r, 10); }
  function total(hand){
    var s = 0, aces = 0;
    hand.forEach(function(c){ var v = val(c); s += v; if(c.r === "A") aces++; });
    while(s > 21 && aces > 0){ s -= 10; aces--; }
    return s;
  }
  function isBJ(hand){ return hand.length === 2 && total(hand) === 21; }

  CasinoCore.register({
    id: "blackjack",
    ico: "🃏",
    art: "🃏",
    type: "solo",
    name: { ar:"بلاك جاك", fr:"Blackjack", en:"Blackjack" },
    tag:  { ar:"أنت والديلر · 1 إلى 21", fr:"Vous contre le croupier", en:"You vs the dealer" },
    typeNote: { ar:"ضد الديلر: فردية، دون لاعبين آخرين", fr:"Contre le croupier", en:"Against the dealer" },
    rules: {
      ar: [
        "فردية: نتا ضد الديلر، دون لاعبين آخرين فهذا المعاينة.",
        "الهدف تقرب لـ21 دون ما تفوت. الأص (A) يساوي 1 ولا 11.",
        "اختار الرهان ثم «وزّع». تأخذ ورقتين والديلر ورقة ظاهرة ووحدة مخفية.",
        "«ورقة» كتأضف ورقة. «أوقف» كتسالي دورك. «ضاعف» تضاعف الرهان بورقة وحدة زايدة.",
        "الديلر يسحب حتى 17 ويتوقف. بلاك جاك (21 بجوج ورقات) يدفع 3:2.",
        "فوت 21 = خسرت مباشرة. التعادل = الرهان يرجع ليك.",
        "الوضع المجاني دون عملات. العملات كلها افتراضية ليس نقود حقيقية."
      ],
      fr: [
        "Solo : vous contre le croupier.",
        "Approchez 21 sans dépasser. L'as vaut 1 ou 11.",
        "Choisissez la mise puis « Distribuer ». Deux cartes pour vous, une visible pour le croupier.",
        "« Carte » = tirer, « Rester » = fin de tour, « Doubler » = mise doublée pour une seule carte.",
        "Le croupier tire jusqu'à 17 et reste. Blackjack (21 en 2 cartes) paie 3:2.",
        "Dépasser 21 = perdu. Égalité = mise rendue.",
        "Mode gratuit sans jetons. Jetons virtuels, pas d'argent réel."
      ],
      en: [
        "Solo: you against the dealer.",
        "Get close to 21 without going over. Aces count 1 or 11.",
        "Pick a stake then Deal. You get two cards, the dealer one up and one down.",
        "Hit draws, Stand ends your turn, Double doubles the stake for one card.",
        "The dealer hits until 17 and stands. Blackjack (21 in two cards) pays 3:2.",
        "Busting loses at once. A tie returns your stake.",
        "Free play uses no chips. All chips are virtual, not real money."
      ]
    },
    mount: function(stage, api){
      var stake = 25, deck = newDeck(), phase = "idle", timers = [];
      var player = [], dealer = [], doubled = false;

      stage.innerHTML =
        '<div class="csBJTable">' +
          '<div class="csBJDeco"><div class="csBJShoe"></div><div class="csBJStack"><i></i><i></i><i></i></div></div>' +
          '<div class="csBJLb"><span>' + api.esc(api.tr({ar:"الديلر",fr:"Croupier",en:"Dealer"})) + '</span><b data-ui="dtot">·</b></div>' +
          '<div class="csBJHand" data-ui="dhand"></div>' +
          '<div class="csBJLb"><span>' + api.esc(api.tr({ar:"أنت",fr:"Vous",en:"You"})) + '</span><b data-ui="ptot">·</b></div>' +
          '<div class="csBJHand" data-ui="phand"></div>' +
        '</div>' +
        '<div class="csRow between" style="margin-top:11px">' +
          '<span class="csP" style="margin:0">' + api.esc(api.t("bet")) + '</span>' +
          '<span class="csP" style="margin:0">🪙 <b data-ui="stake">25</b></span>' +
        '</div>' +
        '<div class="csChips" data-ui="chips"></div>' +
        '<p class="csMsg" data-ui="msg"></p>' +
        '<div class="csRow" data-ui="acts" style="gap:7px">' +
          '<button class="csBtn primary" type="button" data-act="deal" style="flex:1">' +
            api.esc(api.tr({ar:"وزّع",fr:"Distribuer",en:"Deal"})) + '</button>' +
          '<button class="csBtn" type="button" data-act="hit" style="flex:1" disabled>' + api.esc(api.tr({ar:"ورقة",fr:"Carte",en:"Hit"})) + '</button>' +
          '<button class="csBtn" type="button" data-act="stand" style="flex:1" disabled>' + api.esc(api.tr({ar:"أوقف",fr:"Rester",en:"Stand"})) + '</button>' +
          '<button class="csBtn" type="button" data-act="double" style="flex:1" disabled>' + api.esc(api.tr({ar:"ضاعف",fr:"Doubler",en:"Double"})) + '</button>' +
          '<button class="csBtn ghost" type="button" data-act="clear" style="flex:0 0 auto" title="' + api.esc(api.t("reset")) + '">↺</button>' +
        '</div>';

      var dHand = stage.querySelector("[data-ui=dhand]");
      var pHand = stage.querySelector("[data-ui=phand]");
      var dTot = stage.querySelector("[data-ui=dtot]");
      var pTot = stage.querySelector("[data-ui=ptot]");
      var msg = stage.querySelector("[data-ui=msg]");
      var chipsBox = stage.querySelector("[data-ui=chips]");
      var btn = {
        deal: stage.querySelector("[data-act=deal]"),
        hit: stage.querySelector("[data-act=hit]"),
        stand: stage.querySelector("[data-act=stand]"),
        double: stage.querySelector("[data-act=double]"),
        clear: stage.querySelector("[data-act=clear]")
      };

      function cardFace(c, hidden){
        if(hidden) return '<div class="csCardFace back deal"></div>';
        return '<div class="csCardFace deal' + (c.red ? " red" : "") + '">' +
          '<i>' + c.r + '</i><b class="csCardSuit">' + c.s + '</b><u>' + c.r + '</u></div>';
      }
      function paintHands(reveal){
        dHand.innerHTML = dealer.map(function(c, i){ return cardFace(c, !reveal && i === 1); }).join("");
        pHand.innerHTML = player.map(function(c){ return cardFace(c, false); }).join("");
        pTot.textContent = player.length ? String(total(player)) : "·";
        dTot.textContent = dealer.length ? (reveal ? String(total(dealer)) : String(val(dealer[0]))) : "·";
      }
      function paintChips(){
        chipsBox.innerHTML = STAKES.map(function(v){
          return '<button class="csChip' + (v === stake ? " on" : "") + '" type="button" data-stake="' + v + '">' + v + '</button>';
        }).join("");
        stage.querySelector("[data-ui=stake]").textContent = stake;
      }
      function setMsg(txt, cls){ msg.textContent = txt || ""; msg.className = "csMsg" + (cls ? " " + cls : ""); }
      function acts(on, canDouble){
        btn.hit.disabled = !on; btn.stand.disabled = !on;
        btn.double.disabled = !(on && canDouble);
        btn.deal.disabled = on;
        Array.prototype.forEach.call(chipsBox.querySelectorAll("button"), function(b){ b.disabled = on; });
      }
      function draw(){ if(deck.length < 15) deck = newDeck(); return deck.pop(); }

      function deal(){
        if(phase === "player") return;
        var tbl0 = stage.querySelector(".csBJTable"); if(tbl0) tbl0.classList.remove("win","lose","push");
        if(api.stake(stake) === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
        player = []; dealer = []; doubled = false;
        player.push(draw()); dealer.push(draw()); player.push(draw()); dealer.push(draw());
        phase = "player";
        api.sfx("card");
        paintHands(false);
        setMsg("");
        acts(true, true);

        if(isBJ(player) || isBJ(dealer)){
          /* كشف دغيا */
          timers.push(setTimeout(function(){ finish(); }, 420));
        }
      }
      function hit(){
        if(phase !== "player") return;
        player.push(draw()); api.sfx("card"); paintHands(false);
        if(total(player) > 21){ finish(); return; }
        acts(true, player.length === 2 && !doubled);
      }
      function double(){
        if(phase !== "player" || player.length !== 2 || doubled) return;
        if(!api.demo() && api.bal() < stake){ setMsg(api.t("stakeErr"), "bad"); return; }
        if(api.stake(stake) === -1){ setMsg(api.t("stakeErr"), "bad"); return; }
        doubled = true;
        player.push(draw()); api.sfx("card"); paintHands(false);
        phase = "dealer";
        acts(false, false);
        timers.push(setTimeout(finish, 400));
      }
      function stand(){
        if(phase !== "player") return;
        phase = "dealer"; acts(false, false);
        dealerPlay();
      }
      function dealerPlay(){
        paintHands(true);
        (function step(){
          if(total(dealer) < 17){
            dealer.push(draw()); api.sfx("card"); paintHands(true);
            timers.push(setTimeout(step, 480));
          }else{
            timers.push(setTimeout(finish, 340));
          }
        })();
      }
      function finish(){
        phase = "idle";
        paintHands(true);
        var p = total(player), d = total(dealer);
        var bet = stake * (doubled ? 2 : 1);
        var profit = 0, out = "", txt = "";

        if(p > 21){
          profit = -bet;
          txt = api.tr({ar:"فوت 21 · خسرت",fr:"Plus de 21 · perdu",en:"Bust · lost"});
        }else if(isBJ(player) && !isBJ(dealer)){
          profit = Math.round(bet * 1.5);
          txt = "Blackjack! +" + api.fmt(profit);
        }else if(isBJ(dealer) && !isBJ(player)){
          profit = -bet;
          txt = api.tr({ar:"بلاك جاك للديلر",fr:"Blackjack du croupier",en:"Dealer blackjack"});
        }else if(d > 21){
          profit = bet;
          txt = api.tr({ar:"الديلر فوت · ربحت",fr:"Croupier dépassé · gagné",en:"Dealer bust · you win"});
        }else if(p > d){
          profit = bet;
          txt = api.tr({ar:"ربحت",fr:"Gagné",en:"You win"});
        }else if(p < d){
          profit = -bet;
          txt = api.tr({ar:"خسرت",fr:"Perdu",en:"You lose"});
        }else{
          profit = 0;
          txt = api.tr({ar:"تعادل · الرهان رجع",fr:"Égalité · mise rendue",en:"Push · stake returned"});
        }

        var tbl = stage.querySelector(".csBJTable");
        if(tbl){ tbl.classList.remove("win","lose","push"); tbl.classList.add(profit > 0 ? "win" : (profit < 0 ? "lose" : "push")); }
        if(profit > 0){ api.pay(profit + bet); api.sfx("win"); out = "win"; }
        else if(profit < 0){ api.sfx("lose"); out = "loss"; }
        else { api.pay(bet); api.sfx("tick"); out = "push"; }

        setMsg(txt + " · " + p + " / " + d + (api.demo() ? " · " + api.t("demoTag") : ""), profit > 0 ? "good" : (profit < 0 ? "bad" : ""));
        api.record({ g:"blackjack", bet: bet, delta: api.demo() ? 0 : profit, out: out, detail: p + " vs " + d + " · " + txt });
        api.refreshBal && api.refreshBal();
        acts(false, false);
        btn.deal.disabled = false;
      }

      stage.addEventListener("click", function(ev){
        var el = ev.target.closest("button"); if(!el) return;
        if(el.dataset.stake){
          if(phase === "player") return;
          stake = Number(el.dataset.stake); api.sfx("click"); paintChips(); return;
        }
        var a = el.dataset.act;
        if(a === "deal") deal();
        else if(a === "hit") hit();
        else if(a === "stand") stand();
        else if(a === "double") double();
        else if(a === "clear"){
          phase = "idle"; player = []; dealer = []; doubled = false;
          paintHands(false); setMsg(""); acts(false, false); btn.deal.disabled = false;
        }
      });

      paintChips(); actionsOff();
      function actionsOff(){ btn.hit.disabled = true; btn.stand.disabled = true; btn.double.disabled = true; }

      return { destroy: function(){ phase = "idle"; timers.forEach(clearTimeout); timers.length = 0; } };
    }
  });
})();
