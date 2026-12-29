/* =============================================================
   v4.js — طبقة الواجهة الجديدة (تطبيق بحال Veeki):
   الرئيسية · الألعاب · المتجر · الأصدقاء · شريط الغرفة
   -------------------------------------------------------------
   القاعدة: ما كنبدلوش حتى دالة من المحرك، غير كنلبسو واجهة فوق
   الحالة الحقيقية. كل رقم يظهر هنا جا من lobbyAlive() ولا من
   players() — دون غرف مزيفة، دون بوتات، دون رصيد مخترع.
   ============================================================= */
(function(){
  "use strict";

  var PREVIEW_NOTE = "معاينة خاصة · ليس الموقع الحي";

  /* ---------- صفائح (bottom sheet) ---------- */
  function openSheet(title, html){
    var sh = $("infoSheet"), ttl = $("sheetTitle"), body = $("sheetBody");
    if(!sh || !body) return;
    if(ttl) ttl.textContent = title || "";
    body.innerHTML = html || "";
    sh.hidden = false;
  }
  function closeSheet(){
    var sh = $("infoSheet"); if(sh) sh.hidden = true;
  }
  (function bindSheet(){
    var sh = $("infoSheet"); if(!sh) return;
    sh.addEventListener("click", function(ev){
      if(ev.target === sh || (ev.target.closest && ev.target.closest("#sheetClose"))) closeSheet();
    });
    document.addEventListener("keydown", function(ev){ if(ev.key === "Escape") closeSheet(); });
  })();

  /* ---------- أضف التبويبات الجديدة (المتجر/الأصدقاء) ---------- */
  TABS = ["home","rooms","games","store","friends","radio","me"];
  VIEW_IDS.store = "vStore";
  VIEW_IDS.friends = "vFriends";

  /* =============== الرئيسية =============== */
  function pal(i){
    var P = [["#8d1f2a","#2a0d08"],["#7a3bb5","#251035"],["#a8641f","#2d1706"],
             ["#1f6b58","#08221b"],["#a52c54","#2b0a19"]];
    return P[i % P.length];
  }
  function liveCard(r, mine, idx){
    var c = pal(idx);
    var nm = r.name || t("roomsFree") || "غرفة";
    var gn = r.game ? t(GAME_NAME_KEY[r.game] || "pickGame") : "";
    var n = Number(r.n) || 1;
    return '<button class="liveCard" type="button" ' +
      (mine ? 'data-tab="rooms"' : 'data-joincode="' + esc(r.code) + '"') + ' ' +
      'style="--c1:' + c[0] + ';--c2:' + c[1] + '">' +
      '<span class="cover" aria-hidden="true"></span><span class="scrim" aria-hidden="true"></span>' +
      '<span class="lcTop">' +
        '<span class="liveBadge"><span class="d" aria-hidden="true"></span>' + (mine ? "غرفتك" : "LIVE") + '</span>' +
        '<span class="lcListeners">🎧 ' + n + '</span>' +
      '</span>' +
      '<span class="lcBody"><b>' + esc(nm) + '</b>' +
        '<span>' + esc(r.code) + (gn ? " · " + esc(gn) : "") + '</span></span>' +
      '<span class="lcFoot"><span class="lcJoin">' + (mine ? esc(t("resume") || "رجع") : esc(t("roomsJoin") || "ادخل")) + '</span>' +
        '<span class="lcMeta">' + n + ' ' + esc(t("roomsPlayers") || "لاعب") + '</span></span>' +
    '</button>';
  }
  function topRow(r, i){
    var nm = r.name || t("roomsFree") || "غرفة";
    var gn = r.game ? t(GAME_NAME_KEY[r.game] || "pickGame") : "";
    return '<div class="topRow">' +
      '<span class="topRank' + (i === 0 ? " r1" : "") + '">' + (i + 1) + '</span>' +
      '<span class="topBody"><b>' + esc(nm) + '</b>' +
        '<span>' + esc(r.code) + (gn ? " · " + esc(gn) : "") + '</span></span>' +
      '<button class="topJoin" type="button" data-joincode="' + esc(r.code) + '">' + esc(t("roomsJoin") || "ادخل") + '</button>' +
    '</div>';
  }

  var lastRail = null, lastTop = null;

  function v4Home(){
    var box = $("homeRooms"); if(!box) return;
    var alive = (typeof lobbyAlive === "function") ? lobbyAlive() : [];
    var mineOpen = !!(app.code && typeof lobbyHidden === "function" && !lobbyHidden());
    var mine = mineOpen ? { code: app.code, name: app.nick || "",
      n: (players ? players().filter(isOnline).length : 1) || 1, game: (app.st && app.st.game) || null } : null;

    var rail = alive;
    var h = "";
    if(mine) h += liveCard(mine, true, 0);
    rail.forEach(function(r, i){ h += liveCard(r, false, i + (mine ? 1 : 0)); });

    if(!h){
      h = '<div class="emptyLive"><b>لا يوجد أي غرفة مفعّلة الآن</b>' +
          '<p>هذا اللائحة اكتبّن غير الغرف الذي فاتحينها ناس بجد من أجهزتهم فهذا اللحظة. ' +
          'الغرفة تزول من اللائحة إلا ما تجدداتش 20 ثانية.</p>' +
          '<button class="btn primary" type="button" data-tab="rooms">أنشئ غرفة الآن</button></div>';
    }
    if(h !== lastRail){ box.innerHTML = h; lastRail = h; }

    /* أكثر الغرف نشاطاً: نفس الغرف الحقيقية، مرتبة بعدد اللاعبين */
    var top = rail.slice().sort(function(a, b){ return (Number(b.n) || 0) - (Number(a.n) || 0); }).slice(0, 5);
    var tb = $("homeTop");
    if(tb){
      var t2 = top.length
        ? top.map(topRow).join("")
        : '<div class="emptyLive"><b>لا يوجد أي غرفة</b><p>الترتيب كيتعمّر عندما تفتح غرف حقيقية.</p></div>';
      if(t2 !== lastTop){ tb.innerHTML = t2; lastTop = t2; }
    }

    /* الأعداد */
    var count = alive.length + (mine ? 1 : 0);
    ["ctaRoomsCount", "homeRoomsCount", "roomsLiveCount"].forEach(function(id){
      var e = $(id); if(e) e.textContent = String(count);
    });
    var ga = $("ctaGamesCount"); if(ga) ga.textContent = "7+";
    var dot = $("homeRoomsDot"); if(dot) dot.className = "dot " + (count ? "live" : "");
    var dot2 = $("roomsDot"); if(dot2) dot2.className = "dot " + (count ? "live" : "");

    /* ترحيب + محفظة (بصدق) */
    var hi = $("homeHello");
    if(hi) hi.textContent = app.nick ? ("أهلا " + app.nick) : "مرحباً، ما اسمك؟";
    var sub = $("homeSub");
    if(sub) sub.textContent = count
      ? (count + " غرفة مفعّلة الآن · ألعاب مع ناس حقيقيين")
      : "غرف صوتية · ألعاب · ناس مراكش";
    var coins = (typeof coinsGet === "function") ? coinsGet() : null;
    var pill = $("walletVal"), pw = $("walletPill"), chip = $("homeCoinsChip");
    if(pill && pw){
      pill.textContent = "تجريبي " + coins;
      pw.classList.add("off");
      pw.title = "عملات تجريبية محلية، ليس نقود حقيقية";
    }
    if(chip){
      chip.innerHTML = '<span>🪙</span><b>تجريبي</b>';
      chip.title = "عملات تجريبية محلية";
    }
  }

  /* =============== المتجر =============== */
  function v4Store(){
    var box = $("storeGifts"); if(!box) return;
    if(box.dataset.done === "1") return;
    var list = (typeof GIFT_CATALOG !== "undefined" && Array.isArray(GIFT_CATALOG)) ? GIFT_CATALOG
             : ((typeof GIFTS !== "undefined" && Array.isArray(GIFTS)) ? GIFTS : []);
    var h = "";
    list.forEach(function(g){
      /* نفس المصدر ديال الاسم/الثمن/الأيقونة بحال ورقة الهدايا و giftBox */
      var nm = (typeof giftLabel === "function") ? giftLabel(g)
             : (((typeof t === "function" && t(g.key)) || g.lb || g.id));
      var tier = g.tier || "s";
      h += '<button class="giftTile tier-' + tier + '" type="button" data-gift="' + esc(g.id) + '">' +
        '<span class="gi" aria-hidden="true">' + ((typeof giftMediaHtml === "function") ? giftMediaHtml(g) : g.ico) + '</span>' +
        '<b>' + esc(nm) + '</b>' +
        '<span class="price">' + g.cost + ' عملات تجريبية</span>' +
        '<span class="state">تظهر متحركة في الغرفة · الشراء الحقيقي ليس متوفر</span>' +
      '</button>';
    });
    if(!h) h = '<p class="hint">لا يوجد أي هدية معروضة.</p>';
    box.innerHTML = h;
    box.dataset.done = "1";
  }

  /* =============== الأصدقاء =============== */
  function v4Friends(){
    var box = $("friendsLive"); if(!box) return;
    var cnt = $("friendsLiveCount");
    var here = [];
    if(app.code && typeof players === "function"){
      here = players().filter(function(p){ return p.id !== app.peerId && isOnline(p); });
    }
    if(cnt) cnt.textContent = String(here.length);
    if(!here.length){
      box.innerHTML = '<div class="emptyLive"><b>لا يوجد أي واحد معاك الآن</b>' +
        '<p>الأصدقاء والمتابعين يحتاجون حسابات مسجلة فقاعدة البيانات. ' +
        'الآن كنعرضو غير الناس الذي معاك فنفس الغرفة بجد.</p></div>';
      return;
    }
    box.innerHTML = here.map(function(p){
      var seated = (typeof seatedIds === "function") && seatedIds().indexOf(p.id) !== -1;
      return '<div class="fRow"><span class="fAv" aria-hidden="true">' +
        esc((p.name || "?").trim().charAt(0).toUpperCase()) + '</span>' +
        '<span class="fBody"><b>' + esc(p.name || "?") + '</b>' +
        '<span>' + (seated ? "في الميكروفون" : "يستمع") + ' · فنفس الغرفة</span></span>' +
        '<span class="fTag">الآن</span></div>';
    }).join("");
  }

  /* =============== الألعاب =============== */
  /* كل بطاقة إما لعبة حقيقية كتخدم دابا، ولا مكتوب عليها «ماشي متوفر».
     لا يوجد أي زر ينشئ شي حاجة غير الذي مكتوب عليه. */
  var GAME_CARDS = [
    { k:"quiz", pack:"who",    nm:"من أنا؟",      sub:"كويز بالدارجة · حزمة «من أنا»", ico:"🕵️", bg:["#7b3fe4","#3b1b78"], tag:"تلعب" },
    { k:"sp",                  nm:"أسرع ضغطة",      sub:"من كيضغط قبل · نقط",           ico:"⚡", bg:["#e8862c","#8c3d0c"], tag:"تلعب" },
    { k:"quiz", pack:"proverb",nm:"كمل المثل",      sub:"أمثال مغربية ناقصة",              ico:"📜", bg:["#1f7a63","#0a2e25"], tag:"تلعب" },
    { k:"quiz", pack:"iq",     nm:"تحدي الذكاء",    sub:"حساب ومنطق سريع",                 ico:"🧠", bg:["#2b6fb5","#0d2c4d"], tag:"تلعب" },
    { k:"ludo",                nm:"لودو",           sub:"2-4 لاعبين · زهر ونقط",           ico:"🎲", bg:["#c8323e","#5e1119"], tag:"تلعب" },
    { k:"xo",                  nm:"XO",             sub:"3 فـ3 · دور بدور",                ico:"⭕", bg:["#8a5cd6","#33196b"], tag:"تلعب" },
    { k:"draw",                nm:"ارسم وخمّن",     sub:"لوحة مشتركة · تخمين",             ico:"🎨", bg:["#e0559a","#65103d"], tag:"تلعب" },
    { k:"dom",                 nm:"دومينو",         sub:"2-4 لاعبين · طابلة",              ico:"🁫", bg:["#3f8f5e","#10301f"], tag:"تلعب" },
    { k:"hc",                  nm:"الورقة الراجحة",  sub:"أعلى ورقة تأخذ الدورة",          ico:"🃏", bg:["#a8902a","#3d3008"], tag:"تلعب" },
    { k:"duel",                nm:"مبارزة",         sub:"تحتاج محرك خاص · ما تبناتش",      ico:"🤺", bg:["#4a4a55","#1a1a20"], tag:"ليس متوفر", off:1 },
    { k:"contest",             nm:"مسابقة بين الغرف",sub:"تحتاج خادم كيجمع نقط الغرف",     ico:"🏆", bg:["#4a4a55","#1a1a20"], tag:"ليس متوفر", off:1 }
  ];

  function v4Games(){
    var box = $("gamesList"); if(!box) return;
    if(box.dataset.done === "1") return;
    var h = GAME_CARDS.map(function(g){
      var inner = '<span class="gIco" aria-hidden="true">' + g.ico + '</span>' +
        '<span class="gNm">' + esc(g.nm) + '</span>' +
        '<span class="gSub">' + esc(g.sub) + '</span>' +
        '<span class="gTag">' + esc(g.tag) + '</span>';
      var style = 'background:linear-gradient(155deg,' + g.bg[0] + ',' + g.bg[1] + ')';
      if(g.off){
        return '<div class="gCard" style="' + style + ';opacity:.55">' + inner + '</div>';
      }
      return '<button class="gCard" type="button" style="' + style + '" ' +
        'data-v4game="' + g.k + '" data-v4pack="' + (g.pack || "") + '">' + inner + '</button>';
    }).join("");
    box.innerHTML = h;
    box.dataset.done = "1";
  }

  /* ضغطة على بطاقة لعبة: كنفتحو غرفة حقيقية على اللعبة ديك */
  document.addEventListener("click", function(ev){
    var el = ev.target.closest ? ev.target.closest("[data-v4game]") : null;
    if(!el) return;
    var k = el.dataset.v4game, pack = el.dataset.v4pack || "";
    if(k === "duel" || k === "contest"){ showToast("هذا اللعبة ما تبناتش بعد"); return; }
    if(typeof setQuizPack === "function") setQuizPack(pack || "general");
    if(typeof doCreateRoom !== "function"){ showToast("ما قدرتش نفتح الغرفة"); return; }
    doCreateRoom(k);
  });

  /* =============== شريط الغرفة =============== */
  function buildRoomBar(){
    var vRoom = $("vRoom"); if(!vRoom || $("roomBar")) return;
    var bar = document.createElement("div");
    bar.className = "roomBar"; bar.id = "roomBar"; bar.hidden = true;
    bar.innerHTML =
      '<button class="rbBtn" type="button" id="rbMic">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>' +
        '<span id="rbMicTxt">ميك</span><span class="st" id="rbMicSt"></span></button>' +
      '<button class="rbBtn" type="button" id="rbInvite">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>' +
        '<span>دعوة</span><span class="st">كود</span></button>' +
      '<button class="rbBtn" type="button" id="rbGift">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 10h16v10H4zM4 10l2-4h12l2 4M12 6v14"/></svg>' +
        '<span>هدية</span><span class="st">تجريبي</span></button>' +
      '<button class="rbBtn" type="button" id="rbManage">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></svg>' +
        '<span>إدارة</span><span class="st" id="rbMgSt"></span></button>';
    document.body.appendChild(bar);

    $("rbMic").addEventListener("click", function(){
      var b = $("micBtn");
      if(b) b.click(); else showToast("الميكروفون ليس متوفر الآن");
    });
    $("rbInvite").addEventListener("click", function(){
      var b = $("shareBtn") || $("copyBtn");
      if(b) b.click(); else showToast("ما موجود كود الآن");
    });
    $("rbGift").addEventListener("click", function(){
      var gb = $("giftBox");
      if(gb && !gb.hidden){
        try{ gb.scrollIntoView({ behavior:"smooth", block:"center" }); }catch(e){}
      }else{
        showToast("الهدايا كتفتح وسط غرفة فيها لاعبين");
      }
    });
    $("rbManage").addEventListener("click", function(){
      if(!app.code){ showToast("ادخل إلى غرفة أولاً"); return; }
      if(app.isHost){
        var sg = $("seatGrid");
        if(sg){ try{ sg.scrollIntoView({ behavior:"smooth", block:"center" }); }catch(e){} }
        showToast("أنت المضيف: اضغط على مقعد لإغلاقه أو فتحه");
      }else{
        openSheet("الإدارة", "<p>تبقى الإدارة عند <b>المضيف</b> فقط في هذه النسخة: " +
          "هو الذي يغلق المقاعد ويفتحها ويبدأ الألعاب.</p>" +
          "<p>صلاحيات المشرفين (kick / mute لغيره) <b>غير متوفرة</b> الآن: " +
          "تحتاج إلى جدول أدوار في قاعدة البيانات وRLS مجرَّب قبل أن تُعرَض.</p>");
      }
    });
  }

  function updateRoomBar(){
    var bar = $("roomBar"); if(!bar) return;
    var inRoom = app.screen === "room" && !!app.code;
    bar.hidden = !inRoom;
    if(!inRoom) return;

    /* كتم/فتح الميك: كنقراو الحالة الحقيقية د seat */
    var idx = (typeof mySeatIdx === "function") ? mySeatIdx() : -1;
    var seat = (idx >= 0 && app.st && app.st.seats) ? app.st.seats[idx] : null;
    var onMic = !!(seat && seat.mic);
    var micB = $("rbMic");
    if(micB){
      micB.classList.toggle("on", onMic);
      micB.classList.toggle("off", !seat);
    }
    var mt = $("rbMicTxt"), ms = $("rbMicSt");
    if(mt) mt.textContent = onMic ? "مكتوم؟" : "ميك";
    if(ms) ms.textContent = seat ? (onMic ? "يعمل" : "مسدود") : "دون مقعد";

    var mg = $("rbMgSt");
    if(mg) mg.textContent = app.isHost ? "مضيف" : "قراءة";
  }

  /* =============== أزرار الفوق =============== */
  (function bindTop(){
    var bell = $("bellBtn");
    if(bell) bell.addEventListener("click", function(){
      bellShow();
    });
    var wp = $("walletPill");
    if(wp) wp.addEventListener("click", function(){
      openSheet("المحفظة والعملات",
        '<p><b>لا يوجد أي رصيد حقيقي معروض هنا.</b></p>' +
        '<p>العملات التي تراها في هذه المعاينة تجريبية ومحلية على الجهاز (' +
        ((typeof coinsGet === "function") ? coinsGet() : 0) + ' عملات تجريبية)، ' +
        'تُستعمل فقط لتجربة الهدايا المتحركة في الغرفة.</p>' +
        '<p>المحفظة الحقيقية تحتاج: جدول <code>wallets</code> + RLS مجرب + بوابة دفع + سجل معاملات. ' +
        'كل هذا لم يُطبَّق ولم يُنشر حتى يوافق ياسين.</p>' +
        '<p style="opacity:.6">' + PREVIEW_NOTE + '</p>');
    });
    var brand = $("brandHome");
    if(brand) brand.addEventListener("click", function(ev){
      ev.preventDefault();
      if(app.code){ showToast("أنت في غرفة الآن"); return; }
      goTab("home");
    });
    var chip = $("homeCoinsChip");
    if(chip) chip.addEventListener("click", function(){ if(wp) wp.click(); });
  })();

  function bellShow(){
    var html = "";
    if(app.code && app.st){
      var ev2 = [];
      (app.chat || []).slice(-5).forEach(function(m){
        if(m && m.name) ev2.push('<li><b>' + esc(m.name) + '</b>: ' + esc(String(m.text || "").slice(0, 60)) + '</li>');
      });
      html += '<h4>آخر أحداث الغرفة</h4>' +
        (ev2.length ? '<ul>' + ev2.join("") + '</ul>'
                    : '<p>لا يوجد أي حدث الآن فهذا الغرفة.</p>');
    }else{
      html += '<p>لا يوجد أي إشعار: لست في أي غرفة الآن.</p>';
    }
    html += '<h4>الإشعارات</h4>' +
      '<p>الإشعارات الحقيقية (push على الهاتف) <b>غير متوفرة</b> في هذه المعاينة. ' +
      'الذي ترى فوق غير أحداث حقيقية من الجلسة الحالية.</p>' +
      '<p style="opacity:.6">' + PREVIEW_NOTE + '</p>';
    openSheet("الإشعارات", html);
  }

  /* ---------- لَف paint ---------- */
  var _paint = paint;
  paint = function(){
    _paint.apply(null, arguments);
    var sc = app.screen;
    if(sc === "store") v4Store();
    if(sc === "friends") v4Friends();
    if(sc === "games") v4Games();
    if(sc === "room" || sc === "game" || app.code) v4HomeSafe();
    updateRoomBar();
  };
  function v4HomeSafe(){ try{ v4Home(); }catch(e){} }

  /* ---------- بدّل renderHomeRooms بواجهة v4 ---------- */
  renderHomeRooms = v4Home;

  /* ---------- الإقلاع ---------- */
  buildRoomBar();
  try{
    paint();
  }catch(e){
    try{ console.error("[v4] paint", e); }catch(_e){}
  }
  /* تحديث دوري خفيف: الحالة الحقيقية كتبدل من الشبكة */
  setInterval(function(){
    try{
      if(app.screen === "home" || app.screen === "rooms") v4Home();
      updateRoomBar();
    }catch(e){}
  }, 2000);

  /* أول رسم بعد ما يجيب اللوبي الغرف */
  setTimeout(function(){ try{ paint(); }catch(e){} }, 700);
})();
