"use strict";
/* =========================================================
   cp.js · قسم «أنا» (منظم) + فضاء CP (cp1230f، معاينة فقط)
   كل بيانات CP من RPCs الخادم cp_* عبر BahjawiServerWallet.rpc.
   حتى يفعّل ياسين database/cp-relationships-DRAFT1230F.sql
   بموافقة منفصلة، تظهر حالة صريحة وبلا أي بيانات وهمية.
   نقاط الهدايا يحسبها trigger الخادم على coin_ledger؛ هنا
   نسجل فقط الحضور المشترك cp_touch. الصوت/المحفظة ما يتبدلوش.
   ========================================================= */
(function(){
  var SQL_MISSING_MSG = "نظام CP جاهز في الواجهة والخادم، لكنه لم يُفعَّل بعد في الخادم (مسودة SQL للمراجعة — لم تُطبَّق). حتى يُفعّله ياسين بموافقته، لن تظهر أي بيانات وهمية هنا.";
  var THRESH = [0,100,300,600,1000,1500,2200,3000,4000,5500,7500,10000];
  var data = null, sqlMissing = false, busy = false, started = false;
  var lastTouch = {}, tickN = 0, lastHeadSig = "";

  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>\"]/g, function(c){ return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]; }); }
  function wallet(){ return window.BahjawiServerWallet || null; }
  function myUid(){ try{ var w = wallet(); return (w && w.userId && w.userId()) || ""; }catch(e){ return ""; } }
  function rpc(name, body){
    var w = wallet();
    if(!w || !w.rpc) return Promise.reject(new Error("wallet unavailable"));
    return w.rpc(name, body || {});
  }
  function isMissing(res){
    if(!res) return false;
    if(res.status === 404) return true;
    var m = String(res.error || "");
    return /cp_my_space|cp_send_request|cp_respond|cp_touch|cp_search|PGRST202|Could not find the function|function .* does not exist/i.test(m);
  }
  function cpLevel(points){
    var p = Math.max(0, Math.floor(Number(points) || 0)), lv = 1;
    for(var i = 0; i < THRESH.length; i++){ if(p >= THRESH[i]) lv = i + 1; }
    return lv;
  }
  function nextAt(points){
    var p = Math.max(0, Math.floor(Number(points) || 0));
    for(var i = 0; i < THRESH.length; i++){ if(p < THRESH[i]) return THRESH[i]; }
    return null;
  }
  function fmtDate(iso){
    if(!iso) return "—";
    var d = new Date(iso);
    if(isNaN(d.getTime())) return esc(String(iso));
    var p = function(n){ return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function setStatus(txt){ var n = $("cpSpaceStatus"); if(n) n.textContent = txt || ""; }
  function setMsg(txt){ var n = $("cpMsg"); if(n){ n.textContent = txt || ""; n.hidden = !txt; } }
  function achievements(r){
    var g = Number(r.gifts_exchanged) || 0, p = Number(r.points) || 0, ic = Number(r.interactions_count) || 0;
    return [
      { t: "بداية الارتباط", got: true },
      { t: "أول هدية متبادلة", got: g >= 1 },
      { t: "10 هدايا", got: g >= 10 },
      { t: "100 نقطة ألفة", got: p >= 100 },
      { t: "500 نقطة ألفة", got: p >= 500 },
      { t: "1000 نقطة ألفة", got: p >= 1000 },
      { t: "50 تفاعلاً", got: ic >= 50 },
      { t: "200 تفاعل", got: ic >= 200 }
    ];
  }
  function meVisible(){
    var v = $("vMe");
    return !!(v && !v.hidden && !document.hidden);
  }
  function clickTab(tab){
    var b = document.querySelector('[data-tab="' + tab + '"]');
    if(b) b.click();
  }
  function roomPlayers(){
    try{ if(typeof window.players === "function") return window.players() || []; }catch(e){}
    try{ return (window.app && app.st && app.st.players) || []; }catch(e){ return []; }
  }
  function inRoom(){ try{ return !!(window.app && app.code); }catch(e){ return false; } }

  /* ---------- رأس «أنا»: إيميل + صورة Google + مستوى محلي ---------- */
  function paintHeader(){
    var sig = "";
    try{
      var au = window.BHAuth && BHAuth.current && BHAuth.current();
      var u = (au && au.user) || {};
      sig += (u.email || "") + "|" + (u.avatar_url || "");
      var em = $("meEmail");
      if(em){
        if(u.email){
          em.textContent = "متصل · " + u.email;
          em.dir = "ltr";
        } else {
          em.textContent = "زائر — سجل الدخول من بطاقة الحساب فوق";
        }
      }
      var img = $("meAvatarImg"), av = $("meAv");
      var avUrl = (typeof u.avatar_url === "string" && /^https:\/\//i.test(u.avatar_url)) ? u.avatar_url : "";
      try{ var localAv = localStorage.getItem("bjmp.avatarLocal") || ""; if(/^data:image\//i.test(localAv)) avUrl = localAv; }catch(e){}
      if(img){
        if(avUrl && img.getAttribute("src") !== avUrl) img.src = avUrl;
        img.hidden = !avUrl;
        if(av) av.style.display = avUrl ? "none" : "";
      }
    }catch(e){}
    try{
      var pr = window.__BH_ME_PROFILE__ || null;
      sig += "|" + (pr ? (pr.level + ":" + pr.points) : "");
      var lc = $("meLevelChip");
      if(lc) lc.textContent = pr ? ("المستوى " + pr.level + " · " + pr.points + " نقطة") : "";
    }catch(e){}
    if(sig !== lastHeadSig){ lastHeadSig = sig; paintTasks(); }
  }

  /* ---------- المهام (مصادر حقيقية فقط) ---------- */
  function paintTasks(){
    var b = $("meTasksBody");
    if(!b) return;
    var pr = window.__BH_ME_PROFILE__ || null;
    var rels = (data && data.relationships) || [];
    var gifts = 0;
    rels.forEach(function(r){ gifts += Number(r.gifts_exchanged) || 0; });
    var h = "";
    h += '<a class="meRow" href="#meDailyCard"><span class="mi3" aria-hidden="true">🎁</span><span>المكافأة اليومية</span><span class="arr">‹</span></a>';
    h += '<div class="walletRow"><span aria-hidden="true">🏆</span><span>نقاط ومستوى الجهاز هذا</span><b style="margin-inline-start:auto">' +
      (pr ? (pr.points + " نقطة · مستوى " + pr.level) : "—") + '</b></div>';
    h += '<div class="walletRow"><span aria-hidden="true">💞</span><span>علاقات CP النشطة</span><b style="margin-inline-start:auto">' +
      (data ? String(rels.length) : "—") + '</b></div>';
    h += '<div class="walletRow"><span aria-hidden="true">🎀</span><span>هدايا متبادلة مع شركاء CP</span><b style="margin-inline-start:auto">' +
      (data ? String(gifts) : "—") + '</b></div>';
    h += '<p class="cpHint" style="margin:6px 0 0">المكافأة اليومية من محفظة الخادم، ونقاط المستوى محلية على جهازك، وأرقام CP من الخادم — بلا أي تقدم وهمي.</p>';
    b.innerHTML = h;
  }

  /* ---------- الحقيبة من سجل الهدايا المستلمة (آخر 20 عملية) ---------- */
  var bagBusy = false, bagLoadedOk = false;
  function loadBag(){
    var b = $("meBagBody");
    if(!b || bagBusy) return;
    var w = wallet();
    if(!w || !w.myLedger){ b.innerHTML = '<p class="cpHint">سجل العمليات غير متاح الآن.</p>'; return; }
    bagBusy = true;
    w.myLedger(20).then(function(res){
      bagBusy = false;
      if(!res || !res.ok){
        bagLoadedOk = false;
        b.innerHTML = '<p class="cpHint">الحقيبة تقرأ من آخر عمليات محفظة الخادم. فالوضع المحلي لا يوجد سجل مستلم بعد.</p>';
        return;
      }
      bagLoadedOk = true;
      var counts = {}, order = [];
      (res.rows || []).forEach(function(r){
        if(!r || r.kind !== "gift_receive") return;
        var m = /:gift:([^:]+):/.exec(String(r.ref || ""));
        var key = m ? m[1] : "gift";
        if(!counts[key]){ counts[key] = 0; order.push(key); }
        counts[key]++;
      });
      if(!order.length){
        b.innerHTML = '<p class="cpHint">لا توجد هدايا مستلمة في آخر 20 عملية. الهدايا في بهجاوي تأثيرات فورية في الغرفة، وليست مخزوناً يُحتفظ به.</p>';
        return;
      }
      var h = "";
      order.forEach(function(key){
        var g = null;
        try{
          (window.GIFT_CATALOG || []).forEach(function(x){ if(x.id === key) g = x; });
        }catch(e){}
        var label = key, ico = "🎁";
        try{
          if(g){ ico = g.ico || ico; if(typeof giftLabel === "function") label = giftLabel(g); }
        }catch(e){}
        h += '<div class="walletRow"><span aria-hidden="true">' + esc(ico) + '</span><span>' + esc(label) +
          '</span><b style="margin-inline-start:auto">×' + counts[key] + '</b></div>';
      });
      h += '<p class="cpHint" style="margin:6px 0 0">مشتقة من آخر 20 عملية في محفظة الخادم (هدايا مستلمة فقط).</p>';
      b.innerHTML = h;
    }).catch(function(){
      bagBusy = false;
      b.innerHTML = '<p class="cpHint">ما قدرتش نحمّل الحقيبة الآن.</p>';
    });
  }

  /* ---------- عرض فضاء CP ---------- */
  function relCard(r){
    var pts = Number(r.points) || 0, lv = Number(r.level) || cpLevel(pts);
    var nxt = nextAt(pts);
    var h = '<div class="cpRelCard"><div class="cpRelHead"><b>' + esc(r.partner_name || "عضو بهجاوي") + '</b>' +
      '<span class="cpLvl">💞 CP مستوى ' + lv + '</span></div>';
    h += '<p class="cpHint" style="margin:4px 0">نقاط الألفة: <b>' + pts + '</b>' +
      (nxt ? ' · تبقّى ' + (nxt - pts) + ' للمستوى ' + (lv + 1) : ' · أعلى مستوى') + '</p>';
    if(nxt){
      var prev = THRESH[lv - 1] || 0;
      var pct = Math.max(0, Math.min(100, Math.round((pts - prev) / Math.max(1, nxt - prev) * 100)));
      h += '<div class="cpBar"><i style="width:' + pct + '%"></i></div>';
    }
    h += '<p class="cpHint" style="margin:4px 0">منذ: ' + fmtDate(r.accepted_at || r.created_at) +
      ' · هدايا متبادلة: ' + (Number(r.gifts_exchanged) || 0) +
      ' · تفاعلات: ' + (Number(r.interactions_count) || 0) + '</p>';
    h += '<div class="cpAch">';
    achievements(r).forEach(function(a){
      h += '<span class="cpAchChip' + (a.got ? " got" : "") + '">' + (a.got ? "✓ " : "• ") + esc(a.t) + '</span>';
    });
    h += '</div><div class="cpBtnRow">' +
      '<button type="button" class="btn sm" data-cp-gift="' + esc(r.partner_id || "") + '">🎁 أهدِ شريكك</button>' +
      '<button type="button" class="btn sm ghost" data-cp-dissolve="' + esc(r.id || "") + '">فك الارتباط</button></div></div>';
    return h;
  }

  function renderSpace(){
    var b = $("cpSpaceBody");
    if(!b) return;
    if(sqlMissing){
      b.innerHTML = '<p class="cpHint">' + esc(SQL_MISSING_MSG) + '</p>';
      paintTasks();
      return;
    }
    if(!data){
      b.innerHTML = '<p class="cpHint">جارٍ تحميل العلاقات من الخادم…</p>';
      return;
    }
    var h = "";
    var rels = data.relationships || [], inc = data.incoming || [], out = data.outgoing || [];
    var hist = data.history || [], notifs = data.notifications || [];
    if(inc.length){
      h += '<div class="cpSec">طلبات واردة</div>';
      inc.forEach(function(r){
        h += '<div class="cpMiniRow"><span>طلب من <b>' + esc(r.partner_name || "عضو بهجاوي") + '</b> · ' + fmtDate(r.created_at) + '</span>' +
          '<span class="cpBtnRow"><button type="button" class="btn sm" data-cp-accept="' + esc(r.id || "") + '">قبول</button>' +
          '<button type="button" class="btn sm ghost" data-cp-decline="' + esc(r.id || "") + '">رفض</button></span></div>';
      });
    }
    if(out.length){
      h += '<div class="cpSec">طلبات صادرة</div>';
      out.forEach(function(r){
        h += '<div class="cpMiniRow"><span>بانتظار رد <b>' + esc(r.partner_name || "عضو بهجاوي") + '</b></span>' +
          '<button type="button" class="btn sm ghost" data-cp-cancel="' + esc(r.id || "") + '">إلغاء الطلب</button></div>';
      });
    }
    h += '<div class="cpSec">علاقاتي CP</div>';
    if(rels.length){
      rels.forEach(function(r){ h += relCard(r); });
    } else {
      h += '<p class="cpHint">لا توجد علاقة CP نشطة بعد. ابحث عن عضو بالاسم أسفله أو أرسل طلباً ممن معك في الغرفة.</p>';
    }
    /* معك في الغرفة الآن: زر طلب سريع (يحتاج walletUserId حقيقي) */
    var mine = myUid();
    var here = roomPlayers().filter(function(p){
      return p && p.walletUserId && p.walletUserId !== mine && p.id !== (window.app && app.peerId);
    });
    h += '<div class="cpSec">معك في الغرفة الآن</div>';
    if(inRoom() && here.length){
      here.forEach(function(p){
        h += '<div class="cpMiniRow"><span>' + esc(p.name || "?") + '</span>' +
          '<button type="button" class="btn sm ghost" data-cp-send="' + esc(p.walletUserId) + '">طلب CP</button></div>';
      });
    } else if(inRoom()){
      h += '<p class="cpHint">لا يوجد عضو آخر بمحفظة حقيقية في الغرفة الآن.</p>';
    } else {
      h += '<p class="cpHint">ادخل إلى غرفة ليظهر الأعضاء الذين يمكنك إرسال طلب CP إليهم مباشرة.</p>';
    }
    if(notifs.length){
      h += '<div class="cpSec">إشعارات CP</div>';
      notifs.forEach(function(n){
        h += '<div class="cpMiniRow' + (n.is_read ? "" : " unread") + '"><span>' + esc(n.body || "") +
          ' <i>' + fmtDate(n.created_at) + '</i></span></div>';
      });
      if(Number(data.unread) > 0){
        h += '<button type="button" class="btn sm ghost" data-cp-markread="1">تعليم الكل كمقروء</button>';
      }
    }
    if(hist.length){
      h += '<div class="cpSec">سجل العلاقات السابقة</div>';
      hist.forEach(function(r){
        var stTxt = { ended: "منتهية", declined: "مرفوضة", cancelled: "ملغاة" }[r.status] || r.status;
        h += '<div class="cpMiniRow"><span>' + esc(r.partner_name || "?") + ' · ' + esc(stTxt || "") +
          ' · ' + (Number(r.points) || 0) + ' نقطة · مستوى ' + (Number(r.level) || cpLevel(r.points)) +
          ' · ' + fmtDate(r.accepted_at || r.created_at) + '</span></div>';
      });
    }
    b.innerHTML = h;
    paintTasks();
  }

  function loadSpace(silent){
    if(busy) return Promise.resolve();
    if(!silent) setStatus("جارٍ تحميل فضاء CP من الخادم…");
    busy = true;
    return rpc("cp_my_space", {}).then(function(res){
      busy = false;
      if(!res.ok){
        if(isMissing(res)){
          sqlMissing = true;
          data = null;
          window.__BH_CP_PARTNERS__ = {};
          setStatus("");
          renderSpace();
          return;
        }
        setStatus("تعذّر تحميل فضاء CP: " + String(res.error || ("HTTP " + res.status)));
        return;
      }
      sqlMissing = false;
      data = (res.data && typeof res.data === "object") ? res.data : {};
      var map = {};
      (data.relationships || []).forEach(function(r){
        if(r.partner_id) map[r.partner_id] = { points: Number(r.points) || 0, level: Number(r.level) || cpLevel(r.points) };
      });
      window.__BH_CP_PARTNERS__ = map;
      var badge = $("cpMenuBadge");
      if(badge){
        var n = (data.relationships || []).length;
        badge.textContent = n ? String(n) : "";
        badge.hidden = !n;
      }
      var nb = $("cpNotifBadge");
      if(nb){
        var un = Number(data.unread) || 0;
        nb.textContent = un ? String(un) : "";
        nb.hidden = !un;
      }
      setStatus("");
      renderSpace();
    }).catch(function(e){
      busy = false;
      setStatus("تعذّر تحميل فضاء CP: " + String((e && e.message) || e));
    });
  }

  /* ---------- أفعال CP ---------- */
  function friendlyErr(res, fallback){
    if(!res) return fallback;
    if(isMissing(res)) return SQL_MISSING_MSG;
    var m = String(res.error || "");
    if(/already exists|duplicate|23505/i.test(m)) return "توجد علاقة أو طلب نشط بالفعل بين هذين العضوين.";
    if(/invalid partner|partner not found/i.test(m)) return "تعذر إرسال الطلب إلى هذا العضو.";
    if(/only the receiver|only the sender/i.test(m)) return "هاد الإجراء عند الطرف الآخر فقط.";
    if(/already handled/i.test(m)) return "هاد الطلب تعالج بالفعل.";
    if(/login required|no session/i.test(m)) return "سجّل الدخول أولاً للإكمال.";
    return m ? ("تعذّر: " + m) : fallback;
  }
  function doAction(promise, okMsg){
    return promise.then(function(res){
      if(res && res.ok){
        setMsg(okMsg);
        return loadSpace(true);
      }
      if(res && isMissing(res)){
        sqlMissing = true; data = null;
        window.__BH_CP_PARTNERS__ = {};
        renderSpace();
      }
      setMsg(friendlyErr(res, "تعذر تنفيذ الإجراء."));
    }).catch(function(e){
      setMsg("تعذر تنفيذ الإجراء: " + String((e && e.message) || e));
    });
  }
  function openShopTo(partnerUuid){
    var target = null;
    roomPlayers().forEach(function(p){ if(p.walletUserId === partnerUuid) target = p; });
    if(!inRoom() || !target){
      var hint = $("meShopHint");
      if(hint) hint.textContent = "تُرسَل الهدايا من داخل الغرفة. شريكك غير موجود في غرفتك الآن — ادخل الغرفة نفسها وستجده بين المقاعد.";
      if(inRoom()) clickTab("room"); else clickTab("rooms");
      return;
    }
    clickTab("room");
    setTimeout(function(){
      try{ if(typeof window.openGiftsWith === "function") window.openGiftsWith(null, target.id); }catch(e){}
    }, 90);
  }
  function onCpClick(ev){
    var t = ev.target;
    var el = t && t.closest ? t.closest("[data-cp-send],[data-cp-accept],[data-cp-decline],[data-cp-cancel],[data-cp-dissolve],[data-cp-gift],[data-cp-markread]") : null;
    if(!el) return;
    if(sqlMissing){ setMsg(SQL_MISSING_MSG); return; }
    if(el.hasAttribute("data-cp-gift")){ openShopTo(el.getAttribute("data-cp-gift")); return; }
    if(el.hasAttribute("data-cp-markread")){
      doAction(rpc("cp_mark_notifications_read", {}), "تم تعليم الإشعارات كمقروءة.");
      return;
    }
    if(el.hasAttribute("data-cp-send")){
      var to = el.getAttribute("data-cp-send");
      doAction(rpc("cp_send_request", { p_target_id: to }), "تم إرسال طلب CP. سيصل إشعار إلى الطرف الآخر في فضاء CP الخاص به.");
      return;
    }
    if(el.hasAttribute("data-cp-accept")){
      doAction(rpc("cp_respond_request", { p_relationship_id: el.getAttribute("data-cp-accept"), p_accept: true }), "قبلت الطلب. مبروك عليكما الارتباط!");
      return;
    }
    if(el.hasAttribute("data-cp-decline")){
      doAction(rpc("cp_respond_request", { p_relationship_id: el.getAttribute("data-cp-decline"), p_accept: false }), "رفضت الطلب.");
      return;
    }
    if(el.hasAttribute("data-cp-cancel")){
      doAction(rpc("cp_cancel_request", { p_relationship_id: el.getAttribute("data-cp-cancel") }), "تلغى الطلب.");
      return;
    }
    if(el.hasAttribute("data-cp-dissolve")){
      if(el.getAttribute("data-armed") !== "1"){
        el.setAttribute("data-armed", "1");
        el.textContent = "هل أنت متأكد؟ اضغط مرة أخرى لفك الارتباط";
        setTimeout(function(){ try{ el.removeAttribute("data-armed"); el.textContent = "فك الارتباط"; }catch(e){} }, 3500);
        return;
      }
      doAction(rpc("cp_dissolve", { p_relationship_id: el.getAttribute("data-cp-dissolve") }), "انتهى الارتباط. يبقى في السجل السابق بنقاطه.");
    }
  }
  function doSearch(){
    var inp = $("cpSearchInput"), out = $("cpSearchResults");
    if(!inp || !out) return;
    var q = String(inp.value || "").trim();
    if(q.length < 2){ out.innerHTML = '<p class="cpHint">اكتب حرفين على الأقل من اسم العضو.</p>'; return; }
    if(sqlMissing){ out.innerHTML = '<p class="cpHint">' + esc(SQL_MISSING_MSG) + '</p>'; return; }
    out.innerHTML = '<p class="cpHint">جارٍ البحث في الأعضاء…</p>';
    rpc("cp_search_profiles", { p_query: q }).then(function(res){
      if(!res.ok){
        if(isMissing(res)){ sqlMissing = true; data = null; window.__BH_CP_PARTNERS__ = {}; renderSpace(); }
        out.innerHTML = '<p class="cpHint">' + esc(friendlyErr(res, "تعذر البحث.")) + '</p>';
        return;
      }
      var d = res.data || {};
      var rows = Array.isArray(d) ? d : (d.results || []);
      if(!rows.length){
        out.innerHTML = '<p class="cpHint">لم نجد عضواً بهذا الاسم في بهجاوي.</p>';
        return;
      }
      var h = "";
      rows.forEach(function(r){
        h += '<div class="cpMiniRow"><span>' + esc(r.name || r.username || "?") + '</span>' +
          '<button type="button" class="btn sm ghost" data-cp-send="' + esc(r.id || "") + '">طلب CP</button></div>';
      });
      out.innerHTML = h;
    }).catch(function(e){
      out.innerHTML = '<p class="cpHint">تعذر البحث: ' + esc(String((e && e.message) || e)) + '</p>';
    });
  }

  /* ---------- الحضور المشترك: نقطة صغيرة كل دقيقة ---------- */
  function touchTogether(){
    if(!data || sqlMissing || !inRoom()) return;
    var rels = data.relationships || [];
    if(!rels.length) return;
    var present = {};
    roomPlayers().forEach(function(p){ if(p.walletUserId) present[p.walletUserId] = true; });
    try{
      ((app.st && app.st.seats) || []).forEach(function(s){ if(s && s.walletUserId) present[s.walletUserId] = true; });
    }catch(e){}
    var now = Date.now();
    rels.forEach(function(r){
      if(!r.partner_id || !present[r.partner_id]) return;
      if(lastTouch[r.partner_id] && now - lastTouch[r.partner_id] < 60000) return;
      lastTouch[r.partner_id] = now;
      rpc("cp_touch", { p_kind: "room_together", p_partner_id: r.partner_id, p_ref: String(app.code || "") }).catch(function(){});
    });
  }

  /* ---------- تهيئة ---------- */
  function init(){
    if(started) return;
    started = true;
    window.__BH_CP_PARTNERS__ = window.__BH_CP_PARTNERS__ || {};
    var card = $("cpSpaceCard");
    if(card) card.addEventListener("click", onCpClick);
    var sr = $("cpSearchResults");
    if(sr){
      sr.addEventListener("click", onCpClick);
    }
    var sb = $("cpSearchBtn");
    if(sb) sb.addEventListener("click", doSearch);
    var si = $("cpSearchInput");
    if(si) si.addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); doSearch(); } });
    var rb = $("cpRefreshBtn");
    if(rb) rb.addEventListener("click", function(){ setMsg(""); loadSpace(false); loadBag(); });
    var shop = $("meShopBtn");
    if(shop) shop.addEventListener("click", function(){
      if(inRoom()){
        clickTab("room");
        setTimeout(function(){ try{ if(typeof window.openGiftsWith === "function") window.openGiftsWith(null, null); }catch(e){} }, 90);
      } else {
        clickTab("rooms");
        var hint = $("meShopHint");
        if(hint) hint.textContent = "تُفتح الهدايا والألعاب من داخل الغرفة. ادخل غرفة ثم اضغط زر الهدايا في شريط الغرفة.";
      }
    });
    paintHeader();
    paintTasks();
    var w = wallet();
    if(w && w.ready && typeof w.ready.then === "function"){
      w.ready.then(function(){ loadSpace(true); loadBag(); }).catch(function(){ loadSpace(true); });
    } else {
      loadSpace(true); loadBag();
    }
    setInterval(function(){
      tickN++;
      paintHeader();
      touchTogether();
      if(!meVisible()) return;
      if(tickN % 4 === 0){ renderSpace(); if(!bagLoadedOk) loadBag(); }
      if(tickN % 10 === 0){ loadSpace(true); loadBag(); }
    }, 1500);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 1500); /* احتياط إلا تبدل DOM من بعد */
})();
