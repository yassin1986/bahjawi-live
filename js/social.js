"use strict";
/* =========================================================
   بهجاوي لايف · الواجهة الاجتماعية (معاينة)
   كتأعد ترسم الرئيسية والغرف على شكل منصة اجتماعية،
   وكتأضف ورقة الهدايا وشبكة المقاعد الدائرية.
   ما كتمسش المنطق: الغرف والشات والميكروفون والهدايا كلهم من engine.js
   ========================================================= */
(function(){
  var S = window;

  function E(s){
    return (typeof esc === "function") ? esc(String(s == null ? "" : s)) : String(s == null ? "" : s)
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function $(id){ return document.getElementById(id); }
  function TT(k, d){ try{ var v = t(k); return (v && v !== k) ? v : d; }catch(e){ return d; } }
  function online(){ try{ return players().filter(isOnline); }catch(e){ return []; } }
  function alive(){ try{ return lobbyAlive(); }catch(e){ return []; } }
  function initial(nm){
    var s = String(nm || "?").trim();
    return s ? s.charAt(0).toUpperCase() : "?";
  }
  var GRADS = [
    "linear-gradient(150deg,#5b2c46,#1d1220)",
    "linear-gradient(150deg,#2f4a5c,#131c24)",
    "linear-gradient(150deg,#4d3a1d,#1d160f)",
    "linear-gradient(150deg,#2f5c4a,#121f1a)",
    "linear-gradient(150deg,#4a2f5c,#1a1224)",
    "linear-gradient(150deg,#5c3320,#1f1310)"
  ];
  function grad(seed){
    var s = String(seed || ""), h = 0;
    for(var i=0;i<s.length;i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    return GRADS[h % GRADS.length];
  }
  var GAME_AR = {
    xo:"XO", quiz:"كويز", dom:"دومينو", draw:"ارسم وخمّن",
    ludo:"لودو", hc:"ألعاب ورق", sp:"تحدي وسرعة"
  };

  /* ---------- تصنيفات ---------- */
  var CATS = [
    { id:"all",  lb:"الكل" },
    { id:"chat", lb:"دردشة", kw:["دردشة","سوالف","قهوة","chat"] },
    { id:"meet", lb:"تعارف", kw:["تعارف","أصدقاء","ناس","meet"] },
    { id:"music",lb:"موسيقى", kw:["موسيقى","طرب","شعبي","music","أغاني"] },
    { id:"night",lb:"سهرات", kw:["سهرة","سهرات","ليل","night"] },
    { id:"quiz", lb:"مسابقات", kw:["مسابقة","كويز","quiz"] }
  ];
  /* ---------- غرف جاهزة بمواضيع: الدردشة هي الموضوع، واللعب اختياري داخل الغرفة ---------- */
  var READY_ROOMS = [
    { code:"ATAY01", title:"أتاي وسوالف", cat:"chat", img:"assets/rooms/atay.jpg", desc:"محادثة خفيفة مع أكواب أتاي", tags:["☕ دردشة","🎙️ ميكروفون مباشر"] },
    { code:"DAHK01", title:"ضحك وأصدقاء", cat:"meet", img:"assets/rooms/dahk.jpg", desc:"قابل أشخاصاً جدداً وتبادل الضحك", tags:["👋 تعارف","🎙️ ميكروفون مباشر"] },
    { code:"GNAWA1", title:"طرب وكناوة", cat:"music", img:"assets/rooms/gnawa.jpg", desc:"موسيقى وطرب مغربي على المباشر", tags:["🎶 موسيقى","🎙️ ميكروفون مباشر"] },
    { code:"SAHRA1", title:"سهرة تحت النجوم", cat:"night", img:"assets/rooms/sahra.jpg", desc:"سهرة وحكايات قرب النار في الصحراء", tags:["🌙 سهرات","🎙️ ميكروفون مباشر"] },
    { code:"HAKAYA", title:"حكايات الساحة", cat:"night", img:"assets/rooms/saha.jpg", desc:"حكايات ونقاش ليلة في مراكش", tags:["📖 حكايات","🎙️ ميكروفون مباشر"] },
    { code:"QUIZ01", title:"كويز وتحديات", cat:"quiz", img:"assets/rooms/quiz.jpg", desc:"أسئلة وتحديات خفيفة بين الأصدقاء", tags:["🧠 مسابقات","🎲 اللعب داخل الغرفة"] }
  ];
  /* ---------- شريط دول الغرف (CTRY1231): دول عربية فقط — إضافة فوق الرومات، بلا تغيير شكل الغرف ----------
     «شائع · الكل» = كل الغرف (المغرب وغيره). دولة = غرف تلك الدولة فقط.
     الغرف الجاهزة المغربية (READY_ROOMS) تظهر مع «الكل» ومع «المغرب» فقط.
     بلا دولة للغرفة = المغرب (الافتراضي الحالي في إعلان اللوبي). */
  var ARAB_COUNTRIES = [["MA","المغرب","🇲🇦"],["DZ","الجزائر","🇩🇿"],["TN","تونس","🇹🇳"],["LY","ليبيا","🇱🇾"],["MR","موريتانيا","🇲🇷"],["EG","مصر","🇪🇬"],["SD","السودان","🇸🇩"],["SA","السعودية","🇸🇦"],["AE","الإمارات","🇦🇪"],["QA","قطر","🇶🇦"],["KW","الكويت","🇰🇼"],["BH","البحرين","🇧🇭"],["OM","عُمان","🇴🇲"],["JO","الأردن","🇯🇴"],["LB","لبنان","🇱🇧"],["SY","سوريا","🇸🇾"],["IQ","العراق","🇮🇶"],["PS","فلسطين","🇵🇸"],["YE","اليمن","🇾🇪"],["KM","جزر القمر","🇰🇲"],["DJ","جيبوتي","🇩🇯"],["SO","الصومال","🇸🇴"]];
  var curCountry = "all"; /* بلا حفظ: كل زيارة كتبدا بـ«شائع · الكل» باش الرومات ما يختفيوش */
  function ctryOf(id){ for(var i=0;i<ARAB_COUNTRIES.length;i++){ if(ARAB_COUNTRIES[i][0]===id) return ARAB_COUNTRIES[i]; } return null; }
  function roomCountry(r){ var c = r && r.country; return ctryOf(c) ? c : "MA"; }
  function mineCountry(){ try{ return roomCountry((app.st && app.st.roomInfo) || {}); }catch(e){ return "MA"; } }
  function countryOk(code){ return curCountry === "all" || code === curCountry; }
  function ctryName(code){ var c = ctryOf(code); return c ? c[1] : "المغرب"; }
  function ctryFlag(code){ var c = ctryOf(code); return c ? c[2] : "🇲🇦"; }
  function paintCountryStrip(){
    if(curCountry !== "all" && !ctryOf(curCountry)) curCountry = "all";
    /* uxSimpleInit يحرّك قائمة غرف الرئيسية في سياق آخر؛ الشريط يبقى فوق الرومات دائماً */
    try{
      var _hr = $("countryRow"), _hl = $("homeRooms");
      if(_hr && _hl && !_hr._placed){
        var _sec = _hl.parentNode && _hl.parentNode.querySelector(".secHead");
        if(_sec && _sec.parentNode) _sec.parentNode.insertBefore(_hr, _sec);
        else if(_hl.parentNode) _hl.parentNode.insertBefore(_hr, _hl);
        _hr._placed = true;
      }
      var _rr = $("countryRowRooms"), _rl = $("roomsList");
      if(_rr && _rl && !_rr._placed){ if(_rl.parentNode && _rr.parentNode !== _rl.parentNode) _rl.parentNode.insertBefore(_rr, _rl); _rr._placed = true; }
    }catch(e){}
    var counts = {};
    alive().forEach(function(r){ var c = roomCountry(r); counts[c] = (counts[c] || 0) + 1; });
    var h = '<button type="button" class="ctryChip' + (curCountry === "all" ? " on" : "") + '" data-country="all" aria-pressed="' + (curCountry === "all") + '"><span class="ctryFl">👑</span><span>شائع · الكل</span></button>';
    ARAB_COUNTRIES.forEach(function(c){
      var n = counts[c[0]] || 0;
      h += '<button type="button" class="ctryChip' + (curCountry === c[0] ? " on" : "") + '" data-country="' + c[0] + '" aria-pressed="' + (curCountry === c[0]) + '"><span class="ctryFl">' + c[2] + '</span><span>' + E(c[1]) + '</span>' + (n ? '<span class="ctryN">' + n + '</span>' : '') + '</button>';
    });
    ["countryRow","countryRowRooms"].forEach(function(id){ var box = $(id); if(box && box._sig !== h){ box.innerHTML = h; box._sig = h; } });
  }
  function countryEmptyHtml(){
    return '<div class="empty"><div class="e">' + ctryFlag(curCountry) + '</div><b>لا توجد غرف بعد من ' + E(ctryName(curCountry)) + '</b><span>أنشئ غرفتك، واختر «' + E(ctryName(curCountry)) + '» في «دولة الغرفة» من معلومات الغرفة، وستظهر هنا لبقية الأعضاء.</span></div>';
  }
  function setCountry(code){
    if(code !== "all" && !ctryOf(code)) code = "all";
    curCountry = code;
    paintCountryStrip();
    try{ if(typeof renderHomeRooms === "function") renderHomeRooms(); }catch(e){}
    try{ if(typeof renderRoomsTab === "function") renderRoomsTab(); }catch(e){}
    try{ paintPop(); }catch(e){}
  }
  function catLabel(id){
    var c = CATS.filter(function(x){ return x.id === id; })[0];
    return c ? c.lb : "";
  }
  function readyFiltered(exclude){
    if(curCountry !== "all" && curCountry !== "MA") return []; /* الغرف الجاهزة مغربية */
    var c = CATS.filter(function(x){ return x.id === curCat; })[0] || CATS[0];
    return READY_ROOMS.filter(function(r){
      if(exclude && exclude[r.code]) return false;
      if(c.id !== "all" && r.cat !== c.id) return false;
      if(curQuery){
        var hay = (r.title + " " + r.desc + " " + r.code + " " + catLabel(r.cat)).toLowerCase();
        if(hay.indexOf(curQuery.toLowerCase()) === -1) return false;
      }
      return true;
    });
  }

  var curCat = "all", curQuery = "";

  function roomsFiltered(){
    var list = alive();
    var c = CATS.filter(function(x){ return x.id === curCat; })[0] || CATS[0];
    var out = list.filter(function(r){
      var hay = (String(r.name||"") + " " + String(r.code||"") + " " + String(GAME_AR[r.game]||"")).toLowerCase();
      if(!countryOk(roomCountry(r))) return false;
      if(curQuery && hay.indexOf(curQuery.toLowerCase()) === -1) return false;
      if(c.id !== "all" && !(c.kw || []).some(function(k){ return hay.indexOf(k.toLowerCase()) !== -1; })) return false;
      return true;
    });
    return out;
  }

  function paintCats(){
    ["catRow","catRowRooms"].forEach(function(id){
      var box = $(id); if(!box) return;
      box.innerHTML = CATS.map(function(c){
        return '<button class="cat' + (c.id === curCat ? " on" : "") + '" type="button" data-cat="' + c.id + '">' + E(c.lb) + '</button>';
      }).join("");
    });
  }

  /* ---------- بطاقة غرفة ---------- */
  function liveCard(r, mine, ghost, feat){
    if(r.ready){
      var rtags = (r.tags || []).map(function(tg){ return '<span class="tg">' + E(tg) + '</span>'; }).join("");
      return '<button class="liveCard ready' + (feat ? " feat" : "") + '" type="button" data-joincode="' + E(r.code) + '">' +
        '<span class="cov"><img src="' + E(r.img) + '" alt="" loading="lazy">' +
          '<span class="lvBadge ready"><i></i>غرفة جاهزة</span>' +
          '<span class="ears">' + E(catLabel(r.cat)) + '</span>' +
        '</span>' +
        '<span class="body">' +
          '<span class="host"><span class="hAv" style="background:' + grad(r.title) + '">' + E(initial(r.title)) + '</span>' +
            '<span class="hTx"><b>بهجاوي لايف</b><span>كود الغرفة · ' + E(r.code) + '</span></span></span>' +
          '<span class="title">' + E(r.title) + '</span>' +
          '<span class="desc">' + E(r.desc) + '</span>' +
          '<span class="tags">' + rtags + '</span>' +
          '<span class="cta">🎧 ادخل وسولف</span>' +
        '</span></button>';
    }
    var nm = r.name || TT("roomsFree", "غرفة فاتحة");
    var n = Number(r.n) || 1;
    var g = r.game ? (GAME_AR[r.game] || r.game) : "";
    var cov = ghost
      ? "linear-gradient(150deg,#221a26,#140e18)"
      : "linear-gradient(140deg,rgba(233,189,88,.34),rgba(255,77,109,.22) 55%,rgba(53,208,192,.18))";
    var COV_IMGS = ["assets/rooms/sahra.jpg","assets/rooms/saha.jpg","assets/rooms/atay.jpg","assets/rooms/gnawa.jpg","assets/rooms/dahk.jpg","assets/rooms/quiz.jpg"];
    var covHash = 0; String(r.code || nm || "").split("").forEach(function(ch){ covHash = (covHash * 31 + ch.charCodeAt(0)) % 997; });
    var covImg = (ghost || roomCountry(r) !== "MA") ? "" : '<img src="' + E(COV_IMGS[covHash % COV_IMGS.length]) + '" alt="" loading="lazy">';
    return '<button class="liveCard' + (ghost ? " ghost" : "") + (feat ? " feat" : "") + '" type="button" data-joincode="' + E(r.code) + '">' +
      '<span class="cov" style="background:' + cov + '">' + covImg +
        '<span class="lvBadge"><i></i>LIVE</span>' +
        '<span class="ears">👂 ' + n + '</span>' +
      '</span>' +
      '<span class="body">' +
        '<span class="host"><span class="hAv" style="background:' + grad(nm) + '">' + E(initial(nm)) + '</span>' +
          '<span class="hTx"><b>' + E(nm) + '</b><span>مضيف · ' + E(r.code) + '</span></span></span>' +
        '<span class="title">غرفة صوتية مفتوحة</span>' +
        '<span class="tags"><span class="tg">🎙️ ميكروفون مباشر</span>' + (g ? '<span class="tg">🎲 ' + E(g) + ' داخل الغرفة</span>' : '') + '</span>' +
        '<span class="cta">🎧 ادخل إلى الغرفة</span>' +
      '</span></button>';
  }

  /* ---------- الرئيسية: الغرف المباشرة ---------- */
  function homeEmpty(){
    return '<div class="empty"><div class="e">🎙️</div><b>لم نجد أي غرفة في هذا التصنيف</b>' +
      '<span>جرّب تصنيفاً آخر، أو أنشئ غرفة جديدة وأرسل الرمز إلى أصدقائك.</span></div>';
  }

  S.renderHomeRooms = function(){
    var box = $("homeRooms"); if(!box) return;
    var mine = (app.code && !(typeof lobbyHidden === "function" && lobbyHidden()))
      ? { code: app.code, name: app.nick || TT("you", "أنت"), n: online().length || 1, game: app.st && app.st.game, mine:true }
      : null;
    if(mine && !countryOk(mineCountry())) mine = null;
    var list = roomsFiltered();
    var seen = {};
    if(mine) seen[mine.code] = 1;
    list.forEach(function(r){ seen[r.code] = 1; });
    var ready = readyFiltered(seen).map(function(r){
      var c = {}; for(var k in r) c[k] = r[k]; c.ready = true; return c;
    });
    var h = "", fi = 0;
    if(mine){ h += liveCard(mine, true, false, fi === 0); fi++; }
    list.slice(0, 6).forEach(function(r){ h += liveCard(r, false, false, fi === 0); fi++; });
    ready.forEach(function(r){ h += liveCard(r, false, false, fi === 0); fi++; });
    if(!h) h = (curCountry !== "all" && curCountry !== "MA") ? countryEmptyHtml() : homeEmpty();
    if(box._sig !== h){ box.innerHTML = h; box._sig = h; }
    var c = $("homeRoomsCount"); if(c) c.textContent = String(list.length + (mine ? 1 : 0));
    var d = $("homeRoomsDot"); if(d) d.className = "dot " + ((list.length + (mine?1:0)) ? "live" : "dead");
  };

  /* ---------- الغرف: لائحة ---------- */
  S.renderRoomsTab = function(){
    var box = $("roomsList"); if(!box) return;
    var mine = app.code
      ? { code: app.code, name: app.nick || TT("you","أنت"), n: online().length || 1, game: app.st && app.st.game, mine:true }
      : null;
    if(mine && !countryOk(mineCountry())) mine = null;
    var list = roomsFiltered();
    var h = "";
    function row(r, isMine){
      if(r.ready){
        return '<div class="rCard ready">' +
          '<span class="rAv"><img src="' + E(r.img) + '" alt="" loading="lazy"></span>' +
          '<div class="rMeta"><div class="rName">' + E(r.title) + '</div>' +
            '<div class="rSub"><span class="code">' + E(r.code) + '</span><span>· ' + E(catLabel(r.cat)) + '</span><span>· جاهزة للدخول</span></div></div>' +
          '<button class="btn sm primary" type="button" data-joincode="' + E(r.code) + '">ادخل</button>' +
          '</div>';
      }
      var nm = r.name || TT("roomsFree","غرفة فاتحة");
      var g = r.game ? (GAME_AR[r.game] || r.game) : "";
      return '<div class="rCard' + (isMine ? " mine" : "") + '">' +
        '<span class="rAv" style="background:' + grad(nm) + '">' + (isMine || roomCountry(r) !== "MA" ? "" : '<img src="' + E(["assets/rooms/sahra.jpg","assets/rooms/saha.jpg","assets/rooms/atay.jpg","assets/rooms/gnawa.jpg","assets/rooms/dahk.jpg","assets/rooms/quiz.jpg"][String(r.code||"").length % 6]) + '" alt="" loading="lazy">') + E(initial(nm)) + '</span>' +
        '<div class="rMeta"><div class="rName">' + E(nm) + '</div>' +
          '<div class="rSub"><span class="code">' + E(r.code) + '</span><span>' + (Number(r.n)||1) + ' في الغرفة</span>' +
          (g ? '<span>· ' + E(g) + '</span>' : '') + '</div></div>' +
        (isMine ? '<span class="tag host">غرفتك</span>'
                : '<button class="btn sm primary" type="button" data-joincode="' + E(r.code) + '">ادخل</button>') +
        '</div>';
    }
    if(mine) h += row(mine, true);
    list.forEach(function(r){ h += row(r, false); });
    var rseen = {};
    if(mine) rseen[mine.code] = 1;
    list.forEach(function(r){ rseen[r.code] = 1; });
    var rready = readyFiltered(rseen);
    if(rready.length){
      h += '<div class="rdySep">غرف جاهزة بمواضيع مختلفة — ادخل بالكود وولي المضيف</div>';
      rready.forEach(function(r){ var c = {}; for(var k in r) c[k] = r[k]; c.ready = true; h += row(c, false); });
    }
    if(!h) h = (curCountry !== "all" && curCountry !== "MA") ? countryEmptyHtml() : '<div class="empty"><div class="e">🎙️</div><b>لم نجد أي غرفة في هذا التصنيف</b>' +
      '<span>جرّب تصنيفاً آخر، أو أنشئ غرفة جديدة.</span></div>';
    if(box._sig !== h){ box.innerHTML = h; box._sig = h; }
    var c = $("roomsLiveCount"); if(c) c.textContent = String(list.length + (mine?1:0));
    var d = $("roomsDot"); if(d) d.className = "dot " + ((list.length + (mine?1:0)) ? "live" : "dead");
    var fr = $("firstRoom"); if(fr) fr.hidden = !!app.code;
  };

  /* ---------- ستوري + أشهر الغرف + أصدقاء ---------- */
  function paintStory(){
    var box = $("storyRail"); if(!box) return;
    var list = alive();
    var h = '<button class="story add" type="button" data-create="1"><span class="ring">+</span><b>أنشئ غرفة</b></button>';
    if(app.code){
      h += '<button class="story on" type="button" data-tab="room"><span class="ring" style="background:' + grad(app.nick||"me") + '">' +
        E(initial(app.nick||"أنا")) + '<em class="lv" style="font-style:normal">عندك</em></span><b>' + E(app.nick||"غرفتك") + '</b></button>';
    }
    list.slice(0, 9).forEach(function(r){
      var nm = r.name || "غرفة";
      h += '<button class="story on" type="button" data-joincode="' + E(r.code) + '"><span class="ring" style="background:' + grad(nm) + '">' +
        E(initial(nm)) + '<em class="lv" style="font-style:normal">LIVE</em></span><b>' + E(nm) + '</b></button>';
    });
    if(box._sig !== h){ box.innerHTML = h; box._sig = h; }
  }

  function paintPop(){
    var box = $("homeTop"); if(!box) return;
    var list = alive().filter(function(r){ return countryOk(roomCountry(r)); }).slice().sort(function(a,b){ return (Number(b.n)||1) - (Number(a.n)||1); });
    var h = "";
    list.slice(0, 10).forEach(function(r){
      var nm = r.name || "غرفة";
      h += '<button class="house" type="button" data-joincode="' + E(r.code) + '">' +
        '<span class="hc" style="background:' + grad(nm) + '">' + E(initial(nm)) +
        '<em class="n" style="font-style:normal">👂 ' + (Number(r.n)||1) + '</em></span><b>' + E(nm) + '</b></button>';
    });
    var pseen = {}; list.forEach(function(r){ pseen[r.code] = 1; });
    if(app.code) pseen[app.code] = 1;
    readyFiltered(pseen).slice(0, 6).forEach(function(r){
      h += '<button class="house readyHouse" type="button" data-joincode="' + E(r.code) + '">' +
        '<span class="hc photo"><img src="' + E(r.img) + '" alt="" loading="lazy">' +
        '<em class="n readyN" style="font-style:normal">جاهزة</em></span><b>' + E(r.title) + '</b>' +
        '<i class="hmeta">' + E(r.code) + ' · ' + E(catLabel(r.cat)) + '</i></button>';
    });
    if(!h){
      h = '<div class="empty" style="padding:16px"><b>لا توجد أي غرفة في هذا التصنيف</b>' +
          '<span>جرّب تصنيفاً آخر، أو أنشئ غرفة جديدة.</span></div>';
    }
    if(box._sig !== h){ box.innerHTML = h; box._sig = h; }
  }

  function paintFriends(){
    var box = $("friendRail"); if(!box) return;
    var list = online().filter(function(p){ return p.id !== app.peerId; });
    var h = "";
    list.forEach(function(p){
      h += '<span class="friendChip online"><span class="av" style="background:' + grad(p.name||"?") + '">' +
        E(initial(p.name)) + '</span>' + E(p.name || "?") + '</span>';
    });
    if(!h){
      h = '<span class="friendChip" style="opacity:.75">لا يوجد أي شخص متصل الآن · شارك رمز الغرفة</span>';
    }
    if(box._sig !== h){ box.innerHTML = h; box._sig = h; }
    var pill = $("friendsCountPill"); if(pill) pill.textContent = list.length + " متصل";
    var mfl = $("meFriendsList"); if(mfl && mfl._sig !== h){ mfl.innerHTML = h; mfl._sig = h; }
    var msf = $("meStatFriends"); if(msf) msf.textContent = String(list.length);
  }

  function paintHomeHead(){
    var box = $("homeHello"); if(box) box.textContent = (app.nick ? ("مرحبا " + app.nick) : "مرحبا بيك");
    var sub = $("homeSub"); if(sub) sub.textContent = alive().length + " غرفة مباشرة الآن · أهل مراكش";
    var chip = $("homeCoinsChip");
    if(chip && typeof coinsGet === "function") chip.innerHTML = '<span>🪙</span><b>' + coinsGet() + '</b>';
    var mn = $("meName"); if(mn) mn.textContent = app.nick || "ضيف بهجاوي";
    var ma = $("meAv"); if(ma) ma.textContent = initial(app.nick || "ب");
    var mc = $("meCoins"); if(mc && typeof coinsGet === "function") mc.textContent = "🪙 " + coinsGet() + " عملات بهجاوي";
    var msc = $("meStatCoins"); if(msc && typeof coinsGet === "function") msc.textContent = String(coinsGet());
    var mwv = $("meWalletVal"); if(mwv && typeof coinsGet === "function") mwv.textContent = String(coinsGet());
    var msr = $("meStatRooms"); if(msr) msr.textContent = String(alive().length);
  }

  function refreshAll(){
    try{ paintCountryStrip(); }catch(e){}
    try{ paintCats(); }catch(e){}
    try{ paintStory(); }catch(e){}
    try{ paintPop(); }catch(e){}
    try{ paintFriends(); }catch(e){}
    try{ paintHomeHead(); }catch(e){}
    try{ if(typeof paintLobbyUi === "function"){} }catch(e){}
  }

  /* ---------- رأس الغرفة ---------- */
  function paintRoomHead(){
    if(!app.code) return;
    var nm = $("rwHostName");
    var rdy = READY_ROOMS.filter(function(x){ return x.code === app.code; })[0];
    if(nm) nm.textContent = (window.BHRoomInfo ? BHRoomInfo.headTitle() : (rdy ? rdy.title : (app.nick || "غرفتي")));
    var lsn = $("rwListeners");
    if(lsn) lsn.innerHTML = "<bdi>" + (online().length || 1) + " في الغرفة</bdi>";
    var av = $("rwHostAv");
    if(av){ var _ci = window.BHRoomInfo ? BHRoomInfo.coverImg() : ""; if(_ci) av.innerHTML = '<img class="riCoverImg" src="' + E(_ci) + '" alt="">'; else av.textContent = initial(app.nick || "ب"); }
    var cv = $("rwCoinsVal"); if(cv && typeof coinsGet === "function") cv.textContent = coinsGet();
  }

  /* ================= الهدايا =================
     الكتالوغ واحد برك فـ engine.js (GIFT_CATALOG): الورقة + giftBox + المتجر. */
  function giftCat(){
    if(typeof GIFT_CATALOG !== "undefined" && GIFT_CATALOG) return GIFT_CATALOG;
    return (typeof GIFTS !== "undefined" && GIFTS) ? GIFTS : [];
  }
  function giftName(g){ return (typeof giftLabel === "function") ? giftLabel(g) : (g.lb || TT(g.key, g.id)); }
  function giftTierOf(g){ return (typeof giftTier === "function") ? giftTier(g) : (g.tier || "s"); }
  function giftBy(id){ return giftCat().filter(function(g){ return g.id === id; })[0] || null; }

  var gTab = "hot", gPick = null, gQty = 1, gTo = null;

  /* الناس اللي قالسين فالميك (بلا نتا) */
  function giftToSeats(){
    var st = app.st, out = [];
    if(!st || !st.seats) return out;
    st.seats.forEach(function(r){ if(r && r.id && r.id !== app.peerId && !(typeof seatIsGhost === "function" && seatIsGhost(r))) out.push({ id:r.id, name:r.name || "?" }); });
    return out;
  }
  function paintGiftTo(){
    var box = $("gsToList"); if(!box) return;
    var list = giftToSeats();
    if(gTo && !list.some(function(p){ return p.id === gTo; })) gTo = null;
    if(!gTo && list.length) gTo = list[0].id;
    if(!list.length){
      var empty = '<span class="gsEmpty">' + E(TT("giftRecipientsEmpty", "لا يوجد أي شخص جالس على الميكروفون")) + '</span>';
      if(box._sig !== empty){ box.innerHTML = empty; box._sig = empty; }
      return;
    }
    var h = list.map(function(p){
      var on = p.id === gTo ? " on" : "";
      return '<button class="gsToP' + on + '" type="button" data-gto="' + E(p.id) + '" aria-pressed="' + (p.id === gTo) + '">' +
        '<span class="av" style="background:' + grad(p.name) + '">' + E(initial(p.name)) + '</span>' +
        '<span class="nm">' + E(p.name) + '</span></button>';
    }).join("");
    if(box._sig !== h){ box.innerHTML = h; box._sig = h; }
  }

  function paintGiftSheet(){
    var grid = $("gsGrid"); if(!grid) return;
    var coins = (typeof coinsGet === "function") ? coinsGet() : 0;
    var bal = $("gsCoins"); if(bal) bal.textContent = coins;
    var list = giftCat().filter(function(g){ return (g.tab || "hot") === gTab; });
    grid.innerHTML = list.map(function(g){
      var sel = gPick === g.id ? " on" : "";
      var tier = giftTierOf(g);
      var dis = coins < g.cost ? ' style="opacity:.5"' : "";
      return '<button class="gsItem tier-' + tier + sel + '" type="button" data-gpick="' + E(g.id) + '"' + dis + '>' +
        '<span class="gi">' + (typeof giftMediaHtml === "function" ? giftMediaHtml(g) : g.ico) + '</span><span class="gn">' + E(giftName(g)) + '</span>' +
        '<span class="gc">' + g.cost + ' 🪙</span></button>';
    }).join("");
    paintGiftTo();
    Array.prototype.forEach.call(document.querySelectorAll("#gsQty [data-gqty]"), function(b){
      var on = Number(b.dataset.gqty) === gQty;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var g0 = giftBy(gPick);
    var total = g0 ? g0.cost * gQty : 0;
    var sel = $("gsSelected");
    if(sel) sel.textContent = g0 ? (giftName(g0) + " ×" + gQty) : TT("giftPickFirst", "اختر هدية");
    var tot = $("gsTotal");
    if(tot) tot.textContent = String(total);
    var enough = !!g0 && coins >= total;
    var btn = $("gsSend"); if(btn) btn.disabled = !g0 || !gTo || !enough;
    var hint = $("gsHint");
    if(hint) hint.textContent = !g0 ? TT("giftPickPerson", "اختر هدية ومن بعد المستلم")
      : !gTo ? TT("giftRecipientsEmpty", "لا يوجد أي شخص جالس على الميكروفون")
      : !enough ? TT("giftNotEnough", "العملات غير كافية") : "";
    Array.prototype.forEach.call(document.querySelectorAll("#gsTabs .gsTab"), function(b){
      b.classList.toggle("on", b.dataset.gtab === gTab);
    });
  }

  /* openGiftsWith(giftId, toId): من giftBox/المتجر، ولا من ورقة المقعد (toId) */
  function openGiftsWith(giftId, toId){
    if(!app.code){ try{ showToast(TT("giftNeedRoom", "ادخل إلى غرفة قبل إرسال هدية")); }catch(e){} return; }
    gQty = 1;
    if(giftId){
      var g = giftBy(giftId);
      if(g){ gPick = g.id; gTab = g.tab || "hot"; }
    }
    if(toId) gTo = toId;
    else if(gTo && !giftToSeats().some(function(p){ return p.id === gTo; })) gTo = null;
    paintGiftSheet();
    var s = $("giftSheet"); if(s) s.hidden = false;
  }
  function openGifts(){ openGiftsWith(null, null); }
  function closeGifts(){ var s = $("giftSheet"); if(s) s.hidden = true; }
  window.openGiftsWith = openGiftsWith;
  /* إعادة رسم الورقة ملي تبدل حالة الغرفة (ناس جداد فالميك…) */
  window.__gsRefresh = function(){
    var s = $("giftSheet");
    if(s && !s.hidden){ try{ paintGiftSheet(); }catch(e){} }
    var gs = $("gamesSheet");
    if(gs && !gs.hidden){ try{ refreshRoomHub(); }catch(e){} }
  };

  /* مركز الألعاب والإذاعات داخل الغرفة: 🎲 بحال أيقونة 🎁 الهدايا */
  var roomHubTab = "games";
  var RADIO_ICOS = { hit:"🎧", mars:"⚽", medina:"🏙️", mfm:"🎶", manarat:"🌙", plus:"🌊" };
  function rhSec(ico, title, sub){
    return '<div class="rhSec"><span class="rhSecIco" aria-hidden="true">' + ico + '</span><b>' + E(title) +
      '</b><span>' + E(sub) + '</span></div>';
  }
  function rhTile(cls, ico, name, sub, attrs, on){
    return '<button class="gamesItem' + (on ? " on" : "") + '" type="button" ' + attrs + '>' +
      '<span class="gi rhIco ' + cls + '" aria-hidden="true">' + ico + '</span>' +
      '<span class="gn">' + E(name) + '</span><span class="gc">' + E(sub || "") + '</span></button>';
  }
  function paintRoomRadios(body, hint){
    var radios = (typeof APP_RADIOS !== "undefined" && APP_RADIOS) ? APP_RADIOS : [];
    var cur = (typeof appRadio !== "undefined") ? appRadio.id : null;
    var h = rhSec("📻", "إذاعات مغربية", "شغّل وااستمع هنا في الغرفة");
    var curName = "";
    h += radios.map(function(r){
      var on = cur === r.id;
      if(on) curName = r.name;
      return '<button class="rhRadio' + (on ? " on" : "") + '" type="button" data-roomhub-radio="' + E(r.id) +
        '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<span class="rhIco rad" aria-hidden="true">' + (RADIO_ICOS[r.id] || "📻") + '</span>' +
        '<span class="rhRadioTx"><b>' + E(r.name) + '</b><span>' + E(TT(r.descKey, "")) + '</span></span>' +
        (on
          ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="rhRadioState">⏹ أوقف</span>'
          : '<span class="rhRadioState">▶ شغّل</span>') +
        '</button>';
    }).join("");
    if(cur) h += '<button class="rhStopAll" type="button" data-roomhub-radiostop="1">⏹ أوقف الإذاعة</button>';
    body.innerHTML = h;
    if(hint) hint.textContent = cur ? ("📻 " + curName + " تعمل الآن") : "اختر إذاعة";
  }
  function paintGamesSheet(){
    var body = $("gamesSheetGrid"); if(!body) return;
    var hint = $("gamesSheetHint");
    Array.prototype.forEach.call(document.querySelectorAll("#gamesSheet [data-roomhub-tab]"), function(b){
      b.classList.toggle("on", b.dataset.roomhubTab === roomHubTab);
    });
    if(roomHubTab === "radio"){ paintRoomRadios(body, hint); return; }
    var list = (typeof APP_GAMES !== "undefined" && APP_GAMES) ? APP_GAMES : [];
    var h = rhSec("👥", "ألعاب الغرفة", "مع الأصدقاء · أي واحد يستطيع يبدا");
    h += '<div class="rhGrid">' + list.map(function(g){
      return rhTile("grp", g.ico, TT(g.nameKey, GAME_AR[g.key] || g.key), TT(g.subKey, ""),
        'data-gamespick="' + E(g.key) + '"', app.selGame === g.key);
    }).join("") + '</div>';
    /* الألعاب الفردية: نفس الريجستري ديال solo-core */
    var soloIds = (window.BJSolo && BJSolo.ids) ? BJSolo.ids() : [];
    if(soloIds.length){
      h += rhSec("🎮", "ألعاب فردية", "وحدك هنا · دون انتظار");
      h += '<div class="rhGrid">' + soloIds.map(function(id){
        var m = BJSolo.meta ? BJSolo.meta(id) : null; if(!m) return "";
        var sub = m.desc || "";
        try{ if(BJSolo.best) sub = "🏆 " + BJSolo.best(id); }catch(e){}
        return rhTile("solo", m.ico, m.name, sub, 'data-roomhub-solo="' + E(id) + '"', false);
      }).join("") + '</div>';
    }
    /* الكازينو: نفس الريجستري ديال CasinoCore (نفس كوينز بهجاوي الموحدة) */
    if(window.CasinoCore && CasinoCore.list){
      var cs = CasinoCore.list();
      if(cs.length){
        h += rhSec("🎰", "كازينو بهجاوي", "نفس عملات بهجاوي");
        h += '<div class="rhGrid">' + cs.map(function(g){
          var nm = g.id, tg = "";
          try{ nm = CasinoCore.tr(g.name) || g.id; tg = CasinoCore.tr(g.tag || ""); }catch(e){}
          return rhTile("cas", g.art || g.ico || "🎲", nm, tg, 'data-roomhub-casino="' + E(g.id) + '"', false);
        }).join("") + '</div>';
      }
    }
    body.innerHTML = h;
    var g0 = list.filter(function(x){ return x.key === app.selGame; })[0];
    if(hint) hint.textContent = g0 ? (g0.ico + " " + TT(g0.nameKey, GAME_AR[g0.key] || g0.key)) : "اختر لعبة";
  }
  function refreshRoomHub(){
    var b = $("gamesSheetGrid"); if(!b) return;
    var st = b.scrollTop || 0;
    paintGamesSheet();
    b.scrollTop = st;
  }
  window.__roomHubRefresh = function(){
    var s = $("gamesSheet");
    if(s && !s.hidden){ try{ refreshRoomHub(); }catch(e){} }
  };
  function openGames(){
    if(!app.code){ try{ showToast("ادخل إلى غرفة قبل اللعب"); }catch(e){} return; }
    paintGamesSheet();
    var s = $("gamesSheet"); if(s) s.hidden = false;
    var b = $("gamesSheetGrid"); if(b) b.scrollTop = 0;
  }
  function closeGames(){ var s = $("gamesSheet"); if(s) s.hidden = true; }

  /* الكازينو داخل الغرفة: كاننقلو جذر الكازينو لطبقة خاصة وكنرجعوه بلاصتو،
     جلسة الغرفة (app.code) ما كتمسّش وpaint يبقى على الغرفة */
  var casinoHome = null;
  function openRoomCasino(id){
    if(!window.CasinoCore){ try{ showToast("الكازينو غير جاهز الآن"); }catch(e){} return; }
    var root = $("casinoRoot"), slot = $("roomCasinoSlot"), ov = $("roomCasinoOverlay");
    if(!root || !slot || !ov){ try{ showToast("الكازينو غير جاهز الآن"); }catch(e){} return; }
    if(!casinoHome) casinoHome = root.parentNode;
    if(root.parentNode !== slot) slot.appendChild(root);
    ov.hidden = false;
    document.body.classList.add("rcOpen");
    try{ CasinoCore.open(id); }catch(e){}
    try{ window.scrollTo(0, 0); ov.scrollTop = 0; }catch(e){}
  }
  function closeRoomCasino(){
    var ov = $("roomCasinoOverlay"), root = $("casinoRoot");
    try{ if(window.CasinoCore && CasinoCore.back) CasinoCore.back(); }catch(e){}
    if(root && casinoHome && root.parentNode !== casinoHome) casinoHome.appendChild(root);
    if(ov){ ov.hidden = true; ov.scrollTop = 0; }
    document.body.classList.remove("rcOpen");
    try{ if(typeof paint === "function") paint(); }catch(e){}
    try{ window.scrollTo(0, 0); }catch(e){}
  }
  window.openRoomCasino = openRoomCasino;
  window.closeRoomCasino = closeRoomCasino;

  /* ================= الربط ================= */
  document.addEventListener("click", function(ev){
    var tgt = ev.target.closest ? ev.target.closest("[data-country],[data-cat],[data-joincode],[data-create],[data-gtab],#gsGrid [data-gpick],#gsQty [data-gqty],#gsToList [data-gto],[data-gto],#gamesSheetGrid [data-gamespick],[data-roomhub-tab],[data-roomhub-solo],[data-roomhub-casino],[data-roomhub-radio],[data-roomhub-radiostop],#roomCasinoBack,#giftOpen,#giftClose,#gsSend,#gamesClose,#gamesSoloBtn,#chatToggle,#gameToggle,#navMic,#filterBtn") : null;
    if(!tgt) return;
    if(tgt.dataset.cat){ curCat = tgt.dataset.cat; paintCats(); refreshAll(); return; }
    if(tgt.dataset.country){ setCountry(tgt.dataset.country); return; }
    if(tgt.dataset.gtab){ gTab = tgt.dataset.gtab; paintGiftSheet(); return; }
    if(tgt.dataset.gto){ gTo = tgt.dataset.gto; paintGiftSheet(); return; }
    if(tgt.dataset.gqty){ gQty = Number(tgt.dataset.gqty) || 1; paintGiftSheet(); return; }
    if(tgt.id === "giftOpen"){ openGifts(); return; }
    if(tgt.id === "giftClose"){ closeGifts(); return; }
    if(tgt.id === "gsSend"){
      var gg = giftBy(gPick);
      if(gg && gTo && typeof sendGift === "function"){
        var __gp = sendGift(gPick, gTo, gQty);   /* الخصم يمر فمحفظة الخادم أو الكاش، مرة وحدة */
        Promise.resolve(__gp).then(function(ok){ if(ok !== false) closeGifts(); else paintGiftSheet(); });
      }else{
        paintGiftSheet();
      }
      return;
    }
    if(tgt.closest && tgt.closest("#gsGrid") && tgt.dataset.gpick){
      gPick = tgt.dataset.gpick; paintGiftSheet(); return;
    }
    if(tgt.id === "chatToggle"){
      var cc = $("chatCard"); if(cc){ cc.classList.toggle("collapsed"); if(!cc.classList.contains("collapsed")){ var cl=$("chatInput"); if(cl) cl.focus(); } }
      return;
    }
    if(tgt.id === "gameToggle"){ openGames(); return; }
    if(tgt.id === "gamesClose"){ closeGames(); return; }
    if(tgt.id === "gamesSoloBtn"){
      closeGames();
      var ob = $("openTabBtn"); if(ob) ob.click();
      var tb = $("tabBox"); if(tb) setTimeout(function(){ try{ tb.scrollIntoView({behavior:"smooth", block:"center"}); }catch(e){} }, 60);
      return;
    }
    if(tgt.dataset.roomhubTab){ roomHubTab = tgt.dataset.roomhubTab; paintGamesSheet(); return; }
    if(tgt.dataset.roomhubSolo){
      var sid2 = tgt.dataset.roomhubSolo;
      closeGames();
      if(window.BJSolo && BJSolo.open) BJSolo.open(sid2);
      return;
    }
    if(tgt.dataset.roomhubCasino){
      var cid2 = tgt.dataset.roomhubCasino;
      closeGames();
      openRoomCasino(cid2);
      return;
    }
    if(tgt.dataset.roomhubRadio){
      var rid2 = tgt.dataset.roomhubRadio;
      if(typeof appRadio !== "undefined" && appRadio.id === rid2){
        if(typeof radioStop === "function") radioStop();
      }else if(typeof radioPlay === "function"){ radioPlay(rid2); }
      paintGamesSheet();
      return;
    }
    if(tgt.dataset.roomhubRadiostop){
      if(typeof radioStop === "function") radioStop();
      paintGamesSheet();
      return;
    }
    if(tgt.id === "roomCasinoBack"){ closeRoomCasino(); return; }
    if(tgt.dataset.gamespick){
      app.selGame = tgt.dataset.gamespick;
      try{ if(typeof renderRoom === "function") renderRoom(); }catch(e){}
      paintGamesSheet(); closeGames();
      var gName = GAME_AR[app.selGame] || app.selGame;
      var hb2 = $("hostBox"); if(hb2){ hb2.classList.remove("collapsed"); try{ hb2.scrollIntoView({behavior:"smooth", block:"center"}); }catch(e){} }
      try{ showToast("ختارتي " + gName + "، اضغط ابدأ اللعبة"); }catch(e){}
      return;
    }
    if(tgt.id === "navMic"){
      if(app.code){ var mb = $("micBtn"); if(mb) mb.click(); return; }
      var cb = $("createBtn"); if(cb){ cb.click(); return; }
      return;
    }
    if(tgt.id === "filterBtn"){
      var f = $("homeSearch"); if(f) f.focus();
      return;
    }
    if(tgt.dataset.create){ var c2 = $("createBtn"); if(c2) c2.click(); return; }
    if(tgt.dataset.joincode){
      if(typeof app !== "undefined" && app.code){ try{ showToast("راك في الغرفة، خرج قبل"); }catch(e){} return; }
      var inp = $("codeInput"); if(inp){ inp.value = tgt.dataset.joincode; }
      var jb = $("joinBtn"); if(jb) jb.click();
      return;
    }
    if(tgt.closest && tgt.closest("#gsGrid")) return;
  }, true);

  document.addEventListener("input", function(ev){
    if(ev.target && ev.target.id === "homeSearch"){
      curQuery = ev.target.value || "";
      refreshAll();
    }
  });

  /* body.inroom باش نبدلو الشاشة كاملة */
  var wasRoomVisible = false;
  function syncRoomBody(){
    var v = $("vRoom");
    var inRoom = v && !v.hidden;
    var inR = !!inRoom || !!app.code;
    document.body.classList.toggle("inroom", inR);
    if(inRoom){
      if(!wasRoomVisible){
        /* دخول جديد إلى الغرفة: رجع التمرير للفوق باش يبانو المقاعد الفوقانين كاملين */
        try{ var ri = document.querySelector(".rwInner"); if(ri) ri.scrollTop = 0; }catch(e){}
        try{ window.scrollTo(0,0); }catch(e){}
      }
      paintRoomHead();
    }
    if(!inRoom) closeGames();
    wasRoomVisible = !!inRoom;
  }

  var seatedTried = 0;
  /* المضيف كيقعد فالمقعد الأول بوحدو مللي كيدخل الغرفة */
  function autoSeat(){
    if(!app.code || !app.isHost || !app.st) return;
    var st = app.st;
    if(typeof normSeats === "function") normSeats(st);
    /* إلا بان نفس الشخص فجوج ميكات من نسخة قديمة، نقي الحالة عند المضيف ونعمّمها */
    if(typeof dedupeSeats === "function"){
      try{ if(dedupeSeats(st) && typeof broadcastState === "function") broadcastState(); }catch(e){}
    }
    if(mySeatIdx() >= 0){ seatedTried = 99; return; }
    if(seatedTried > 4) return;
    var v = $("vRoom"); if(!v || v.hidden) return;
    seatedTried++;
    for(var i=0;i<14;i++){
      if(!st.seats[i] && !st.locked[i]){
        hostSeatSet(i, { id: app.peerId, name: app.nick || "?", mic:false, hand:false });
        break;
      }
    }
  }

  /* حلقة حياة: كل 2 ثانية كان اللوبي كيتحرك */
  function loop(){
    try{ autoSeat(); }catch(e){}
    try{ syncRoomBody(); }catch(e){}
    try{ paintStory(); paintPop(); paintFriends(); paintHomeHead(); }catch(e){}
    try{ if(!$("giftSheet").hidden) paintGiftSheet(); }catch(e){}
    try{ if(app.code) paintRoomHead(); }catch(e){}
  }

  /* القديم كان كيعمر الصفوف يدوياً؛ دابا CSS grid كيديرها وحدو */
  function padGifts(){ /* no-op متوافق */ }

  function boot(){
    try{ padGifts(); }catch(e){}
    refreshAll();
    if(typeof renderHomeRooms === "function"){ try{ renderHomeRooms(); }catch(e){} }
    if(typeof renderRoomsTab === "function"){ try{ renderRoomsTab(); }catch(e){} }
    syncRoomBody();
    setInterval(loop, 2000);

    var mo = new MutationObserver(function(){
      try{ syncRoomBody(); }catch(e){}
      try{ paintStory(); paintPop(); paintFriends(); paintHomeHead(); }catch(e){}
    });
    ["vRoom","vHome","vRooms"].forEach(function(id){
      var el = $(id); if(el) mo.observe(el, {attributes:true, attributeFilter:["hidden"]});
    });
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else setTimeout(boot, 0);

  /* للاختبار */
  S.__bjSocial = { refresh: refreshAll, cats: function(){ return curCat; }, country: function(){ return curCountry; }, setCountry: setCountry, countries: ARAB_COUNTRIES };
})();

/* رصيد المحفظة فالشريط العلوي: كيتقرا من coinsGet، وكيبدا 0 دون dash */
(function(){
  function paintWalletVal(){
    var el = document.getElementById("walletVal");
    if(!el) return;
    var v = (typeof coinsGet === "function") ? coinsGet() : null;
    var n = (v === null || v === undefined || isNaN(Number(v))) ? 0 : Number(v);
    var txt = String(n);
    if(el.textContent !== txt) el.textContent = txt;
  }
  window.paintWalletVal = paintWalletVal;
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", paintWalletVal);
  else paintWalletVal();
  setInterval(paintWalletVal, 1500);
})();
