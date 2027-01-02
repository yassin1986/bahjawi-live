/* =========================================================
   PART 2 — التطبيق الكامل: تبويبات، لائحة غرف حقيقية، إذاعة، أنا
   ملاحظة: المحرك (غرف/ألعاب/شات) فوق ما تبدلش؛ هادشي مزيود عليه.
   ========================================================= */

/* ---------- الألعاب (نفس مفاتيح المحرك) ---------- */
var APP_GAMES = [
  { key:"xo",   ico:"⭕", nameKey:"xoName",   subKey:"xoSub" },
  { key:"quiz", ico:"❓", nameKey:"qzName",   subKey:"qzSub" },
  { key:"dom",  ico:"🁫", nameKey:"domName",  subKey:"domSub" },
  { key:"draw", ico:"🎨", nameKey:"drawName", subKey:"drawCardSub" },
  { key:"ludo", ico:"🎲", nameKey:"ludoName", subKey:"ludoSub" },
  { key:"hc",   ico:"🃏", nameKey:"hcName",   subKey:"hcSub" },
  { key:"sp",   ico:"⚡", nameKey:"spName",   subKey:"spSub" }
];

/* ---------- الإذاعات (نفس روابط المشروع، بث عمومي) ---------- */
var APP_RADIOS = [
  { id:"hit",     name:"Hit Radio",         descKey:"rdHit",     url:"https://hitradio-maroc.ice.infomaniak.ch/hitradio-maroc-128.mp3" },
  { id:"mars",    name:"Radio Mars",        descKey:"rdMars",    url:"https://radiomars.ice.infomaniak.ch/radiomars-128.mp3" },
  { id:"medina",  name:"Medina FM",         descKey:"rdMedina",  url:"https://medinafm.ice.infomaniak.ch/medinafm-64.mp3" },
  { id:"mfm",     name:"MFM Radio",         descKey:"rdMfm",     url:"https://a5.asurahosting.com:7980/radio.mp3" },
  { id:"manarat", name:"Radio Manarat",     descKey:"rdManarat", url:"https://listen.radioking.com/radio/252934/stream/297385" },
  { id:"plus",    name:"Radio Plus Agadir", descKey:"rdPlus",    url:"https://stream-158.zeno.fm/bqdbb6hd0neuv" }
];
var appRadio = { audio:null, id:null };
/* آخر حالة إذاعة متزامنة في الغرفة: كتتبث فسنابشوت المضيف باش الداخل الجديد يلقاها */
var appRadioSync = { id:null, at:0, from:"" };
var appRadioSeq = 0;
var appRadioResumeArmed = false;

function radioRemember(m){
  appRadioSync = { id:(m && m.id) || null, at:(m && Number(m.at)) || 0, from:(m && m.from) || "" };
}
function radioStampNewer(m){
  if(!m) return false;
  var at = Number(m.at) || 0, from = String(m.from || "");
  if(at > appRadioSync.at) return true;
  return at === appRadioSync.at && at > 0 && from > appRadioSync.from;
}
/* التشغيل/الإيقاف من عند مستعمل كيتذاع لباقي أعضاء الغرفة على نفس قناة الشات والألعاب */
function radioBroadcast(id){
  try{
    if(typeof app === "undefined" || !app.code || typeof send !== "function") return;
    var m = { t:"radio", from:app.peerId, id:id || null, at:Date.now(), seq:++appRadioSeq };
    radioRemember(m);
    send(m);
  }catch(e){}
}
/* سياسة المتصفح كتحبس الصوت دون نقرة فهاد الجهاز (الحالة جاية من عضو آخر):
   كناتركو الحالة الخاص بـ الغرفة، وأول نقرة تُفعَّل الصوت المحلي */
function radioArmResume(){
  if(appRadioResumeArmed) return;
  appRadioResumeArmed = true;
  var h = function(){
    try{
      if(appRadio.audio && appRadio.id && appRadio.audio.paused){
        var p = appRadio.audio.play();
        if(p && p.catch) p.catch(function(){});
      }
    }catch(e){}
  };
  document.addEventListener("pointerdown", h);
  document.addEventListener("click", h);
}
/* تطبيق حالة جاية من عضو آخر (ولا من سنابشوت المضيف): محلي فقط، دون إعادة إذاعة باش ما ندخلوش فحلقة */
function applyRadioRemote(m){
  if(!m || typeof m !== "object") return;
  var at = Number(m.at) || 0;
  if(appRadioSync.from === String(m.from || "") && at === appRadioSync.at && at > 0 && (m.id || null) === (appRadioSync.id || null)) return; /* مكررة */
  if(appRadioSync.at && at && !radioStampNewer(m)) return;   /* قديمة */
  radioRemember(m);
  if(m.id){
    if(appRadio.id === m.id && appRadio.audio){ renderRadioTab(); return; }
    radioPlay(m.id, true);
  }else{
    if(!appRadio.id && !appRadio.audio) return;
    radioStop(true);
  }
}

function renderRadioTab(){
  var box = $("radioListEl"); if(!box) return;
  var h = "";
  APP_RADIOS.forEach(function(r){
    var on = appRadio.id === r.id;
    h += '<div class="radioRow' + (on ? " on" : "") + '">' +
      '<div class="ic">📻</div>' +
      '<div class="tx"><b>' + esc(r.name) + '</b><span>' + esc(t(r.descKey) || "") + '</span></div>' +
      (on
        ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<button class="btn sm" type="button" data-radio-stop="1">' + esc(t("radioStop")) + '</button>'
        : '<button class="btn sm ghost" type="button" data-radio="' + r.id + '">' + esc(t("radioPlay")) + '</button>') +
      '</div>';
  });
  box.innerHTML = h;
  var st = $("radioStopBtn"); if(st) st.hidden = !appRadio.id;
  /* مزامنة لوحة الإذاعات داخل الغرفة إلا كانت محلولة */
  try{ if(typeof window.__roomHubRefresh === "function") window.__roomHubRefresh(); }catch(e){}
}
function radioPlayNow(id){
  var r = APP_RADIOS.filter(function(x){ return x.id === id; })[0];
  if(!r) return false;
  radioStopNow();
  try{
    var aud = new Audio(r.url);
    appRadio.audio = aud;
    aud.preload = "none";
    aud.crossOrigin = "anonymous";
    aud.addEventListener("error", function(){
      if(appRadio.audio !== aud) return;
      showToast(t("radioNote"));
      appRadio.id = null; appRadio.audio = null; renderRadioTab();
    });
    var p = aud.play();
    if(p && p.catch){ p.catch(function(err){
      if(appRadio.audio !== aud) return;
      if(err && err.name === "NotAllowedError"){ radioArmResume(); return; }  /* المتصفح بغا نقرة فهذا الجهاز */
      showToast(t("radioNote")); appRadio.id = null; appRadio.audio = null; renderRadioTab();
    }); }
    appRadio.id = id;
  }catch(e){
    appRadio.id = null; showToast(t("radioNote"));
    renderRadioTab();
    return false;
  }
  renderRadioTab();
  return true;
}
function radioPlay(id, remote){
  if(radioPlayNow(id) && !remote) radioBroadcast(id);
}
function radioStopNow(){
  if(appRadio.audio){ try{ appRadio.audio.pause(); appRadio.audio.src = ""; }catch(e){} }
  appRadio.audio = null; appRadio.id = null;
  renderRadioTab();
}
function radioStop(remote){
  radioStopNow();
  if(!remote) radioBroadcast(null);
}

/* ---------- شاشة «أنا» ---------- */
function renderMeTab(){
  var i2 = $("nickInput2"); if(i2 && document.activeElement !== i2) i2.value = app.nick || "";
  var row = $("langRow");
  if(row){
    Array.prototype.forEach.call(row.querySelectorAll("[data-lang]"), function(b){
      b.classList.toggle("on", b.dataset.lang === app.lang);
    });
  }
  var nl = $("notesList2");
  if(nl && !nl.innerHTML){
    nl.innerHTML = '<li><span class="k">✓</span> ' + esc(t("notesWork")) + '</li>' +
                   '<li><span class="k">👥</span> ' + esc(t("notesSolo")) + '</li>' +
                   '<li><span class="k">…</span> ' + esc(t("notesPend")) + '</li>';
  }
  var soBtn = $("meSignOutBtn");
  var syncSignOut = function(){
    var row = $("meSignOutRow"), card = $("bhAuthCard");
    var signedIn = !!(card && card.getAttribute("data-state") === "signedin");
    if(row && card) row.style.display = signedIn ? "" : "none";
    var mid = $("meId"), uidEl = $("bhUid");
    if(mid){
      var uidTxt = uidEl ? String(uidEl.textContent || "").trim() : "";
      if(signedIn && uidTxt && uidTxt !== "…" && uidTxt !== "(غير موجود)"){ mid.textContent = "ID: " + uidTxt; mid.hidden = false; }
      else { mid.textContent = ""; mid.hidden = true; }
    }
  };
  if(soBtn && !soBtn.dataset.orgWired){
    soBtn.dataset.orgWired = "1";
    soBtn.addEventListener("click", function(){ var t = $("bhSignOut"); if(t) t.click(); });
    setInterval(syncSignOut, 900);
  }
  syncSignOut();
  try{ if(window.BHAdmin) BHAdmin.render(); }catch(e){}
}

/* ---------- شاشة «الرسائل» (محاكاة orgsim1229e): رسائل ومتابعة بين حسابات تجريبية
   تجربة محاكاة على هذا الجهاز فقط حتى يتربط بالخادم فمرحلتو: بيانات محلية
   (localStorage) بين حسابين تجريبيين للاختبار، موسومة محاكاة بوضوح، دون إرسال
   حقيقي بين الأعضاء، دون تقديم حسابات تجريبية كأعضاء حقيقيين، وبلا أرقام
   متابعين مخترعة — العدادات محسوبة من أفعال المحاكاة هنا فقط.
   «حسابي» يبقى وحده دون تغيير. */
var SIM_KEY_1229E = "bj_orgsim1229e_v1";
var SIM_PEOPLE_1229E = {
  "qa-a": { id:"qa-a", name:"حساب تجريبي أ", short:"أ" },
  "qa-b": { id:"qa-b", name:"حساب تجريبي ب", short:"ب" }
};
var simFollowView1229e = "following";
var simWired1229e = false;
var simCache1229e = null;
function simLoad1229e(){
  if(simCache1229e) return simCache1229e;
  var d = { as:"qa-a", msgs:[], follows:[], readAt:{} };
  try{
    var o = JSON.parse(localStorage.getItem(SIM_KEY_1229E) || "null");
    if(o && SIM_PEOPLE_1229E[o.as]){
      d.as = o.as;
      if(o.msgs instanceof Array){
        d.msgs = o.msgs.filter(function(m){
          return m && SIM_PEOPLE_1229E[m.from] && SIM_PEOPLE_1229E[m.to] && m.from !== m.to && typeof m.body === "string" && m.body && isFinite(m.at);
        });
      }
      if(o.follows instanceof Array){
        var seen = {};
        d.follows = o.follows.filter(function(f){
          if(!f || !SIM_PEOPLE_1229E[f.from] || !SIM_PEOPLE_1229E[f.to] || f.from === f.to) return false;
          var k = f.from + ">" + f.to;
          if(seen[k]) return false;
          seen[k] = 1;
          return true;
        });
      }
      if(o.readAt && typeof o.readAt === "object") d.readAt = o.readAt;
    }
  }catch(e){}
  simCache1229e = d;
  return d;
}
function simSave1229e(d){
  simCache1229e = d;
  try{ localStorage.setItem(SIM_KEY_1229E, JSON.stringify(d)); }catch(e){}
}
function simOther1229e(d){ return d.as === "qa-a" ? "qa-b" : "qa-a"; }
function simSend1229e(){
  var inp = $("simMsgInput"); if(!inp) return;
  var body = String(inp.value || "").replace(/^\s+|\s+$/g, "");
  if(!body){ try{ inp.focus(); }catch(e){} return; }
  var d = simLoad1229e(), other = simOther1229e(d), now = Date.now();
  d.msgs.push({ id:"m" + now + "-" + d.msgs.length, from:d.as, to:other, body:body.slice(0, 2000), at:now });
  d.readAt[d.as] = now;
  simSave1229e(d);
  inp.value = "";
  renderMsgsTab();
  try{ inp.focus(); }catch(e){}
}
function renderMsgsTab(){
  var nl = $("msgsNotesList");
  if(nl && !nl.innerHTML){
    nl.innerHTML = '<li><span class="k">✓</span> ' + esc(t("notesWork")) + '</li>' +
                   '<li><span class="k">👥</span> ' + esc(t("notesSolo")) + '</li>' +
                   '<li><span class="k">…</span> ' + esc(t("notesPend")) + '</li>';
  }
  var d = simLoad1229e();
  var me = SIM_PEOPLE_1229E[d.as], otherId = simOther1229e(d), other = SIM_PEOPLE_1229E[otherId];
  if(!me || !other) return;
  if(!simWired1229e){
    simWired1229e = true;
    var aBtn = $("simAsA"), bBtn = $("simAsB"), sendBtn = $("simMsgSend"), inp = $("simMsgInput");
    var clearBtn = $("simClearBtn"), togBtn = $("simFollowToggle");
    var tabF = $("simFollowTabFollowing"), tabR = $("simFollowTabFollowers");
    if(aBtn) aBtn.addEventListener("click", function(){ var x = simLoad1229e(); x.as = "qa-a"; simSave1229e(x); renderMsgsTab(); });
    if(bBtn) bBtn.addEventListener("click", function(){ var x = simLoad1229e(); x.as = "qa-b"; simSave1229e(x); renderMsgsTab(); });
    if(sendBtn){
      sendBtn.addEventListener("pointerdown", function(ev){ ev.preventDefault(); simSend1229e(); });
      sendBtn.addEventListener("click", function(){ simSend1229e(); });
    }
    if(inp) inp.addEventListener("keydown", function(ev){ if(ev.key === "Enter"){ ev.preventDefault(); simSend1229e(); } });
    if(clearBtn) clearBtn.addEventListener("click", function(){
      var x = simLoad1229e(); x.msgs = []; x.follows = []; x.readAt = {}; simSave1229e(x); renderMsgsTab();
    });
    if(togBtn) togBtn.addEventListener("click", function(){
      var x = simLoad1229e(), oth = simOther1229e(x), found = -1;
      x.follows.forEach(function(f, i){ if(f.from === x.as && f.to === oth) found = i; });
      if(found >= 0) x.follows.splice(found, 1);
      else x.follows.push({ from:x.as, to:oth });
      simSave1229e(x); renderMsgsTab();
    });
    if(tabF) tabF.addEventListener("click", function(){ simFollowView1229e = "following"; renderMsgsTab(); });
    if(tabR) tabR.addEventListener("click", function(){ simFollowView1229e = "followers"; renderMsgsTab(); });
  }
  var meNameEl = $("simMeName"); if(meNameEl) meNameEl.textContent = me.name;
  var otherNameEl = $("simOtherName"); if(otherNameEl) otherNameEl.textContent = other.name;
  var otherShortEl = $("simOtherShort"); if(otherShortEl) otherShortEl.textContent = other.short;
  var aBtn2 = $("simAsA"), bBtn2 = $("simAsB");
  if(aBtn2) aBtn2.classList.toggle("on", d.as === "qa-a");
  if(bBtn2) bBtn2.classList.toggle("on", d.as === "qa-b");
  var inp2 = $("simMsgInput");
  if(inp2) inp2.placeholder = "رسالة تجريبية من " + me.short + " إلى " + other.short + "…";
  var pair = d.msgs.filter(function(m){
    return (m.from === d.as && m.to === otherId) || (m.from === otherId && m.to === d.as);
  }).sort(function(x, y){ return (x.at - y.at) || String(x.id).localeCompare(String(y.id)); });
  var beforeRead = Number(d.readAt[d.as] || 0), unread = 0, maxAt = beforeRead;
  pair.forEach(function(m){
    if(m.at > maxAt) maxAt = m.at;
    if(m.to === d.as && m.at > beforeRead) unread++;
  });
  var thread = $("simThread");
  if(thread){
    if(!pair.length){
      thread.innerHTML = '<div class="simEmpty">لا توجد أي رسالة تجريبية الآن — أرسل أول رسالة، وغيّر الحساب لتراها من الجهة الأخرى.</div>';
    }else{
      var h = "";
      pair.forEach(function(m){
        var mine = m.from === d.as;
        var who = SIM_PEOPLE_1229E[m.from];
        var when = "";
        try{ when = new Date(m.at).toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }); }catch(e){}
        h += '<div class="simBubble ' + (mine ? "simMine" : "simOther") + '">' +
             '<span class="simWho">' + esc(who ? who.name : "?") + '</span>' +
             '<span class="simBody">' + esc(m.body) + '</span>' +
             '<span class="simTime">' + esc(when) + '</span></div>';
      });
      thread.innerHTML = h;
    }
    try{ thread.scrollTop = thread.scrollHeight; }catch(e){}
  }
  var unreadEl = $("simUnread");
  if(unreadEl) unreadEl.textContent = unread ? ("رسائل جديدة في المحاكاة: " + unread + " — تراها الآن في المحادثة") : "لا توجد أي رسالة جديدة في المحاكاة";
  if(maxAt > beforeRead){ d.readAt[d.as] = maxAt; simSave1229e(d); }
  var following = [], followers = [];
  d.follows.forEach(function(f){
    if(f.from === d.as) following.push(f.to);
    if(f.to === d.as) followers.push(f.from);
  });
  var fcEl = $("simFollowingCount"); if(fcEl) fcEl.textContent = String(following.length);
  var frEl = $("simFollowerCount"); if(frEl) frEl.textContent = String(followers.length);
  var tabF2 = $("simFollowTabFollowing"), tabR2 = $("simFollowTabFollowers");
  if(tabF2) tabF2.classList.toggle("on", simFollowView1229e === "following");
  if(tabR2) tabR2.classList.toggle("on", simFollowView1229e === "followers");
  var flist = $("simFollowList");
  if(flist){
    var ids = simFollowView1229e === "following" ? following : followers;
    if(!ids.length){
      flist.innerHTML = '<div class="simEmpty">' + (simFollowView1229e === "following"
        ? "لا تتابع أي حساب تجريبي الآن في المحاكاة — اضغط زر المتابعة في الأسفل."
        : "لا يتابعك أي حساب تجريبي الآن في المحاكاة.") + '</div>';
    }else{
      var fh = "";
      ids.forEach(function(pid){
        var pp = SIM_PEOPLE_1229E[pid]; if(!pp) return;
        fh += '<div class="msgsRow simFollowRow"><span class="msgsAv" aria-hidden="true">' + esc(pp.short) + '</span>' +
              '<span class="msgsTx"><b>' + esc(pp.name) + '</b><small>حساب تجريبي للاختبار فقط</small></span></div>';
      });
      flist.innerHTML = fh;
    }
  }
  var tog2 = $("simFollowToggle");
  if(tog2){
    var isFollowing = following.indexOf(otherId) >= 0;
    tog2.textContent = isFollowing ? ("كتابع " + other.name + " • إلغاء المتابعة") : ("تابع " + other.name);
  }
}

/* ---------- شاشة «الألعاب» ---------- */
function renderGamesTab(){
  var box = $("gamesList"); if(!box) return;
  var meta = {
    xo:   { p:"2",   chip:"glFast",  ico:"⭕" },
    quiz: { p:"2-4", chip:"glFast",  ico:"❓" },
    dom:  { p:"2-4", chip:"glParty", ico:"🁫" },
    draw: { p:"2-4", chip:"glParty", ico:"🎨" },
    ludo: { p:"2-4", chip:"glParty", ico:"🎲" },
    hc:   { p:"2-4", chip:"glFast",  ico:"🃏" },
    sp:   { p:"2-4", chip:"glFast",  ico:"⚡" }
  };
  var h = '<div class="glibHead" style="margin:2px 0 0"><span class="label">' + esc(t("gamesLibTitle")) + '</span>' +
          '<p class="hint" style="margin:5px 0 0">' + esc(t("gamesLibSub")) + '</p></div><div class="gLib">';
  APP_GAMES.forEach(function(g){
    var m = meta[g.key] || { p:"2-4", chip:"glParty", ico:g.ico };
    var GL_GRADS = [["#7b2ff7","#2a1450"],["#00b39b","#063a4a"],["#e9bd58","#9c2b3a"],["#ff7a1a","#8f2d5c"],["#3a6ea5","#14284a"],["#37c978","#0b4a34"],["#ff5c8a","#5c1030"]];
    var _gi = APP_GAMES.indexOf(g);
    var _gr = GL_GRADS[(_gi < 0 ? 0 : _gi) % GL_GRADS.length];
    h += '<div class="glCard">' +
      '<div class="glIco" style="--t1:' + _gr[0] + ';--t2:' + _gr[1] + '" aria-hidden="true">' + m.ico + '</div>' +
      '<div class="glBody"><p class="glName">' + esc(t(g.nameKey)) + '</p>' +
        '<p class="glDesc">' + esc(t(g.subKey)) + '</p>' +
        '<div class="glMeta"><span class="chip">' + esc(t("glPlayers", { n:m.p })) + '</span>' +
          '<span class="chip gold">' + esc(t(m.chip)) + '</span>' +
          '<span class="chip green">' + esc(t("gamesMinTwo")) + '</span></div>' +
      '</div>' +
      '<div class="glCta">' +
        '<button class="btn primary" type="button" data-newgame="' + g.key + '">' + esc(t("glEnter")) + '</button>' +
        '<button class="btn ghost" type="button" data-tab="rooms">' + esc(t("glSeeRooms")) + '</button>' +
      '</div>' +
    '</div>';
  });
  h += '</div>';
  box.innerHTML = h;
  /* بلاطات الكازينو بنفس شبكة النموذج */
  var ch = $("casinoHub");
  if(ch && window.CasinoCore && CasinoCore.list){
    var GR = { wheel:["#7b2ff7","#2a1450"], fruitwheel:["#ff7a1a","#8f2d5c"], slot:["#e9bd58","#9c2b3a"], roulette:["#00b39b","#063a4a"], blackjack:["#3a6ea5","#14284a"], dice:["#ff5c8a","#5c1030"], bingo:["#37c978","#0b4a34"] };
    ch.innerHTML = CasinoCore.list().map(function(g){
      var gr = GR[g.id] || ["#5b2a86","#2a1450"];
      var en = (g.name && g.name.en) || g.id;
      var nm = ""; try{ nm = CasinoCore.tr(g.name) || g.id; }catch(e){ nm = g.id; }
      return '<button class="bjTile" type="button" data-casino-open="' + esc(g.id) + '">' +
        '<span class="bjTileArt" style="--t1:' + gr[0] + ';--t2:' + gr[1] + '" aria-hidden="true"><span class="bjTileEmoji">' + (g.art || g.ico || "🎲") + '</span></span>' +
        '<span class="bjTileName" dir="ltr">' + esc(en) + '</span>' +
        '<span class="bjTileSub">' + esc(nm) + '</span></button>';
    }).join("");
  }
}

/* ---------- لائحة الغرف الحقيقية ----------
   قناة لوبي مستقلة (اتصال وحده) لكي ما نمسّوش اتصال الغرفة الذي مجرب.
   كل واحد داخل غرفة كيعلن كل 5 ثواني: الكود + الاسم + عدد اللاعبين + اللعبة.
   الغرفة تزول من اللائحة إلا ما تجددش الإعلان ف 20 ثانية. */
var LOBBY_TOPIC = "realtime:" + CHAN_PREFIX + "lobby";
var LOBBY_TTL = 20000;
var LOBBY_ANNOUNCE_MS = 5000;
var lobby = { ws:null, joined:false, ref:0, rooms:{}, timer:null, annTimer:null, alive:false };

function lobbyHidden(){ return store("bjmp.lobbyHidden") === "1"; }
function setLobbyHidden(v){ try{ localStorage.setItem("bjmp.lobbyHidden", v ? "1" : "0"); }catch(e){} lobbyAnnounce(); }

function lobbyConnect(){
  if(lobby.ws && (lobby.ws.readyState === 0 || lobby.ws.readyState === 1)) return;
  var ws;
  try{ ws = new WebSocket(WS_URL); }catch(e){ return; }
  lobby.ws = ws;
  ws.onopen = function(){
    try{
      ws.send(JSON.stringify({ topic: LOBBY_TOPIC, event:"phx_join",
        payload:{ config:{ broadcast:{ self:false, ack:false }, presence:{ key: app.peerId }, private:false } },
        ref:"lobbyjoin" }));
    }catch(e){}
  };
  ws.onmessage = function(ev){
    var m; try{ m = JSON.parse(ev.data); }catch(e){ return; }
    if(m.topic && m.topic !== LOBBY_TOPIC) return;
    if(m.event === "phx_reply" && m.ref === "lobbyjoin"){
      lobby.joined = !!(m.payload && m.payload.status === "ok");
      if(lobby.joined){ lobbyAnnounce(); }
      return;
    }
    if(m.event === "broadcast" && m.payload && m.payload.event === "lobby"){
      lobbyOnRoom(m.payload.payload || {});
      return;
    }
    if(m.event === "phx_error" || m.event === "phx_close"){ lobby.joined = false; }
  };
  ws.onclose = function(){ lobby.joined = false; };
}
function lobbySend(obj){
  if(!lobby.ws || lobby.ws.readyState !== 1 || !lobby.joined) return false;
  try{
    lobby.ws.send(JSON.stringify({ topic: LOBBY_TOPIC, event:"broadcast",
      payload:{ type:"broadcast", event:"lobby", payload: obj }, ref:"l" + (++lobby.ref) }));
    return true;
  }catch(e){ return false; }
}
function lobbyAnnounce(){
  if(!app.code || lobbyHidden()) return;
  var _ri = (app.st && app.st.roomInfo) || {};
  if(_ri.privateRoom) return; /* غرفة خاصة: ما كتعلنش فاللوبي، الدخول بالكود فقط */
  var n = players().filter(isOnline).length || 1;
  lobbySend({ code: app.code, name: _ri.name || app.nick || "", host: app.isHost ? 1 : 0,
              n: n, game: (app.st && app.st.game) || null, at: now(),
              cover: _ri.cover || "", decor: _ri.decor || "", style: _ri.style || "chat",
              country: _ri.country || "MA", topic: _ri.topic || "", priv: _ri.privateRoom ? 1 : 0 });
}
function lobbyOnRoom(o){
  if(!o || !o.code) return;
  if(o.code === app.code) return;              /* غرفتك كتتعرض من الحالة الخاص بك */
  lobby.rooms[o.code] = { code:o.code, name:o.name || "", n:Number(o.n)||1, game:o.game || null, at: now(), cover:o.cover||"", style:o.style||"", country:o.country||"", topic:o.topic||"", priv:o.priv?1:0 };
  paintLobbyUi();
}
function lobbyAlive(){
  var out = [], dead = [];
  Object.keys(lobby.rooms).forEach(function(k){
    var r = lobby.rooms[k];
    if(now() - r.at > LOBBY_TTL){ dead.push(k); return; }
    out.push(r);
  });
  if(dead.length) dead.forEach(function(k){ delete lobby.rooms[k]; });
  return out.sort(function(a,b){ return b.at - a.at; });
}

function paintLobbyUi(){
  var list = lobbyAlive();
  var count = list.length + (app.code && !lobbyHidden() ? 1 : 0);
  var badge = $("navRoomsBadge");
  if(badge){ badge.textContent = String(count); badge.hidden = count === 0; }
  var liveN = $("roomsLiveCount"); if(liveN) liveN.textContent = String(count);
  var ld = $("roomsDot"); if(ld) ld.className = "dot " + (count ? "live" : "dead");
  renderRoomsTab();
  renderHomeRooms();
}

var UX_ROOM_IMGS = { ATAY01:"assets/rooms/atay.jpg", DAHK01:"assets/rooms/dahk.jpg", GNAWA1:"assets/rooms/gnawa.jpg", SAHRA1:"assets/rooms/sahra.jpg", HAKAYA:"assets/rooms/saha.jpg", QUIZ01:"assets/rooms/quiz.jpg" };
var RI_COVER_IMGS = { atay:"assets/rooms/atay.jpg", dahk:"assets/rooms/dahk.jpg", gnawa:"assets/rooms/gnawa.jpg", sahra:"assets/rooms/sahra.jpg", saha:"assets/rooms/saha.jpg", quiz:"assets/rooms/quiz.jpg", palace:"assets/gifts/palace.webp", zellige:"assets/gifts/zellige.webp" };
var RI_STYLE_LB = { chat:"دردشة", games:"ألعاب", radio:"موسيقى" };
var RI_CTRY_FL = { MA:"🇲🇦", DZ:"🇩🇿", TN:"🇹🇳", LY:"🇱🇾", EG:"🇪🇬", SD:"🇸🇩", SA:"🇸🇦", AE:"🇦🇪", QA:"🇶🇦", KW:"🇰🇼", BH:"🇧🇭", OM:"🇴🇲", IQ:"🇮🇶", JO:"🇯🇴", LB:"🇱🇧", SY:"🇸🇾", PS:"🇵🇸", YE:"🇾🇪", MR:"🇲🇷", SO:"🇸🇴", DJ:"🇩🇯", KM:"🇰🇲" };
var RI_CTRY_NM = { MA:"المغرب", DZ:"الجزائر", TN:"تونس", LY:"ليبيا", EG:"مصر", SD:"السودان", SA:"السعودية", AE:"الإمارات", QA:"قطر", KW:"الكويت", BH:"البحرين", OM:"عُمان", IQ:"العراق", JO:"الأردن", LB:"لبنان", SY:"سوريا", PS:"فلسطين", YE:"اليمن", MR:"موريتانيا", SO:"الصومال", DJ:"جيبوتي", KM:"جزر القمر" };
/* شريط الدول العربية (countries1231): الفلتر كيقرا من BHCountries إلا كان محمّل،
   وإلا كيبقى "الكل" كيفما كان قبل. الغرفة بلا دولة معروفة كتحسب مغربية (الأصل). */
function bhCountryFilter(){ try{ return (window.BHCountries && BHCountries.filter && BHCountries.filter()) || "all"; }catch(e){ return "all"; } }
function bhRoomCountry(r){ var c = (r && r.country) ? String(r.country).toUpperCase() : ""; try{ if(window.BHCountries && BHCountries.normalize) return BHCountries.normalize(c); }catch(e){} return RI_CTRY_FL[c] ? c : "MA"; }
function bhCountryMatches(r){ var f = bhCountryFilter(); return (!f || f === "all" || bhRoomCountry(r) === f); }
function bhMyCountry(){ try{ var _ri = app.st && app.st.roomInfo; return bhRoomCountry({ country: _ri && _ri.country }); }catch(e){ return "MA"; } }
function bhCountryName(code){ try{ if(window.BHCountries && BHCountries.nameOf) return BHCountries.nameOf(code); }catch(e){} return RI_CTRY_NM[code] || ""; }
function bhCountryFlag(code){ try{ if(window.BHCountries && BHCountries.flagOf) return BHCountries.flagOf(code); }catch(e){} return RI_CTRY_FL[code] || "🇲🇦"; }
function roomCardHtml(r, mine){
  if(mine && app.st && app.st.roomInfo){ var _mr = app.st.roomInfo; r = Object.assign({}, r, { cover:_mr.cover||r.cover||"", style:_mr.style||r.style||"", country:_mr.country||r.country||"", topic:_mr.topic||r.topic||"", priv:_mr.privateRoom?1:0 }); }
  var rImg = (r.cover && typeof r.cover === "string" && r.cover.indexOf("data:image/") === 0) ? r.cover : ((r.cover && RI_COVER_IMGS[r.cover]) || UX_ROOM_IMGS[r.code]);
  var rAv = rImg ? '<div class="rAv"><img class="uxRoomImg" src="' + rImg + '" alt="" loading="lazy"></div>' : '<div class="rAv">' + (r.n >= 8 ? "🔒" : (mine ? "🏠" : "🎙️")) + '</div>';
  var gameName = r.game ? t(GAME_NAME_KEY[r.game] || "pickGame") : "";
  var sub = '<span class="code">' + esc(r.code) + '</span>' +
            '<span>' + esc(r.n) + ' ' + esc(t("roomsPlayers")) + '</span>' +
            (mine ? '<span>· ' + esc(t("roomsMine")) + '</span>' : (gameName ? '<span>· ' + esc(gameName) + '</span>' : '')) +
            (r.style && RI_STYLE_LB[r.style] ? '<span>· ' + esc(RI_STYLE_LB[r.style]) + '</span>' : '') +
            '<span class="rCountry">' + esc(bhCountryFlag(bhRoomCountry(r))) + (bhCountryName(bhRoomCountry(r)) ? ' ' + esc(bhCountryName(bhRoomCountry(r))) : '') + '</span>' +
            (r.priv ? '<span>🔒</span>' : '');
  return '<div class="rCard' + (mine ? " mine" : "") + '">' +
    rAv +
    '<div class="rMeta"><div class="rName">' + esc(r.name || t("roomsFree")) + '</div>' +
    '<div class="rSub">' + sub + '</div></div>' +
    (mine ? '<span class="tag host">' + esc(t("host")) + '</span>'
          : '<button class="btn sm primary rJoin" type="button" data-joincode="' + esc(r.code) + '">' + esc(t("roomsJoin")) + '</button>') +
    '</div>';
}

var lastHomeHtml = null, lastRoomsHtml = null;

function renderHomeRooms(){
  var box = $("homeRooms"); if(!box) return;
  var aliveAll = lobbyAlive();
  var alive = aliveAll.filter(bhCountryMatches);
  var list = alive.slice(0, 3);
  var h = "";
  var mineIn = !!(app.code && !lobbyHidden() && bhCountryMatches({ country: bhMyCountry() }));
  if(mineIn) h += roomCardHtml({ code:app.code, name: app.nick, n: players().filter(isOnline).length || 1, game: app.st && app.st.game }, true);
  list.forEach(function(r){ h += roomCardHtml(r, false); });
  var shown = list.length + (mineIn ? 1 : 0);
  if(!h){
    if(bhCountryFilter() !== "all" && aliveAll.length){
      var _fc = bhCountryFilter();
      h = '<div class="empty"><div class="e">' + esc(bhCountryFlag(_fc)) + '</div><b>لا توجد غرفة مفتوحة من ' + esc(bhCountryName(_fc)) + ' الآن</b><span>جرّب «الكل» أو دولة أخرى من الشريط في الأعلى.</span></div>';
    } else {
      h = '<div class="empty"><div class="e">🎙️</div><b>' + esc(t("roomsAvailEmpty")) + '</b><span>' + esc(t("roomsAvailEmptySub")) + '</span></div>';
    }
  } else if(alive.length > 3){
    h += '<p class="hint" style="margin:9px 0 0">+' + esc(alive.length - 3) + ' ' + esc(t("roomsMore")) + '</p>';
  }
  if(h !== lastHomeHtml){ box.innerHTML = h; lastHomeHtml = h; }
  var c = $("homeRoomsCount"); if(c) c.textContent = String(shown);
  var d = $("homeRoomsDot"); if(d) d.className = "dot " + (shown ? "live" : "dead");
}

function renderRoomsTab(){
  var box = $("roomsList"); if(!box) return;
  var aliveAll = lobbyAlive();
  var list = aliveAll.filter(bhCountryMatches);
  var h = "";
  if(app.code && bhCountryMatches({ country: bhMyCountry() })) h += roomCardHtml({ code:app.code, name: app.nick,
      n: players().filter(isOnline).length || 1, game: app.st && app.st.game }, true);
  list.forEach(function(r){ h += roomCardHtml(r, false); });
  if(!h){
    if(bhCountryFilter() !== "all" && aliveAll.length){
      var _fc2 = bhCountryFilter();
      h = '<div class="empty"><div class="e">' + esc(bhCountryFlag(_fc2)) + '</div><b>لا توجد غرفة مفتوحة من ' + esc(bhCountryName(_fc2)) + ' الآن</b><span>يمكنك إنشاء غرفة من هذه الدولة، أو جرّب «الكل» من الشريط في الأعلى.</span></div>';
    } else {
      h = '<div class="empty"><div class="e">🎙️</div><b>' + esc(t("roomsEmpty")) + '</b><span>' + esc(t("roomsEmptySub")) + '</span></div>';
    }
  }
  if(h !== lastRoomsHtml){ box.innerHTML = h; lastRoomsHtml = h; }
  var fr = $("firstRoom"); if(fr) fr.hidden = !!app.code;
}

/* ---------- شريط التنقل ---------- */
var TABS = ["home","rooms","games","msgs","radio","me"];
var VIEW_IDS = { home:"vHome", rooms:"vRooms", games:"vGames", msgs:"vMsgs", radio:"vRadio", me:"vMe", room:"vRoom", game:"vGame" };

/* تبسيط UX (معاينة): الغرف الحية وبطاقة الدخول لفوق، تنبيهات فالشريط السفلي،
   الإعدادات/المحفظة/الإدارة تبقى فحسابي. دون تغيير فالصوت ولا المحفظة. */
function uxSimpleInit(){
  if(document.body._uxs) return; document.body._uxs = true; document.body.classList.add("uxs");
  try{
    var wrap = document.querySelector("#vHome .wrap");
    var hi = wrap ? wrap.querySelector(".hiRow") : null;
    if(wrap && hi){
      var anchor = hi;
      var moveAfter = function(el){ if(el && el.parentNode === wrap && el !== anchor){ anchor.after(el); anchor = el; } };
      var seeAll = document.getElementById("homeSeeAll");
      moveAfter(seeAll ? seeAll.parentElement : null);
      moveAfter(document.getElementById("homeRooms"));
      moveAfter(document.getElementById("startCard"));
      moveAfter(wrap.querySelector(".vkHero"));
    }
    Array.prototype.forEach.call(document.querySelectorAll("#mePagesCard .meRow small"), function(el){ el.remove(); });
    var navInner = document.querySelector(".navbar .navInner");
    var meBtn = navInner ? navInner.querySelector('[data-tab="me"]') : null;
    if(navInner && meBtn && !document.getElementById("uxMsgBtn")){
      var nb = document.createElement("button");
      nb.className = "navBtn"; nb.id = "uxMsgBtn"; nb.type = "button"; nb.setAttribute("aria-label", "الرسائل والإشعارات");
      nb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/></svg><span>الرسائل</span><em class="navBadge" id="uxBellDot" hidden>•</em>';
      nb.addEventListener("click", function(){
        document.body.dataset.uxmsg = "1";
        goTab("msgs");
      });
      navInner.insertBefore(nb, meBtn);
      navInner.addEventListener("click", function(ev){
        var t = ev.target.closest ? ev.target.closest("[data-tab]") : null;
        if(t) document.body.dataset.uxmsg = "";
      });
      setInterval(function(){ var d = $("bellDot"), u = $("uxBellDot"); if(d && u) u.hidden = d.hidden; }, 900);
    }
  }catch(e){}
}

function paintNav(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-tab]"), function(b){
    if(b.classList.contains("navBtn") || b.closest(".navInner")){
      b.classList.toggle("on", b.dataset.tab === app.screen);
    }
  });
  var um = $("uxMsgBtn");
  if(um) um.classList.toggle("on", app.screen === "msgs");
}
document.addEventListener("click", function(ev){
  var el = ev.target && ev.target.closest ? ev.target.closest("[data-casino-open]") : null;
  if(!el) return;
  var id = el.getAttribute("data-casino-open");
  try{ goTab("casino"); }catch(e){}
  setTimeout(function(){
    try{ if(window.CasinoCore && CasinoCore.open) CasinoCore.open(id); }catch(e){}
  }, 60);
});
function goTab(tab){
  if(TABS.indexOf(tab) === -1) return;
  if(app.code){ /* داخل غرفة: أرجعو إلى الغرفة، ما كنخلطوش الحالات */
    showToast(t("startHint"));
    return;
  }
  app.screen = tab;
  paint();
  try{ window.scrollTo({ top: 0, behavior: "smooth" }); }catch(e){}
}

/* ---------- إنشاء/دخول (نفس منطق المحرك، بزيادة اختيار اللعبة) ---------- */
/* اسم: ما كنحبسوش اللاعب فالبيبان. إلا ما كتبش اسم كنعطيوه واحدة ونقولو ليه يغيّرها */
function ensureNick(){
  var f = ($("nickInput") && $("nickInput").value || "").trim();
  var v = app.nick || f;
  if(!v){
    v = t("playerWord") + " " + String(Math.floor(100 + Math.random()*900));
    showToast(t("nickAuto"));
  }
  app.nick = v.slice(0,16);
  store(LS_NICK, app.nick);
  if($("nickInput")) $("nickInput").value = app.nick;
  if($("nickInput2")) $("nickInput2").value = app.nick;
  return app.nick;
}

function doCreateRoom(forceGame){
  ensureNick();
  app.code = randCode();
  app.st = emptyState(app.peerId);
  app.st.players = [{ id:app.peerId, name:app.nick, joinedAt:app.joinedAt, score:0, online:true, adminRole:(window.BHAdmin ? BHAdmin.myRole() : "member") }];
  app.isHost = true; app.hostId = app.peerId; app.version = 1;
  app.selGame = forceGame || app.selGame || "xo";
  app.screen = "room";
  try{ history.replaceState(null, "", location.pathname + "?room=" + app.code); }catch(e){}
  netConnect(app.code);
  paint();
  lobbyAnnounce();
  paintLobbyUi();
}
function doJoinByCode(raw){
  var code = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(code.length !== CODE_LEN) return false;
  ensureNick();
  app.code = code; app.st = null; app.isHost = false; app.hostId = null; app.version = 0;
  app.screen = "room";
  try{ history.replaceState(null, "", location.pathname + "?room=" + code); }catch(e){}
  netConnect(code);
  paint();
  return true;
}

/* ---------- بداية التطبيق ---------- */
function initApp(){
  /* اسم + تبويب من الرابط */
  var q = new URLSearchParams(location.search);
  var tab = q.get("tab");
  if(!app.code && tab && TABS.indexOf(tab) !== -1) app.screen = tab;
  lobbyConnect();
  clearInterval(lobby.timer);
  lobby.timer = setInterval(function(){
    if(!lobby.ws || lobby.ws.readyState === 2 || lobby.ws.readyState === 3){ lobbyConnect(); }
    paintLobbyUi();
  }, 3000);
  clearInterval(lobby.annTimer);
  lobby.annTimer = setInterval(function(){ lobbyAnnounce(); }, LOBBY_ANNOUNCE_MS);
  paintLobbyUi();
}

/* =========================================================
   11. البداية
   ========================================================= */
(function boot(){
  applyLang();
  dedupeIdentity();
  var q = new URLSearchParams(location.search);
  var room = (q.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g,"");
  var seat = (q.get("seat") || "").replace(/[^0-9]/g, "");
  if(seat && seat !== "1"){
    /* تبويب/جهاز إضافي: المتصفح كينسخ sessionStorage ملي كتحل تبويب بـwindow.open،
       فخاصنا هوية جديدة مكان هوية المضيف، وإلا الرسائل كلها كتترفض */
    app.seat = true;
    app.peerId = uid();
    app.joinedAt = now();
    sstore(SS_PEER, app.peerId);
    sstore(SS_JOIN, String(app.joinedAt));
    app.joined = false; app.hostId = null; app.isHost = false; app.version = 0; app.seen = {};
    var baseName = (app.nick || "").trim() || "player";
    app.nick = (baseName + " " + seat).slice(0,16);
  }
  $("nickInput").value = app.nick || "";
  if(room && room.length === CODE_LEN){
    $("codeInput").value = room;
    if($("codeInput2")) $("codeInput2").value = room;
    /* حارس التبويب المكرر: تبويب آخر فهاد الجهاز بنفس الرابط ما كيدخلش بوحدو
       إلا كان تبويب الغرفة الأول مازال يعمل هنا. نفس التبويب بعد إعادة التحميل
       عندو نفس peerId فيدخل، و?seat=2 كيستثنى، وجهاز جديد ما عندو حتى سجل. */
    if(!app.seat && typeof rtabActiveOther === "function" && rtabActiveOther(room)){
      var hh = $("homeHint");
      if(hh){ hh.hidden = false; hh.textContent = t("rtabBlocked"); }
    }else if(app.nick){
      app.code = room; app.screen = "room"; app.st = null; app.isHost = false;
    }else{
      /* جهاز جديد من رابط الدعوة: كنعطيوه اسم مؤقتة وكندخلوه نيشان */
      app.nick = (t("playerWord") || "player") + " " + String(Math.floor(100 + Math.random()*900));
      store(LS_NICK, app.nick);
      app.code = room; app.screen = "room"; app.st = null; app.isHost = false;
      $("homeHint").hidden = false;
      $("homeHint").textContent = t("inviteHint");
    }
  }
  setConn("idle");
  /* v3: المرحلة فوق الشات — الصوت هو الأساس */
  try{
    var vc = $("voiceCard"), cc = $("chatCard");
    if(vc && cc && cc.parentNode) cc.parentNode.insertBefore(vc, cc);
    var grid = $("seatGrid");
    if(grid && !grid._wired){
      grid._wired = true;
      grid.addEventListener("click", function(ev){
        var b = ev.target.closest("[data-seat]"); if(!b) return;
        seatTap(Number(b.getAttribute("data-seat")), b);  /* orgseat1229i: الزر المنقور نفسو لحالة الرندر وقت النقرة */
      });
    }
    var mb2 = $("micBtn"); if(mb2 && !mb2._wired){ mb2._wired = true; mb2.addEventListener("click", askMic); }
    var hb2 = $("handBtn"); if(hb2 && !hb2._wired){ hb2._wired = true; hb2.addEventListener("click", toggleHand); }
    var tb2 = $("toolsBtn"), ts2 = $("toolsSheet");
    if(tb2 && ts2 && !tb2._wired){
      tb2._wired = true;
      tb2.addEventListener("click", function(){
        if(!ts2.hidden){ ts2.hidden = true; return; }
        var mt2 = $("toolsMicTxt"); if(mt2){ var ms2 = $("micBtnTxt"); mt2.textContent = (ms2 && ms2.textContent) || "طلب الميكروفون"; }
        var ht2 = $("toolsHandTxt"); if(ht2){ var hs2 = $("handBtnTxt"); ht2.textContent = (hs2 && hs2.textContent) || "طلب الكلمة"; }
        var th2 = $("toolsHandBtn"); if(th2){ var hb3 = $("handBtn"); th2.hidden = !!(hb3 && hb3.hidden); }
        var tl2 = $("toolsLeaveBtn"); if(tl2){ var lb3 = $("leaveSeatBtn"); tl2.hidden = !(lb3 && !lb3.hidden); }
        ts2.hidden = false;
      });
      var toolsGo = function(srcId){
        ts2.hidden = true;
        var s3 = $(srcId); if(s3) s3.click();
      };
      var tm2 = $("toolsMicBtn"); if(tm2) tm2.addEventListener("click", function(){ toolsGo("micBtn"); });
      var th3 = $("toolsHandBtn"); if(th3) th3.addEventListener("click", function(){ toolsGo("handBtn"); });
      var tsh2 = $("toolsShareBtn"); if(tsh2) tsh2.addEventListener("click", function(){ toolsGo("shareBtn"); });
      var tl3 = $("toolsLeaveBtn"); if(tl3) tl3.addEventListener("click", function(){ toolsGo("leaveSeatBtn"); });
      var tc2 = $("toolsCloseBtn"); if(tc2) tc2.addEventListener("click", function(){ ts2.hidden = true; });
    }
    var hub2 = $("hubBtn"), hubSheet2 = $("hubSheet");
    if(hub2 && hubSheet2 && !hub2._wired){
      hub2._wired = true;
      var closeHub = function(){ hubSheet2.hidden = true; hub2.setAttribute("aria-expanded","false"); };
      hub2.setAttribute("aria-expanded","false");
      document.addEventListener("keydown", function(e){ if(e.key === "Escape" && !hubSheet2.hidden) closeHub(); });
      hub2.addEventListener("click", function(){
        if(!hubSheet2.hidden){ closeHub(); return; }
        var tsx = $("toolsSheet"); if(tsx) tsx.hidden = true;
        hubSheet2.hidden = false; hub2.setAttribute("aria-expanded","true");
      });
      /* orghub1229i: ثلاثة مداخل كتفوض النقر للأزرار الأصلية بنفس handlers ديالها،
         بلا تبديل محتوى الهدايا/الألعاب/الأدوات. */
      var hubGo = function(srcId){
        closeHub();
        var s4 = $(srcId); if(s4) s4.click();
      };
      var hg2 = $("hubGiftsBtn"); if(hg2) hg2.addEventListener("click", function(){ hubGo("giftOpen"); });
      var hm2 = $("hubGamesBtn"); if(hm2) hm2.addEventListener("click", function(){ hubGo("gameToggle"); });
      var ht4 = $("hubToolsBtn"); if(ht4) ht4.addEventListener("click", function(){ hubGo("toolsBtn"); });
      var hc2 = $("hubCloseBtn"); if(hc2) hc2.addEventListener("click", closeHub);
    }
    var lsb2 = $("leaveSeatBtn"); if(lsb2 && !lsb2._wired){ lsb2._wired = true; lsb2.addEventListener("click", leaveSeat); }
    var sheet = $("seatSheet");
    if(sheet && !sheet._docwired){ sheet._docwired = true; }
  }catch(e){}
  if(app.code) netConnect(app.code);
  try{ uxSimpleInit(); }catch(e){}
  paint();
  initApp();
  if(app.nick){ if($("nickInput")) $("nickInput").value = app.nick; if($("nickInput2")) $("nickInput2").value = app.nick; }
})();