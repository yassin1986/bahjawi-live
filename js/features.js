
/* =========================================================
   PART 3 — ميزات 13 ديسمبر: غير الذي عندها منطق حقيقي فالواجهة
   كلشي هنا زيادة فوق المحرك: ما تبدلات حتى دالة من الغرف،
   الصوت، الشات ولا الألعاب. غير كنقراو الحالة الحقيقية ونعرضوها.
   ========================================================= */
(function(){
  "use strict";

  var LS_PROF = "bh_profile_v1";
  var LEVEL_STEP = 100;

  var TXT = {
    ar: {
      roomTitle: "اللعبة والإشعارات",
      gameLine: "اللعبة في هذه الغرفة:",
      noGame: "لم تُختَر أي لعبة الآن",
      rankTitle: "ترتيب الجلسة",
      noRank: "يظهر الترتيب عند بدء لعبة",
      notifTitle: "الإشعارات",
      noNotif: "لا يوجد أي حدث الآن في هذه الغرفة",
      notifNote: "أحداث حقيقية فقط من هذه الجلسة. لا توجد تنبيهات فورية.",
      profTitle: "النقط والمستوى",
      profNote: "محلي على هذا الجهاز (localStorage). ليس حساباً سحابياً.",
      level: "المستوى",
      points: "نقطة",
      toNext: "للوصول إلى المستوى",
      wins: "فوز",
      draws: "تعادل",
      losses: "خسارة",
      achTitle: "الإنجازات",
      locked: "مقفول",
      unlocked: "محقق",
      statusTitle: "حالة ميزات 13 ديسمبر",
      statusNote: "كل سطر مكتوب كما هو الآن، دون تجميل.",
      inRoom: "ادخل إلى غرفة ليظهر الترتيب",
      you: "أنت",
      on: "يعمل",
      part: "جزئي",
      off: "ليس مفعّل",
      joined: "ادخل الغرفة",
      left: "اخرج من الغرفة"
    },
    fr: {
      roomTitle: "Jeu et notifications",
      gameLine: "Jeu de la salle :",
      noGame: "Aucun jeu choisi",
      rankTitle: "Classement de session",
      noRank: "Le classement apparaît pendant une partie",
      notifTitle: "Notifications",
      noNotif: "Aucun événement pour le moment",
      notifNote: "Uniquement des événements réels de cette session. Pas de push.",
      profTitle: "Points et niveau",
      profNote: "Local sur cet appareil (localStorage). Pas de compte cloud.",
      level: "Niveau",
      points: "points",
      toNext: "pour le niveau",
      wins: "victoires",
      draws: "nuls",
      losses: "défaites",
      achTitle: "Succès",
      locked: "verrouillé",
      unlocked: "obtenu",
      statusTitle: "État des fonctions du 13 décembre",
      statusNote: "Chaque ligne dit l'état réel, sans maquillage.",
      inRoom: "Entre dans une salle pour voir le classement",
      you: "toi",
      on: "actif",
      part: "partiel",
      off: "inactif",
      joined: "a rejoint",
      left: "est sorti"
    },
    en: {
      roomTitle: "Game and notifications",
      gameLine: "Room game:",
      noGame: "No game picked yet",
      rankTitle: "Session ranking",
      noRank: "Ranking shows during a game",
      notifTitle: "Notifications",
      noNotif: "No event yet",
      notifNote: "Real events from this session only. No push.",
      profTitle: "Points and level",
      profNote: "Local to this device (localStorage). Not a cloud account.",
      level: "Level",
      points: "points",
      toNext: "to reach level",
      wins: "wins",
      draws: "draws",
      losses: "losses",
      achTitle: "Achievements",
      locked: "locked",
      unlocked: "unlocked",
      statusTitle: "State of the Dec 13 features",
      statusNote: "Every line is the real state, no polish.",
      inRoom: "Join a room to see the ranking",
      you: "you",
      on: "working",
      part: "partial",
      off: "not active",
      joined: "joined",
      left: "left"
    }
  };

  function tx(k){
    var d = TXT[app.lang] || TXT.ar;
    return d[k] || TXT.ar[k] || k;
  }

  /* ---------- 1) الملف المحلي: نقط، مستويات، إنجازات ---------- */
  function profGet(){
    var o = {};
    try{ o = JSON.parse(localStorage.getItem(LS_PROF) || "{}") || {}; }catch(e){ o = {}; }
    o.points = typeof o.points === "number" ? o.points : 0;
    o.wins   = typeof o.wins   === "number" ? o.wins   : 0;
    o.draws  = typeof o.draws  === "number" ? o.draws  : 0;
    o.losses = typeof o.losses === "number" ? o.losses : 0;
    o.games  = typeof o.games  === "number" ? o.games  : 0;
    o.gifts  = typeof o.gifts  === "number" ? o.gifts  : 0;
    o.kinds  = Object.prototype.toString.call(o.kinds) === "[object Array]" ? o.kinds : [];
    o.lastSig = o.lastSig || "";
    return o;
  }
  function profSet(o){
    try{ localStorage.setItem(LS_PROF, JSON.stringify(o)); }catch(e){}
  }
  function lvlOf(p){ return 1 + Math.floor(p / LEVEL_STEP); }

  var ACH = [
    { id:"first_win", test:function(o){ return o.wins >= 1; },
      ar:"أول فوز", fr:"Première victoire", en:"First win" },
    { id:"wins_5", test:function(o){ return o.wins >= 5; },
      ar:"5 انتصارات", fr:"5 victoires", en:"5 wins" },
    { id:"games_10", test:function(o){ return o.games >= 10; },
      ar:"10 جولات", fr:"10 parties", en:"10 games" },
    { id:"explorer_3", test:function(o){ return o.kinds.length >= 3; },
      ar:"3 ألعاب مختلفة", fr:"3 jeux différents", en:"3 different games" },
    { id:"gift_1", test:function(o){ return o.gifts >= 1; },
      ar:"أول هدية", fr:"Premier cadeau", en:"First gift" }
  ];
  function achName(a){ return a[app.lang] || a.ar; }

  /* ---------- 2) الإشعارات: أحداث حقيقية من الحالة ---------- */
  var EV = [];
  var seen = {};      /* اللاعبين الذي شفناهم فهذا الغرفة */
  var roomKey = "";   /* لكي أعيدو نبداو عندما تتغير الغرفة */
  var lastPhase = "", lastTurn = null, lastGiftAt = 0;

  function pushEv(kind, txt){
    EV.unshift({ at: Date.now(), kind: kind, txt: String(txt) });
    if(EV.length > 14) EV.length = 14;
  }
  function ago(ts){
    var s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if(s < 60) return s + "s";
    return Math.floor(s / 60) + "m";
  }
  function resetEv(){
    EV = []; seen = {}; lastPhase = ""; lastTurn = null;
  }

  /* ---------- 3) هدية: كنغلّفو giftShow دون ما نبدلو المنطق ---------- */
  try{
    if(typeof giftShow === "function" && !giftShow._bh3){
      var _giftShow = giftShow;
      giftShow = function(fromId, id){
        try{
          var g = (typeof GIFTS !== "undefined" ? GIFTS : []).filter(function(x){ return x.id === id; })[0];
          var nm = (g && g.key) ? t(g.key) : id;
          if(fromId === app.peerId) pushEv("gift", "أُرسلت هدية: " + nm);
          else{
            var f = findPlayer(fromId);
            pushEv("gift", "توصلت بهدية: " + nm + ((f && f.name) ? " من " + f.name : ""));
            var o = profGet(); o.gifts = (o.gifts || 0) + 1; profSet(o);
          }
        }catch(e){}
        return _giftShow.apply(this, arguments);
      };
      giftShow._bh3 = true;
    }
  }catch(e){}

  /* ---------- 4) دورة المراقبة: قراءة الحالة الحقيقية ---------- */
  function tick(){
    if(!app.code || !app.st){
      if(roomKey){ roomKey = ""; resetEv(); }
      return;
    }
    var st = app.st;
    var key = app.code + "|" + (st.hostId || "");
    if(key !== roomKey){ roomKey = key; resetEv(); }

    /* دخول وخروج اللاعبين */
    var list = players();
    list.forEach(function(p){
      if(!p || !p.id) return;
      if(!seen[p.id]){
        seen[p.id] = 1;
        if(p.id !== app.peerId && isOnline(p)) pushEv("join", (p.name || "?") + " · " + tx("joined"));
      }
    });
    Object.keys(seen).forEach(function(id){
      var p = findPlayer(id);
      if(!p && id !== app.peerId){
        delete seen[id];
        pushEv("left", "لاعب · " + tx("left"));
      }
    });

    /* مراحل اللعبة */
    if(st.phase !== lastPhase){
      if(st.phase === "play"){
        var g = (typeof GAME_NAME_KEY !== "undefined" && GAME_NAME_KEY[st.game]) ? t(GAME_NAME_KEY[st.game]) : (st.game || "");
        pushEv("start", "بدات لعبة: " + g);
      }else if(st.phase === "over"){
        var r = st.result || {};
        if(r.kind === "win"){
          pushEv("over", r.winnerId === app.peerId ? "ربحت الجولة" : "ربح " + ((findPlayer(r.winnerId) || {}).name || "لاعب") + " الجولة");
        }else{
          pushEv("over", "تعادل");
        }
      }else if(st.phase === "lobby" && lastPhase === "over"){
        pushEv("lobby", "رجعت الغرفة للوبي");
      }
      lastPhase = st.phase;
    }

    /* دورك */
    if(st.phase === "play" && st.turn === app.peerId && lastTurn !== st.turn){
      pushEv("turn", "دورك");
    }
    lastTurn = st.phase === "play" ? st.turn : null;

    /* نقط على نتيجة حقيقية — مرة وحدة لكل نتيجة */
    if(st.phase === "over" && st.result){
      var r2 = st.result;
      var sig = [app.code, st.game || "", st.round || 0, r2.kind || "", r2.winnerId || ""].join("|");
      var o = profGet();
      if(o.lastSig !== sig){
        o.lastSig = sig;
        o.games = (o.games || 0) + 1;
        if(st.game && o.kinds.indexOf(st.game) === -1) o.kinds.push(st.game);
        if(r2.kind === "win" && r2.winnerId === app.peerId){ o.wins++; o.points += 25; }
        else if(r2.kind === "draw"){ o.draws++; o.points += 10; }
        else if(r2.kind === "win"){ o.losses++; o.points += 5; }
        profSet(o);
      }
    }
  }

  /* ---------- 5) الرسم ---------- */
  function chip(kind){
    var cls = kind === "on" ? "bj3c on" : (kind === "part" ? "bj3c part" : "bj3c off");
    var lab = kind === "on" ? tx("on") : (kind === "part" ? tx("part") : tx("off"));
    return '<span class="' + cls + '">' + esc(lab) + '</span>';
  }

  var STATUS = [
    { s:"on",   k:"roomGame" },
    { s:"part", k:"points" },
    { s:"part", k:"ach" },
    { s:"part", k:"rank" },
    { s:"part", k:"mod" },
    { s:"part", k:"notif" },
    { s:"off",  k:"vip" },
    { s:"off",  k:"contest" }
  ];
  var STATUS_TXT = {
    ar: {
      roomGame: ["ألعاب مختارة داخل الغرف", "يظهر اسم اللعبة في شريط الغرفة وفي البطاقة، وتبدأ اللعبة من الغرفة."],
      points:   ["نقاط ومستويات", "تُحسب من نتائج حقيقية، ولكن على هذا الجهاز فقط."],
      ach:      ["إنجازات", "5 إنجازات تُفتح من عدادات حقيقية، محلية."],
      rank:     ["ترتيب", "ترتيب الجلسة من نقاط الغرفة الحقيقية. لا يوجد ترتيب عام."],
      mod:      ["مشرفون بصلاحيات", "المضيف فقط: الميكروفون، الإبعاد عن المقعد، بدء اللعبة. دون أدوار."],
      notif:    ["إشعارات", "داخل التطبيق فقط، من أحداث حقيقية. دون push ودون خادم."],
      vip:      ["VIP وشارات", "غير موجود. يحتاج حساب مستخدم وسيرة ذاتية/تحقق أولاً."],
      contest:  ["مسابقات بين الغرف", "غير موجود. يحتاج سجل غرف مشتركاً في الخادم."]
    },
    fr: {
      roomGame: ["Jeux nommés dans les salles", "Le nom du jeu s'affiche dans la salle et la partie démarre depuis la salle."],
      points:   ["Points et niveaux", "Calculés sur de vraies fins de partie, mais uniquement sur cet appareil."],
      ach:      ["Succès", "5 succès débloqués par de vrais compteurs, en local."],
      rank:     ["Classement", "Classement de session basé sur les vrais scores. Pas de classement global."],
      mod:      ["Modérateurs avec pouvoirs", "Hôte seulement : micro, retrait du siège, lancer la partie. Pas de rôles."],
      notif:    ["Notifications", "Dans l'app uniquement, sur événements réels. Pas de push, pas de serveur."],
      vip:      ["VIP et badges", "Absent. Nécessite un vrai compte et un paiement/vérification."],
      contest:  ["Concours entre salles", "Absent. Nécessite un registre de salles partagé côté serveur."]
    },
    en: {
      roomGame: ["Named games inside rooms", "The game name shows in the room and the game starts from the room."],
      points:   ["Points and levels", "Awarded from real game endings, but only on this device."],
      ach:      ["Achievements", "5 achievements unlocked by real counters, local."],
      rank:     ["Leaderboard", "Session ranking from real room scores. No global board."],
      mod:      ["Moderators with powers", "Host only: mic, remove from seat, start game. No roles."],
      notif:    ["Notifications", "In-app only, from real events. No push, no server."],
      vip:      ["VIP and badges", "Not there. Needs a real account plus payment/verification."],
      contest:  ["Contests between rooms", "Not there. Needs a shared room registry on the server."]
    }
  };
  function statusPair(k){
    var d = STATUS_TXT[app.lang] || STATUS_TXT.ar;
    return d[k] || STATUS_TXT.ar[k];
  }

  function gameName(){
    var st = app.st;
    if(!st || !st.game) return "";
    return (typeof GAME_NAME_KEY !== "undefined" && GAME_NAME_KEY[st.game]) ? t(GAME_NAME_KEY[st.game]) : st.game;
  }

  function roomCardHTML(){
    var st = app.st || null;
    var h = '<div class="bj3h"><span class="label">' + esc(tx("roomTitle")) + '</span>' + chip("on") + '</div>';
    h += '<p class="bj3g">' + esc(tx("gameLine")) + ' <b>' + esc(gameName() || tx("noGame")) + '</b></p>';

    /* الترتيب من نقط حقيقية */
    h += '<div class="bj3sub">' + esc(tx("rankTitle")) + '</div>';
    var rows = [];
    if(st && st.scores){
      Object.keys(st.scores).forEach(function(id){
        var p = findPlayer(id);
        rows.push({ id:id, name:(p && p.name) || (id === app.peerId ? tx("you") : "?"), sc: st.scores[id] || 0 });
      });
    }
    rows.sort(function(a,b){ return b.sc - a.sc; });
    if(rows.length){
      h += '<div class="bj3rank">';
      rows.slice(0, 6).forEach(function(r, i){
        h += '<span class="bj3r' + (r.id === app.peerId ? " me" : "") + '">' + (i + 1) + '. ' + esc(r.name) + ' <b>' + r.sc + '</b></span>';
      });
      h += '</div>';
    }else{
      h += '<p class="bj3p">' + esc(tx("noRank")) + '</p>';
    }

    /* الإشعارات */
    h += '<div class="bj3sub">' + esc(tx("notifTitle")) + '</div>';
    if(EV.length){
      h += '<ul class="bj3ev">';
      EV.slice(0, 6).forEach(function(e){
        h += '<li><span class="bj3t">' + ago(e.at) + '</span>' + esc(e.txt) + '</li>';
      });
      h += '</ul>';
    }else{
      h += '<p class="bj3p">' + esc(tx("noNotif")) + '</p>';
    }
    h += '<p class="bj3n">' + esc(tx("notifNote")) + '</p>';
    return h;
  }

  function meCardHTML(){
    var o = profGet();
    var lvl = lvlOf(o.points);
    var into = o.points % LEVEL_STEP;
    var pct = Math.round(into / LEVEL_STEP * 100);
    var h = '<div class="bj3h"><span class="label">' + esc(tx("profTitle")) + '</span>' + chip("part") + '</div>';
    h += '<div class="bj3lvl"><span class="bj3big">' + lvl + '</span><span class="bj3ls">' + esc(tx("level")) + '</span></div>';
    h += '<div class="bj3bar"><i style="width:' + pct + '%"></i></div>';
    h += '<p class="bj3p">' + o.points + ' ' + esc(tx("points")) + ' · ' + (LEVEL_STEP - into) + ' ' + esc(tx("toNext")) + ' ' + (lvl + 1) + '</p>';
    h += '<p class="bj3p">' + o.wins + ' ' + esc(tx("wins")) + ' · ' + o.draws + ' ' + esc(tx("draws")) + ' · ' + o.losses + ' ' + esc(tx("losses")) + '</p>';

    h += '<div class="bj3sub">' + esc(tx("achTitle")) + '</div><div class="bj3ach">';
    ACH.forEach(function(a){
      var got = a.test(o);
      h += '<span class="bj3a' + (got ? " got" : "") + '">' + (got ? "✓" : "•") + ' ' + esc(achName(a)) + '</span>';
    });
    h += '</div>';
    h += '<p class="bj3n">' + esc(tx("profNote")) + '</p>';

    h += '<div class="bj3sub">' + esc(tx("statusTitle")) + '</div>';
    h += '<div class="bj3st">';
    STATUS.forEach(function(it){
      var pr = statusPair(it.k);
      h += '<div class="bj3row"><div class="bj3rt">' + chip(it.s) + '<b>' + esc(pr[0]) + '</b></div><p class="bj3p">' + esc(pr[1]) + '</p></div>';
    });
    h += '</div>';
    h += '<p class="bj3n">' + esc(tx("statusNote")) + '</p>';
    return h;
  }

  function ensureDom(){
    var me = document.getElementById("vMe");
    if(me && me.querySelector(".wrap") && !document.getElementById("bj3Me")){
      var w1 = me.querySelector(".wrap");
      /* قسم خاص مستقل (31 دجنبر، تصحيح نفس النهار): محتوى النقط والمستوى
         والإنجازات كيسكن فـ section ديالو بعد #adminCard فالترتيب، مخفي حتى
         يدوس بنادم على الصف المسمى «النقاط والمستوى» بوحدو تحت صف الإدارة.
         صف الإدارة ما كيكشفوش (me-picture.js ما بقاش companion ديالو). */
      var sec = document.getElementById("meLevelSection");
      if(!sec){
        sec = document.createElement("section");
        sec.className = "meLevelSection"; sec.id = "meLevelSection"; sec.hidden = true;
        sec.innerHTML = '<div class="meLevelHead"><span class="meLevelIcon" aria-hidden="true">🏆</span><span class="meLevelHeadTx"><b>النقاط والمستوى والإنجازات</b><small>قسم خاص مستقل — محلي على هذا الجهاز</small></span></div>';
      }
      var c1 = document.createElement("div");
      c1.className = "card bj3"; c1.id = "bj3Me";
      sec.appendChild(c1);
      var adminEl = document.getElementById("adminCard");
      if(adminEl && adminEl.parentNode === w1) w1.insertBefore(sec, adminEl.nextSibling);
      else w1.appendChild(sec);
    }
    var rm = document.getElementById("vRoom");
    if(rm && !document.getElementById("bj3Room")){
      var w2 = rm.querySelector(".wrap");
      var chat = document.getElementById("chatCard");
      if(w2){
        var c2 = document.createElement("div");
        c2.className = "card bj3"; c2.id = "bj3Room";
        if(chat && chat.parentNode === w2) w2.insertBefore(c2, chat);
        else w2.appendChild(c2);
      }
    }
  }

  var lastMeSig = "", lastRoomSig = "";
  function render(){
    ensureDom();
    var c1 = document.getElementById("bj3Me");
    if(c1){
      var o = profGet();
      var sig1 = [o.points, o.wins, o.draws, o.losses, o.gifts, app.lang, o.kinds.length].join(",");
      try{ window.__BH_ME_PROFILE__ = { points:o.points, level:lvlOf(o.points), wins:o.wins, draws:o.draws, losses:o.losses, gifts:o.gifts, games:o.games }; }catch(e){}
      if(sig1 !== lastMeSig){ lastMeSig = sig1; c1.innerHTML = meCardHTML(); }
    }
    var c2 = document.getElementById("bj3Room");
    if(c2 && app.code){
      var st = app.st;
      var sig2 = [app.lang, gameName(), EV.length, (EV[0] || {}).at || 0, st ? st.phase : "", st && st.scores ? JSON.stringify(st.scores) : ""].join("|");
      if(sig2 !== lastRoomSig){ lastRoomSig = sig2; c2.innerHTML = roomCardHTML(); }
    }
  }

  /* CSS صغير خاص بهاد البلوك، ما كيمسش الستايل القديم */
  try{
    var css = document.createElement("style");
    css.textContent = [
      ".bj3{margin-top:14px}",
      ".bj3h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}",
      ".bj3g{margin:0 0 10px;font-size:13px;opacity:.9}",
      ".bj3sub{margin:12px 0 6px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.6}",
      ".bj3p{margin:4px 0;font-size:12px;opacity:.8;line-height:1.6}",
      ".bj3n{margin:8px 0 0;font-size:11px;opacity:.55;line-height:1.5}",
      ".bj3c{font-size:10px;padding:2px 7px;border-radius:99px;border:1px solid;white-space:nowrap}",
      ".bj3c.on{color:#0d7a3f;border-color:#0d7a3f55}",
      ".bj3c.part{color:#8a6a12;border-color:#8a6a1255}",
      ".bj3c.off{color:#8d2b2b;border-color:#8d2b2b55}",
      ".bj3rank{display:flex;flex-wrap:wrap;gap:6px}",
      ".bj3r{font-size:12px;padding:3px 8px;border-radius:99px;background:rgba(0,0,0,.06)}",
      ".bj3r.me{background:rgba(190,30,45,.14);font-weight:600}",
      ".bj3ev{list-style:none;margin:0;padding:0}",
      ".bj3ev li{display:flex;gap:8px;font-size:12px;padding:3px 0;opacity:.85}",
      ".bj3t{min-width:34px;opacity:.55;font-variant-numeric:tabular-nums}",
      ".bj3lvl{display:flex;align-items:baseline;gap:8px}",
      ".bj3big{font-size:34px;font-weight:700;line-height:1}",
      ".bj3ls{font-size:12px;opacity:.6}",
      ".bj3bar{height:6px;border-radius:99px;background:rgba(0,0,0,.12);overflow:hidden;margin:8px 0}",
      ".bj3bar i{display:block;height:100%;background:#be1e2d}",
      ".bj3ach{display:flex;flex-wrap:wrap;gap:6px}",
      ".bj3a{font-size:11px;padding:3px 8px;border-radius:99px;background:rgba(0,0,0,.06);opacity:.6}",
      ".bj3a.got{background:rgba(190,30,45,.14);opacity:1;font-weight:600}",
      ".bj3st{display:flex;flex-direction:column;gap:9px}",
      ".bj3rt{display:flex;align-items:center;gap:8px;font-size:13px}"
    ].join("\n");
    document.head.appendChild(css);
  }catch(e){}

  /* تشغيل: قراءة + رسم كل 900ms، دون ما نلمسو المحرك */
  setInterval(function(){
    try{ if(!document.hidden) tick(); }catch(e){}
    try{ render(); }catch(e){}
  }, 900);
  setTimeout(function(){ try{ tick(); render(); }catch(e){} }, 300);
})();
