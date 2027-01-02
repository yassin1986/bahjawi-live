"use strict";
/* =============================================================
   BAHJAWI CASINO GAMES · النواة
   -------------------------------------------------------------
   · العملات موحدة: الكازينو كيستعمل نفس رصيد الغرفة والهدايا.
     عندما محفظة الخادم مفعّلة (wallet-server.js)، الرصيد الحقيقي
     في الخادم وbh_coins_v1 غير كاش للعرض. دون خادم: وضع محلي تجريبي.
   · عملات افتراضية، ليس نقود حقيقية، ليس شراء.
   · سجل جولات الكازينو (التاريخ/الإحصاء) يبقى محفوظ وحده فـbj_casino_v1.
   · كل لعبة وحدة مستقلة، تُسجَّل راسها هنا فـregister(). هذا الملف ما كيعرفش
     قواعد حتى لعبة: غير كيرسم الهيكل وكيعطي الـAPI المشترك.
   ============================================================= */
window.CasinoCore = (function(){
  var LS = "bj_casino_v1";
  var SHARED_KEY = "bh_coins_v1";
  var START_BAL = 500; /* نفس الرصيد الافتراضي الخاص بـ محفظة الغرفة */
  var MAX_HIST = 60;

  /* ---------- الرصيد الموحد: نفس bh_coins_v1 ديال الغرفة والهدايا ---------- */
  function sharedGet(){
    try{
      if(typeof window.coinsGet === "function"){
        var v = Number(window.coinsGet());
        if(Number.isFinite(v)) return Math.max(0, Math.floor(v));
      }
    }catch(e){}
    try{
      var p = parseInt(localStorage.getItem(SHARED_KEY) || "", 10);
      return isNaN(p) ? START_BAL : Math.max(0, p);
    }catch(e){ return START_BAL; }
  }
  function sharedSet(n){
    n = Math.max(0, Math.floor(Number(n) || 0));
    S.bal = n;
    try{
      if(typeof window.coinsSet === "function") window.coinsSet(n);
      else localStorage.setItem(SHARED_KEY, String(n));
    }catch(e){}
    try{ if(typeof window.paintWalletVal === "function") window.paintWalletVal(); }catch(e){}
    return n;
  }
  function syncBal(){ S.bal = sharedGet(); return S.bal; }

  /* ---------- الحالة (السجل محلي، الرصيد موحد) ---------- */
  var S = load();
  function load(){
    var d = { bal: sharedGet(), demo: false, sound: true, hist: [], plays: 0, wins: 0 };
    try{
      var raw = JSON.parse(localStorage.getItem(LS) || "null");
      if(raw && typeof raw === "object"){
        /* raw.bal القديم (رصيد كازينو منفصل) كيتجاهل: الرصيد دابا من bh_coins_v1 */
        d.demo = !!raw.demo;
        d.sound = raw.sound !== false;
        d.hist = Array.isArray(raw.hist) ? raw.hist.slice(0, MAX_HIST) : [];
        d.plays = Math.max(0, Math.floor(Number(raw.plays) || 0));
        d.wins = Math.max(0, Math.floor(Number(raw.wins) || 0));
      }
    }catch(e){}
    return d;
  }
  function save(){ try{ S.bal = sharedGet(); }catch(e){} try{ localStorage.setItem(LS, JSON.stringify(S)); }catch(e){} }

  /* ---------- اللغة ---------- */
  function lang(){ try{ return (window.app && app.lang) || "ar"; }catch(e){ return "ar"; } }
  function tr(o){
    if(o == null) return "";
    if(typeof o === "string") return o;
    var l = lang();
    return o[l] || o.ar || o.en || "";
  }

  /* ---------- أدوات ---------- */
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;"); }
  function fmt(n){
    n = Math.round(Number(n) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  }
  function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }

  /* ---------- نصوص الواجهة ---------- */
  var TX = {
    badge:      { ar:"عملات بهجاوي الموحدة", fr:"Jetons Bahjawi unifiés", en:"Unified Bahjawi coins" },
    coinsNote:  { ar:"نفس عملات بهجاوي الخاص بـ الغرفة والهدايا · افتراضية · ليس نقود حقيقية · دون شراء", fr:"Mêmes jetons Bahjawi que salles et cadeaux · virtuels · pas d'argent réel · aucun achat", en:"Same Bahjawi coins as rooms and gifts · virtual · no real money · no purchases" },
    localNote:  { ar:"الرصيد واحد مع الغرفة والهدايا، والرهان والربح يتغيرو فنفس المحفظة. عملات افتراضية فهذا المتصفح، دون شراء وبلا نقود حقيقية.", fr:"Solde unique avec les salles et cadeaux : mises et gains modifient le même portefeuille. Jetons virtuels dans ce navigateur, sans achat ni argent réel.", en:"One balance shared with rooms and gifts: stakes and wins change the same wallet. Virtual coins in this browser, no purchases, no real money." },
    serverTag:  { ar:"خادم ✓", fr:"serveur ✓", en:"server ✓" },
    localTag:   { ar:"محلي تجريبي", fr:"local démo", en:"local demo" },
    serverNote: { ar:"محفظة الخادم مفعّلة: العجلة والسلوت والروليت والنرد تُسجَّل في الخادم. أما بلاك جاك وبينغو فتبقى في الوضع المحلي التجريبي في هذه المرحلة.", fr:"Portefeuille serveur actif : roue, slot, roulette et dés sont enregistrés côté serveur. Blackjack et bingo restent en mode local démo à ce stade.", en:"Server wallet active: wheel, slot, roulette and dice settle on the server. Blackjack, bingo and Bahjawi Table stay in local demo mode at this stage." },
    serverErr:  { ar:"تعذر الاتصال بالخادم، ما تلعبات حتى جولة وما تقطع والو. أعد المحاولة.", fr:"Serveur injoignable : la manche n'a pas été jouée et rien n'a été débité. Réessaie.", en:"Couldn't reach the server — no round was played and nothing was charged. Try again." },
    bjLocal:    { ar:"تُلعب هذه اللعبة محلياً في المتصفح في هذه المرحلة (تجريبي)، دون تسجيل في الخادم.", fr:"Ce jeu reste local dans le navigateur à ce stade (démo), sans enregistrement serveur.", en:"This game stays local in the browser at this stage (demo), with no server settlement." },
    balance:    { ar:"رصيد بهجاوي", fr:"Solde Bahjawi", en:"Bahjawi balance" },
    demoRound: { ar:"جولة مجانية · دون خصم وبلا ربح", fr:"Manche gratuite · sans mise ni gain", en:"Free round · no stake, no payout" },
    demoOn:     { ar:"وضع مجاني", fr:"Mode gratuit", en:"Free play" },
    demoOff:    { ar:"عملات بهجاوي", fr:"Jetons Bahjawi", en:"Bahjawi coins" },
    demoHint:   { ar:"الوضع المجاني: لعب دون خصم العملات ودون إضافة الربح.", fr:"Mode gratuit : aucune mise débitée, aucun gain crédité.", en:"Free play: stakes are not charged, winnings are not added." },
    play:       { ar:"العب", fr:"Jouer", en:"Play" },
    rules:      { ar:"القواعد", fr:"Règles", en:"Rules" },
    rulesTitle: { ar:"القواعد قبل اللعب", fr:"Règles avant de jouer", en:"Rules before you play" },
    start:      { ar:"فهمت، نبدا", fr:"Compris, jouer", en:"Got it, play" },
    back:       { ar:"‹ رجع", fr:"‹ Retour", en:"‹ Back" },
    solo:       { ar:"فردية", fr:"Solo", en:"Solo" },
    group:      { ar:"جماعية", fr:"Multijoueur", en:"Multiplayer" },
    groupDemo:  { ar:"جماعية فالأصل · هنا تبقى وحدك بأرقام مولّدة", fr:"Multijoueur à l'origine · ici en solo avec tirages simulés", en:"Multiplayer by design · here solo with simulated draws" },
    hist:       { ar:"سجل الجولات", fr:"Historique", en:"Round history" },
    noHist:     { ar:"ما موجوداش جولات الآن.", fr:"Aucune manche pour l'instant.", en:"No rounds yet." },
    reset:      { ar:"مسح سجل الكازينو", fr:"Effacer l'historique casino", en:"Clear casino history" },
    resetOk:    { ar:"تمسح سجل الكازينو. الرصيد بقى كيف هو.", fr:"Historique casino effacé. Solde inchangé.", en:"Casino history cleared. Balance unchanged." },
    resetConfirm:{ ar:"متأكد؟ سوف يتمسح سجل الكازينو وحده، والرصيد سوف يبقى كيف هو.", fr:"Sûr ? Seul l'historique casino sera effacé, solde inchangé.", en:"Sure? Only casino history will be cleared, balance stays the same." },
    soundOn:    { ar:"الصوت", fr:"Son", en:"Sound" },
    win:        { ar:"ربحت", fr:"Gagné", en:"Won" },
    lose:       { ar:"خسرت", fr:"Perdu", en:"Lost" },
    push:       { ar:"تعادل", fr:"Nul", en:"Push" },
    demoTag:    { ar:"تجريبي", fr:"essai", en:"demo" },
    bet:        { ar:"الرهان", fr:"Mise", en:"Stake" },
    stakeErr:   { ar:"الرصيد ما كيكفيش.", fr:"Solde insuffisant.", en:"Not enough chips." },
    needBet:    { ar:"اختار الرهان الأول.", fr:"Choisis une mise d'abord.", en:"Pick a stake first." },
    state:      { ar:"حالة", fr:"État", en:"State" },
    plays:      { ar:"جولات", fr:"Manches", en:"Rounds" },
    best:       { ar:"أحسن ربح", fr:"Meilleur gain", en:"Best win" },
    histCols:   { ar:"الرصيد", fr:"Solde", en:"Balance" }
  };
  function t(k){ var o = TX[k]; return o ? tr(o) : k; }

  /* ---------- صوت ---------- */
  var AC = null;
  function ac(){
    if(!S.sound) return null;
    if(!AC){ try{ AC = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ return null; } }
    if(AC.state === "suspended"){ try{ AC.resume(); }catch(e){} }
    return AC;
  }
  function tone(f0, f1, dur, type, vol, when){
    var c = ac(); if(!c) return;
    try{
      var st = c.currentTime + (when || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(f0, st);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), st + dur);
      g.gain.setValueAtTime(vol || .09, st);
      g.gain.exponentialRampToValueAtTime(.0008, st + dur);
      o.connect(g); g.connect(c.destination);
      o.start(st); o.stop(st + dur + .02);
    }catch(e){}
  }
  function sfx(name){
    if(!S.sound) return;
    switch(name){
      case "click": tone(620, 620, .05, "sine", .06); break;
      case "coin":  tone(900, 1320, .1, "sine", .08); tone(1320, 1760, .12, "sine", .06, .06); break;
      case "win":   [523, 659, 784, 1046].forEach(function(f, i){ tone(f, f, .16, "triangle", .09, i * .1); }); break;
      case "lose":  tone(320, 110, .34, "triangle", .1); break;
      case "spin":  tone(180, 260, .16, "sawtooth", .045); break;
      case "card":  tone(420, 300, .07, "square", .05); break;
      case "dice":  tone(220, 320, .08, "triangle", .07); break;
      case "tick":  tone(1400, 1400, .03, "square", .03); break;
      case "ball":  tone(700, 420, .1, "sine", .05); break;
    }
  }

  /* ---------- الرصيد الموحد والرهان ---------- */
  function bal(){ return syncBal(); }
  function setBal(n){ sharedSet(clamp(Math.round(Number(n) || 0), 0, 1e9)); save(); }
  function isDemo(){ return !!S.demo; }
  function srvMode(){
    try{ return !!(window.BahjawiServerWallet && window.BahjawiServerWallet.mode() === "server"); }catch(e){ return false; }
  }
  function walletLocal(){
    try{ return !!(window.BahjawiServerWallet && window.BahjawiServerWallet.mode() === "local"); }catch(e){ return false; }
  }
  function serverPlay(game, bet, choice){
    if(S.demo) return Promise.resolve(null);
    try{
      if(window.BahjawiServerWallet && window.BahjawiServerWallet.mode() === "server"){
        /* مفتاح idempotency ثابت لكل دور (إيماءة) — نفس الدور ما كيتعاودش */
        var key = null;
        try{ key = (window.crypto && typeof crypto.randomUUID === "function") ? crypto.randomUUID() : null; }catch(e){ key = null; }
        if(!key) key = "casino-" + game + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36);
        return window.BahjawiServerWallet.casinoPlay(game, bet, choice, key);
      }
    }catch(e){}
    return Promise.resolve(null);
  }
  function serverErrText(){ return tr(TX.serverErr); }
  function setDemo(on){ S.demo = !!on; save(); }

  /* خصم الرهان من نفس محفظة الغرفة والهدايا: فالوضع المجاني ما كينقصش */
  function stake(n){
    n = Math.max(0, Math.floor(Number(n) || 0));
    if(S.demo) return 0;
    syncBal();
    if(n > S.bal) return -1;
    sharedSet(S.bal - n); save();
    return n;
  }
  /* الدفع كيتزاد فنفس المحفظة الموحدة */
  function pay(n){
    n = Math.max(0, Math.floor(Number(n) || 0));
    if(S.demo) return 0;
    syncBal();
    sharedSet(S.bal + n); save();
    return n;
  }

  /* ---------- سجل الجولات ---------- */
  function record(r){
    var row = {
      g: r.g, bet: Math.round(Number(r.bet) || 0), delta: Math.round(Number(r.delta) || 0),
      out: r.out || "", detail: r.detail ? String(r.detail).slice(0, 90) : "",
      demo: !!S.demo, at: Date.now(), bal: bal()
    };
    S.hist.unshift(row);
    if(S.hist.length > MAX_HIST) S.hist.length = MAX_HIST;
    S.plays++;
    if(!S.demo && row.delta > 0) S.wins++;
    save();
    return row;
  }
  function history(gameId, limit){
    var h = S.hist;
    if(gameId) h = h.filter(function(r){ return r.g === gameId; });
    return h.slice(0, limit || 12);
  }
  function bestWin(gameId){
    var m = 0;
    S.hist.forEach(function(r){ if((!gameId || r.g === gameId) && !r.demo && r.delta > m) m = r.delta; });
    return m;
  }

  /* ---------- تسجيل الألعاب ---------- */
  var games = {}, order = [];
  function register(def){
    if(!def || !def.id) return;
    if(games[def.id]) return;
    games[def.id] = def; order.push(def.id);
  }
  function list(){ return order.map(function(id){ return games[id]; }); }
  function get(id){ return games[id] || null; }

  /* ---------- الـAPI اللي كيتعطى لكل لعبة ---------- */
  function api(){
    return {
      t: t, tr: tr, esc: esc, fmt: fmt, clamp: clamp, lang: lang,
      bal: bal, setBal: setBal, demo: isDemo, setDemo: setDemo,
      stake: stake, pay: pay, record: record, history: history, best: bestWin,
      serverPlay: serverPlay, serverMode: srvMode, serverErr: serverErrText,
      sfx: sfx, coinName: function(){ return "🪙"; }
    };
  }

  /* ---------- الهيكل ---------- */
  var root = null;
  var cur = null;      /* اللعبة المفتوحة */
  var inst = null;     /* {destroy} */
  var rulesSeen = {};  /* لوحدة الجلسة */

  function balChip(){
    var cls = S.demo ? " csBal demo" : " csBal";
    var tag = S.demo ? t("demoTag") : (srvMode() ? t("serverTag") : (walletLocal() ? t("localTag") : ""));
    return '<span class="' + cls.trim() + '" data-cs="bal"><span>🪙</span><b>' + fmt(bal()) + '</b>' +
           (tag ? '<i>' + esc(tag) + '</i>' : '') + '</span>';
  }
  function topChrome(){
    return '<div class="csTop">' +
      '<button class="csIcon" type="button" data-cs="back" aria-label="' + esc(t("back")) + '">' + esc(t("back")) + '</button>' +
      '<div class="csTopTx"><b>' + esc(tr(cur.name)) + '</b>' +
        '<span>' + esc(cur.type === "group" ? t("group") : t("solo")) + ' · ' + esc(t("badge")) + '</span></div>' +
      balChip() +
      '<button class="csIcon" type="button" data-cs="rules" aria-label="' + esc(t("rules")) + '">؟</button>' +
    '</div>' +
    '<div class="csBar">' +
      '<button class="csTgl' + (S.demo ? ' on' : '') + '" type="button" data-cs="demo" aria-pressed="' + (S.demo ? "true" : "false") + '">' +
        '<span class="csTglDot"></span>' + esc(t("demoOn")) + '</button>' +
      (S.demo ? '<span class="csDemoTag">\u25b6 ' + esc(t("demoRound")) + '</span>' : '<span class="csMiniNote">' + esc(t("coinsNote")) + '</span>') +
    '</div>';
  }

  /* ---------- شاشة القواعد ---------- */
  function rulesHtml(g){
    var rules = g.rules || {};
    var arr = rules[lang()] || rules.ar || [];
    var typeLine = g.type === "group" ? tr(g.typeNote || TX.groupDemo) : t("solo") + " · " + tr(g.typeNote || { ar:"ضد الدار", fr:"contre la maison", en:"against the house" });
    var h = '<div class="csSheet" data-cs="sheetWrap"><div class="csSheetBg" data-cs="sheetClose"></div>' +
      '<div class="csSheetCard" role="dialog" aria-modal="true" aria-label="' + esc(t("rulesTitle")) + '">' +
      '<div class="csSheetTop"><b>' + esc(tr(g.name)) + '</b>' +
      '<button class="csIcon" type="button" data-cs="sheetClose" aria-label="✕">✕</button></div>' +
      '<p class="csSheetType"><b>' + esc(g.type === "group" ? t("group") : t("solo")) + '</b> · ' + esc(typeLine) + '</p>' +
      '<ul class="csRules">';
    arr.forEach(function(line){ h += '<li>' + esc(line) + '</li>'; });
    h += '</ul><p class="csSheetNote">' + esc(t("coinsNote")) + '</p>' +
      (((cur.id === "blackjack" || cur.id === "bingo" || cur.id === "fruitwheel")) ? '<p class="csSheetNote">' + esc(t("bjLocal")) + '</p>' : '') +
      ((srvMode() && cur.id !== "blackjack" && cur.id !== "bingo" && cur.id !== "fruitwheel") ? '<p class="csSheetNote">' + esc(t("serverNote")) + '</p>' : '') +
      '<button class="csBtn primary" type="button" data-cs="sheetStart">' + esc(t("start")) + '</button>' +
      '</div></div>';
    return h;
  }
  function showRules(){
    if(!root || !cur) return;
    var old = root.querySelector("[data-cs=sheetWrap]");
    if(old) old.remove();
    var box = document.createElement("div");
    box.innerHTML = rulesHtml(cur);
    root.appendChild(box.firstChild);
    rulesSeen[cur.id] = true;
  }
  function closeRules(){
    var s = root && root.querySelector("[data-cs=sheetWrap]");
    if(s) s.remove();
  }

  /* ---------- الرسم ---------- */
  var TILE_GRADS = {
    wheel:["#7b2ff7","#2a1450"], fruitwheel:["#ff7a1a","#8f2d5c"], slot:["#e9bd58","#9c2b3a"],
    roulette:["#00b39b","#063a4a"], blackjack:["#3a6ea5","#14284a"], dice:["#ff5c8a","#5c1030"],
    bingo:["#37c978","#0b4a34"]
  };
  var TILE_EN = {
    wheel:"Lucky Wheel", fruitwheel:"Bahjawi Table", slot:"Bahjawi Slot",
    roulette:"Roulette", blackjack:"Blackjack", dice:"Dice", bingo:"Bingo"
  };
  function gameCard(g){
    var badge = g.type === "group"
      ? '<span class="csBadge group">👥 ' + esc(t("group")) + '</span>'
      : '<span class="csBadge solo">👤 ' + esc(t("solo")) + '</span>';
    var gr = TILE_GRADS[g.id] || ["#5b2a86","#2a1450"];
    var en = TILE_EN[g.id] || g.id;
    return '<button class="csCard bjTile" type="button" data-cs="open" data-g="' + esc(g.id) + '">' +
      '<span class="csCardArt bjTileArt" style="--t1:' + gr[0] + ';--t2:' + gr[1] + '" aria-hidden="true"><span class="bjTileEmoji">' + (g.art || g.ico || "🎲") + '</span></span>' +
      '<span class="csCardTx bjTileName" dir="ltr">' + esc(en) + '</span>' +
      '<span class="bjTileSub">' + esc(tr(g.name)) + '</span>' +
      badge +
    '</button>';
  }

  function histRow(r, withName){
    var gname = "";
    if(withName){ var g = games[r.g]; gname = g ? esc(tr(g.name)) + " · " : ""; }
    var d = r.delta;
    var cls = d > 0 ? " win" : (d < 0 ? " loss" : "");
    var out = d > 0 ? "+" + fmt(d) : (d < 0 ? "−" + fmt(Math.abs(d)) : "0");
    var when = new Date(r.at);
    var hh = String(when.getHours()).padStart(2, "0") + ":" + String(when.getMinutes()).padStart(2, "0");
    return '<div class="csHRow' + cls + '">' +
      '<span class="csHAt">' + hh + '</span>' +
      '<span class="csHTx">' + gname + esc(r.detail || r.out) +
        (r.demo ? ' <em>(' + esc(t("demoTag")) + ')</em>' : '') + '</span>' +
      '<span class="csHD">' + out + '</span></div>';
  }

  function renderHub(){
    var h = '<div class="csHub">' +
      '<div class="csHero">' +
        '<div class="csHeroArt" aria-hidden="true">' +
          '<span class="csHalo"></span><span class="csDice">🎲</span><span class="csStar s1">✦</span><span class="csStar s2">✦</span>' +
        '</div>' +
        '<div class="csHeroTx">' +
          '<b>BAHJAWI CASINO GAMES</b>' +
          '<span class="csKicker">' + esc(t("badge")) + '</span>' +
          '<p>' + esc(t("coinsNote")) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="csHubBar">' + balChip() +
        '<button class="csTgl' + (S.demo ? ' on' : '') + '" type="button" data-cs="demo" aria-pressed="' + (S.demo ? "true" : "false") + '">' +
          '<span class="csTglDot"></span>' + esc(t("demoOn")) + '</button>' +
      '</div>' +
      '<p class="csHint">' + esc(S.demo ? t("demoHint") : (srvMode() ? t("serverNote") : t("localNote"))) + '</p>' +
      '<div class="csGrid">';
    list().forEach(function(g){ h += gameCard(g); });
    h += '</div>' +
      '<div class="csStats">' +
        '<div class="csStat"><i>' + esc(t("plays")) + '</i><b>' + fmt(S.plays) + '</b></div>' +
        '<div class="csStat"><i>' + esc(t("best")) + '</i><b>' + fmt(bestWin()) + '</b></div>' +
        '<div class="csStat"><i>' + esc(t("balance")) + '</i><b>' + fmt(bal()) + '</b></div>' +
      '</div>' +
      '<div class="csHistBox">' +
        '<div class="csHistHead"><b>' + esc(t("hist")) + '</b>' +
          '<button class="csLink" type="button" data-cs="reset">' + esc(t("reset")) + '</button></div>' +
        '<div class="csHist">' + (S.hist.length ? S.hist.slice(0, 14).map(function(r){ return histRow(r, true); }).join("") : '<p class="csEmpty">' + esc(t("noHist")) + '</p>') + '</div>' +
      '</div>' +
    '</div>';
    return h;
  }

  function renderGame(){
    var h = '<div class="csGame">' + topChrome() +
      '<div class="csStage" id="csStage"></div>' +
      '<div class="csHistInline" id="csInlineHist"></div>' +
    '</div>';
    return h;
  }

  /* ---------- الـAPI الداخلي لكل لعبة ---------- */
  function panelApi(){
    return {
      t: t, tr: tr, esc: esc, fmt: fmt, clamp: clamp, lang: lang,
      sfx: sfx,
      bal: bal, setBal: setBal, demo: isDemo, setDemo: setDemo,
      stake: stake, pay: pay,
      serverPlay: serverPlay, serverMode: srvMode, serverErr: serverErrText,
      record: function(r){ var row = record(r); paintInlineHist(); paintBal(); return row; },
      history: function(limit){ return history(cur ? cur.id : null, limit); },
      best: function(){ return bestWin(cur ? cur.id : null); },
      refreshBal: paintBal
    };
  }
  function paintBal(){
    if(!root) return;
    Array.prototype.forEach.call(root.querySelectorAll("[data-cs=bal]"), function(el){
      el.classList.toggle("demo", S.demo);
      var b = el.querySelector("b"); if(b) b.textContent = fmt(bal());
      var i = el.querySelector("i");
      var tagTxt = S.demo ? t("demoTag") : (srvMode() ? t("serverTag") : (walletLocal() ? t("localTag") : ""));
      if(tagTxt && !i){ var em = document.createElement("i"); em.textContent = tagTxt; el.appendChild(em); }
      else if(tagTxt && i){ if(i.textContent !== tagTxt) i.textContent = tagTxt; }
      else if(!tagTxt && i){ i.remove(); }
    });
  }
  window.CasinoCoreRefreshBal = function(){ try{ paintBal(); }catch(e){} };
  function paintInlineHist(){
    if(!root) return;
    var box = root.querySelector("#csInlineHist"); if(!box) return;
    var rows = history(cur ? cur.id : null, 8);
    box.innerHTML = '<div class="csHistHead"><b>' + esc(t("hist")) + '</b><span class="csMiniNote">' + esc(t("coinsNote")) + '</span></div>' +
      '<div class="csHist">' + (rows.length ? rows.map(function(r){ return histRow(r, false); }).join("") : '<p class="csEmpty">' + esc(t("noHist")) + '</p>') + '</div>';
  }

  /* ---------- فتح/غادي ---------- */
  function open(id){
    var g = games[id]; if(!g || !root) return;
    closeGame();
    cur = g;
    root.innerHTML = renderGame();
    var stage = root.querySelector("#csStage");
    try{ inst = g.mount(stage, panelApi()) || null; }catch(e){
      stage.innerHTML = '<p class="csEmpty">تعذر تشغيل اللعبة.</p>';
      try{ console.error("[casino:" + id + "]", e); }catch(_e){}
      inst = null;
    }
    paintInlineHist();
    if(!rulesSeen[id]) showRules();
    try{ window.scrollTo({ top: 0, behavior: "smooth" }); }catch(e){}
  }
  function closeGame(){
    if(inst && typeof inst.destroy === "function"){ try{ inst.destroy(); }catch(e){} }
    inst = null; cur = null;
  }
  function backToHub(){
    closeGame();
    if(!root) return;
    root.innerHTML = renderHub();
    try{ window.scrollTo({ top: 0, behavior: "smooth" }); }catch(e){}
  }
  function renderCasino(){
    root = $("casinoRoot");
    if(!root) return;
    if(cur){
      /* كنا داخل لعبة: نخلفو غير الرصيد */
      paintBal();
      paintInlineHist();
    }else{
      root.innerHTML = renderHub();
    }
  }

  /* ---------- الأحداث ---------- */
  function bind(){
    document.addEventListener("click", function(ev){
      if(!root || !ev.target.closest) return;
      if(!root.contains(ev.target)) return;
      var el = ev.target.closest("[data-cs]");
      if(!el) return;
      var act = el.dataset.cs;
      if(act === "open"){ sfx("click"); open(el.dataset.g); return; }
      if(act === "back"){ sfx("click"); backToHub(); return; }
      if(act === "rules"){ sfx("click"); showRules(); return; }
      if(act === "sheetClose"){ closeRules(); return; }
      if(act === "sheetStart"){ closeRules(); return; }
      if(act === "demo"){
        setDemo(!S.demo);
        sfx("click");
        renderCasino();
        var tgls = root.querySelectorAll("[data-cs=demo]");
        Array.prototype.forEach.call(tgls, function(b){ b.classList.toggle("on", S.demo); b.setAttribute("aria-pressed", S.demo ? "true" : "false"); });
        return;
      }
      if(act === "reset"){
        if(window.confirm && !window.confirm(t("resetConfirm"))) return;
        S.hist = []; S.plays = 0; S.wins = 0; syncBal(); save(); /* مسح السجل وحده: الرصيد الموحد ما يتغيرش */
        if(cur){ backToHub(); } else { renderCasino(); }
        return;
      }
    });
  }

  /* ---------- لَف paint: نرسم القسم مللي يكون مفتوح ---------- */
  function hookPaint(){
    if(typeof window.paint !== "function") return;
    var _p = window.paint;
    window.paint = function(){
      _p.apply(null, arguments);
      try{
        if(window.app && app.screen === "casino") renderCasino();
      }catch(e){ try{ console.error("[casino] paint", e); }catch(_e){} }
    };
  }

  (function init(){
    /* نزيدو التبويب دون ما نمسو shell.js ولا engine.js */
    try{
      if(window.TABS && window.TABS.indexOf("casino") === -1) window.TABS.push("casino");
      if(window.VIEW_IDS) window.VIEW_IDS.casino = "vCasino";
    }catch(e){}
    bind();
    hookPaint();
    /* رسم أول إلا كان العنصر موجود أصلاً */
    setTimeout(function(){ try{ renderCasino(); }catch(e){} }, 400);
  })();

  return {
    register: register, list: list, get: get, open: open, back: backToHub,
    t: t, tr: tr, esc: esc, fmt: fmt, lang: lang, sfx: sfx,
    bal: bal, demo: isDemo, setDemo: setDemo, stake: stake, pay: pay,
    record: record, history: history, best: bestWin, api: api,
    startBal: START_BAL
  };
})();
