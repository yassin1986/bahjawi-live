"use strict";
/* =============================================================
   BAHJAWI SERVER WALLET · محفظة الخادم (Supabase)
   -------------------------------------------------------------
   · الرصيد الحقيقي كيعيش فالخادم (profiles.coins + coin_ledger).
     bh_coins_v1 فالمتصفح ولى غير كاش للعرض، كيتزامن من الخادم.
   · تسجيل الدخول: مجهول (anonymous) كيفما قرر ياسين، بلا تغيير.
   · إلا كانت دوال الخادم ما مفعّلاش بعد (الـSQL ما تلصقش)، كنرجعو
     للوضع المحلي بوضوح: الباج كيبان «وضع محلي تجريبي» وما كنقولو
     حتى شي حاجة على الحماية بالخادم.
   · الهدايا والكازينو (العجلة/السلوت/الروليت/النرد) والمكافأة
     اليومية كيدوزو بالـRPC. بلاك جاك وبينغو كيبقاو محليين فهاد
     المرحلة (مكتوبين بوضوح فالواجهة).
   · Phase 1: فشل casino_play ما كيرجعش صامتاً للعب المحلي — كيرجع
     {error} والألعاب كتوقف برسالة واضحة بلا خصم. Idempotency دابا
     فالواجهة (مفتاح ثابت لكل إيماءة + منع التكرار فالجلسة)، والمفتاح
     الخادمي p_idempotency_key فـ database/phase1-wallet-security-v3.sql (DRAFT محلي، كيتنشر غير مورا تطبيق الـSQL بموافقة ياسين)
     حتى يتطبق بموافقة ياسين. سجل my_ledger مربوط بواجهة المحفظة.
   ============================================================= */
(function(){
  var LS_SESSION = "bh_sb_session_v1";
  var COIN_KEY = "bh_coins_v1";
  var CACHE_OWNER_KEY = "bh_coins_owner_v1";
  var EARNINGS_KEY = "bh_earnings_v1";
  var REWARDS = [10, 15, 20, 25, 30, 40, 100];
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  var state = {
    mode: "pending",          /* pending | server | local */
    userId: null,
    balance: null,
    earnings: null,           /* أرباح الهدايا المستلمة (منفصلة) أو null إلا الخادم القديم */
    streak: 0,
    lastDailyDate: null,
    profile: null,
    ready: null,
    lastError: "",
    lastSyncOk: false,
    balanceAt: 0
  };

  function sbUrl(){
    var u = "";
    try{ u = window.SB_URL || (typeof SB_URL !== "undefined" ? SB_URL : ""); }catch(e){}
    return u ? String(u).replace(/\/+$/, "") : "";
  }
  function sbKey(){
    var k = "";
    try{ k = window.SB_KEY || (typeof SB_KEY !== "undefined" ? SB_KEY : ""); }catch(e){}
    return k || "";
  }
  function isUuid(x){ return typeof x === "string" && UUID_RE.test(x); }
  function nextRewardFor(streak){
    var s = Math.max(0, Math.floor(Number(streak) || 0));
    return REWARDS[s % 7];
  }
  /* جلسة الدخول بالإيميل ديال auth.js (الموقع الحي): إلا كانت مسجلة،
     محفظة الخادم كتخدم بيها هي (نفس auth.uid) باش الرصيد يتبع الحساب
     بين الأجهزة. بلا دخول بالإيميل، كنرجعو لجلسة المحفظة ديالنا
     (bh_sb_session_v1: مجهولة كيفما كان فـ Phase 2). */
  var LS_EMAIL_SESSION = "bj_auth_session_v1";
  function emailSession(){
    try{
      var s = JSON.parse(localStorage.getItem(LS_EMAIL_SESSION) || "null");
      if(s && s.access_token && s.user && s.user.id){
        var exp = Number(s.expires_at) || 0;
        if(exp > 1e12) exp = Math.floor(exp / 1000); /* auth.js كيحفظ ms */
        return { access_token: s.access_token, refresh_token: s.refresh_token || null,
          expires_at: exp, _email: true,
          user: { id: s.user.id, email: s.user.email || null, is_anonymous: false } };
      }
    }catch(e){}
    return null;
  }
  function storedSession(){
    var em = emailSession();
    if(em) return em;
    try{
      var s = JSON.parse(localStorage.getItem(LS_SESSION) || "null");
      if(s && s.access_token && s.user && s.user.id) return s;
    }catch(e){}
    return null;
  }
  function saveSession(s){
    try{
      if(s && s._email){
        localStorage.setItem(LS_EMAIL_SESSION, JSON.stringify({
          access_token: s.access_token, refresh_token: s.refresh_token || "",
          token_type: "bearer", expires_at: (Number(s.expires_at) || 0) * 1000,
          user: { id: s.user.id, email: (s.user.email || ""), last_sign_in_at: "", email_confirmed: true }
        }));
      }else{
        localStorage.setItem(LS_SESSION, JSON.stringify(s));
      }
    }catch(e){}
    if(s && s.user && s.user.id) state.userId = s.user.id;
  }
  function sessionFrom(data){
    if(!data || typeof data !== "object") return null;
    var src = data.session && typeof data.session === "object" ? data.session : data;
    var user = src.user || data.user || null;
    var tok = src.access_token || data.access_token || null;
    if(!tok || !user || !user.id) return null;
    var exp = Number(src.expires_in || data.expires_in || 3600) || 3600;
    return {
      access_token: tok,
      refresh_token: src.refresh_token || data.refresh_token || null,
      expires_at: Math.floor(Date.now() / 1000) + exp,
      user: {
        id: user.id,
        email: user.email || null,
        is_anonymous: user.is_anonymous === true
      }
    };
  }

  function clearDisplayCache(){
    state.balance = null;
    state.earnings = null;
    state.balanceAt = 0;
    try{ localStorage.removeItem(COIN_KEY); }catch(e){}
    try{ localStorage.removeItem(CACHE_OWNER_KEY); }catch(e){}
    try{ localStorage.removeItem(EARNINGS_KEY); }catch(e){}
  }
  function earningsOf(d){
    if(!d || typeof d !== "object") return null;
    var v = (d.earnings_coins != null ? d.earnings_coins
      : (d.earnings_balance != null ? d.earnings_balance
      : (d.earnings != null ? d.earnings : null)));
    return v == null ? null : Math.max(0, Math.floor(Number(v) || 0));
  }
  function setEarnings(n){
    if(n == null){ state.earnings = null; try{ localStorage.removeItem(EARNINGS_KEY); }catch(e){} return null; }
    n = Math.max(0, Math.floor(Number(n) || 0));
    state.earnings = n;
    try{ localStorage.setItem(EARNINGS_KEY, String(n)); }catch(e){}
    return n;
  }
  function cacheOwnerMismatch(uid){
    if(!uid) return false;
    try{
      var owner = localStorage.getItem(CACHE_OWNER_KEY);
      return !!owner && owner !== uid;
    }catch(e){ return false; }
  }
  function setCache(n){
    n = Math.max(0, Math.floor(Number(n) || 0));
    state.balance = n;
    state.balanceAt = Date.now();
    state.lastSyncOk = true;
    try{ localStorage.setItem(COIN_KEY, String(n)); }catch(e){}
    try{ if(state.userId) localStorage.setItem(CACHE_OWNER_KEY, String(state.userId)); }catch(e){}
    notify();
    return n;
  }
  function notify(){
    try{ if(window.BHAdmin && BHAdmin.refreshServerRole) BHAdmin.refreshServerRole(); }catch(e){}
    try{ if(typeof window.paintWalletVal === "function") window.paintWalletVal(); }catch(e){}
    try{ if(typeof window.CasinoCoreRefreshBal === "function") window.CasinoCoreRefreshBal(); }catch(e){}
    paintBadge();
    updateDailyUi();
  }

  function reqJSON(method, path, body, token, extraHeaders){
    var headers = {
      "apikey": sbKey(),
      "Authorization": "Bearer " + (token || sbKey()),
      "Accept": "application/json"
    };
    if(body != null) headers["Content-Type"] = "application/json";
    if(extraHeaders){ for(var k in extraHeaders) headers[k] = extraHeaders[k]; }
    return fetch(sbUrl() + path, {
      method: method,
      headers: headers,
      body: body != null ? JSON.stringify(body) : undefined
    }).then(function(res){
      return res.text().then(function(txt){
        var data = null;
        try{ data = txt ? JSON.parse(txt) : null; }catch(e){ data = null; }
        return { status: res.status, ok: res.ok, data: data };
      });
    });
  }

  function ensureSession(forceRefresh){
    var s = storedSession();
    var now = Math.floor(Date.now() / 1000);
    if(s && !forceRefresh && s.expires_at && s.expires_at > now + 60){
      state.userId = s.user.id;
      return Promise.resolve(s);
    }
    if(s && s.refresh_token){
      return reqJSON("POST", "/auth/v1/token?grant_type=refresh_token",
        { refresh_token: s.refresh_token }, null).then(function(r){
          var ns = r.ok ? sessionFrom(r.data) : null;
          if(ns){
            if(s._email){ ns._email = true; if(!ns.user.email && s.user.email) ns.user.email = s.user.email; }
            saveSession(ns); return ns;
          }
          if(s._email) throw new Error("email_refresh_failed");
          return signupFresh();
        });
    }
    if(s && s._email) return Promise.reject(new Error("email_session_unusable"));
    return signupFresh();
  }
  function signupFresh(){
    /* نفس تدفق التسجيل المجهول اللي خدام فالإنتاج حاليا */
    return reqJSON("POST", "/auth/v1/signup", {}, null).then(function(r){
      var ns = r.ok ? sessionFrom(r.data) : null;
      if(!ns) throw new Error("signup failed " + r.status);
      saveSession(ns);
      return ns;
    });
  }
  function authed(method, path, body, extraHeaders, retried){
    var s = storedSession();
    if(!s) return Promise.reject(new Error("no session"));
    return reqJSON(method, path, body, s.access_token, extraHeaders).then(function(r){
      if(r.status === 401 && !retried){
        return ensureSession(true).then(function(ns){
          return reqJSON(method, path, body, ns.access_token, extraHeaders);
        });
      }
      return r;
    });
  }

  function uniqueUsername(){
    return "bh_" + String(state.userId || "anon").slice(0, 8) + "_" +
      Math.random().toString(36).slice(2, 6);
  }
  function insertProfile(preferred){
    var tries = 0;
    var pref = (typeof preferred === "string") ? preferred.replace(/[^A-Za-z0-9_\-\.]/g, "").slice(0, 24) : "";
    function attempt(){
      tries++;
      return authed("POST", "/rest/v1/profiles",
        { id: state.userId, username: (tries === 1 && pref) ? pref : uniqueUsername() },
        { "Prefer": "return=representation" }).then(function(r){
        if(r.ok && Array.isArray(r.data) && r.data.length) return r.data[0];
        if(r.status === 409 && tries < 3) return attempt();
        if(r.ok && Array.isArray(r.data) && r.data.length) state.profile = r.data[0];
        return state.profile;
      });
    }
    return attempt();
  }

  function ensureProfile(preferred){
    var uid = state.userId;
    var full = "/rest/v1/profiles?select=id,username,coins,daily_streak,daily_last_date,last_daily_bonus&id=eq." + encodeURIComponent(uid);
    return authed("GET", full, null).then(function(r){
      if(r.ok && Array.isArray(r.data)){
        if(r.data.length){ state.profile = r.data[0]; return state.profile; }
        return insertProfile(preferred);
      }
      /* قبل تطبيق الـSQL: أعمدة اليومية ما كاينينش، كنقراو الأساسي برك */
      var basic = "/rest/v1/profiles?select=id,username,coins&id=eq." + encodeURIComponent(uid);
      return authed("GET", basic, null).then(function(r2){
        if(r2.ok && Array.isArray(r2.data) && r2.data.length){ state.profile = r2.data[0]; return state.profile; }
        return insertProfile(preferred);
      });
    });
  }

  function probeMine(){
    return authed("POST", "/rest/v1/rpc/wallet_get_mine", {}).then(function(r){
      var d = Array.isArray(r.data) ? r.data[0] : r.data;
      if(r.ok && d && d.coins != null){
        state.mode = "server";
        state.streak = Math.max(0, Math.floor(Number(d.daily_streak) || 0));
        state.lastDailyDate = d.daily_last_date || null;
        /* walletfix2: الخادم القديم ما كيرجعش الأرباح -> earnings كيرجع null بصراحة */
        var _earn = earningsOf(d);
        if(_earn != null) setEarnings(_earn); else setEarnings(null);
        setCache(d.coins);
        return state;
      }
      var m = errMsg(r);
      state.lastError = m;
      state.lastSyncOk = false;
      /* walletfix: غير غياب الدالة بحد ذاتو (404) كيعني وضع محلي.
         أي فشل آخر (شبكة/خادم) ما كيقلبش صامتاً للمحلي وما كيمسحش
         الرصيد المعروف: كيبقى الوضع السابق وlastSyncOk=false باش
         الواجهة توقف العملية برسالة واضحة بلا خصم محلي خاطئ. */
      if(r.status === 404 || /wallet_get_mine|Could not find the function|schema cache/i.test(m)){
        state.mode = "local";
      }
      notify();
      return state;
    }).catch(function(e){
      state.lastError = String((e && e.message) || e);
      state.lastSyncOk = false;
      notify();
      return state;
    });
  }
  function syncFromServer(){
    /* walletfix: فالانتظار كنعاودو المحاولة (probe) بدل ما نبقاو
       عالقين؛ فالوضع المحلي المؤكد ما كاين ما يتزامن. */
    if(state.mode === "local") return Promise.resolve(state);
    return probeMine();
  }

  function errMsg(r){
    var d = r && r.data;
    return (d && (d.message || d.error_description || d.error)) || ("HTTP " + (r ? r.status : "?"));
  }

  /* Idempotency فالواجهة (Phase 1): نفس المفتاح = نفس العملية.
     النقر المزدوج/إعادة نفس الإيماءة كيرجع نفس الوعد أو النتيجة
     المخزنة فالجلسة، وما كيعاودش يخصم. الحماية الخادمية الكاملة
     (p_idempotency_key + قيد فريد) كتصيفط دابا من الكلاينت، ولكن الحماية الخادمية كتبدا غير ملي يتطبق الـSQL v3 بموافقة ياسين. */
  var _pendingOps = {}, _doneOps = {};
  function opTrack(key, promise){
    if(!key || !promise || typeof promise.then !== "function") return promise;
    _pendingOps[key] = promise;
    promise.then(function(r){
      delete _pendingOps[key];
      if(r && r.ok) _doneOps[key] = r;
    }).catch(function(){ delete _pendingOps[key]; });
    return promise;
  }
  function opCached(key){
    if(!key) return null;
    if(_pendingOps[key]) return _pendingOps[key];
    if(_doneOps[key]) return Promise.resolve(_doneOps[key]);
    return null;
  }

  /* مفتاح عملية جديد: UUID حقيقي، واحد لكل إيماءة مالية جديدة */
  function newOperationKey(){
    try{ if(window.crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID(); }catch(e){}
    try{
      var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
      a[6] = (a[6] & 15) | 64; a[8] = (a[8] & 63) | 128;
      var h = Array.prototype.map.call(a, function(b){ return ("0"+b.toString(16)).slice(-2); }).join("");
      return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
    }catch(e){ return "op-" + Date.now().toString(36) + "-" + Math.floor(Math.random()*1e9).toString(36); }
  }

  function sendGift(opts){
    opts = opts || {};
    var giftKey = opts.giftKey || opts.id || null;
    var qty = Math.min(100, Math.max(1, Math.floor(Number(opts.qty) || 1)));
    var recip = isUuid(opts.recipientUuid) ? opts.recipientUuid : null;
    if(state.mode !== "server") return Promise.resolve({ ok:false, local:true });
    if(recip && recip === state.userId) return Promise.resolve({ ok:false, error:"cannot gift yourself" });
    if(!recip) return Promise.resolve({ ok:false, error:"recipient wallet not found", recipientMissing:true, insufficient:false, sent:0, cost:0, credited:0 });
    var _idem = opts.idempotencyKey || newOperationKey(); /* مفتاح واحد لعملية الهدية كاملة */
    var _cached = opCached(_idem);
    if(_cached) return _cached;
    function applyCoins(d){
      if(!d || typeof d !== "object") return;
      var e = earningsOf(d);
      if(e != null) setEarnings(e);
      if(d.coins != null) setCache(d.coins);
      else if(d.balance != null) setCache(d.balance);
    }
    function definitiveNoAtomic(r, m){
      /* walletfix2: الطياح للحلقة القديمة غير إلا الخادم قال صراحة بلي
         الدالة الذرية/p_qty ما موجوداش (404/400 + رسالة الدالة).
         فهاد الحالة حتى تنفيذ ما وقع فالخادم، فالمفاتيح :uN آمنة.
         أي خطأ آخر (شبكة، 500، غموض) = بلا طياح، باش ما يتوقعش خصم مزدوج. */
      return !!r && (r.status === 404 || r.status === 400) && /send_gift|p_qty|Could not find the function|schema cache/i.test(String(m || ""));
    }
    function oldLoop(){
      var doneN = 0, sumCost = 0, sumCredited = 0;
      function step(){
        if(doneN >= qty) return Promise.resolve({ ok:true, coins:state.balance, credited:sumCredited, cost:sumCost, sent:doneN, qty:doneN, fallback:true });
        var body = { p_room_id:String(opts.roomId || ""), p_recipient_id:recip, p_gift_key:giftKey, p_idempotency_key:(_idem + ":u" + doneN) };
        return authed("POST", "/rest/v1/rpc/send_gift", body).then(function(r){
          var d = Array.isArray(r.data) ? r.data[0] : r.data;
          if(!r.ok || !d || d.ok === false){
            var m = errMsg(r);
            return { ok:false, error:m, insufficient:/insufficient/i.test(m), recipientMissing:/recipient not found/i.test(m), sent:doneN, cost:sumCost, credited:sumCredited };
          }
          doneN++;
          sumCost += Number(d.cost != null ? d.cost : (d.amount != null ? d.amount : 0)) || 0;
          sumCredited += Number(d.credited != null ? d.credited : 0) || 0;
          applyCoins(d);
          return step();
        }).catch(function(e){
          return { ok:false, error:String((e && e.message) || e), sent:doneN, cost:sumCost, credited:sumCredited, ambiguous:true };
        });
      }
      return step();
    }
    function atomicAttempt(){
      var body = { p_room_id:String(opts.roomId || ""), p_recipient_id:recip, p_gift_key:giftKey, p_qty:qty, p_idempotency_key:_idem };
      return authed("POST", "/rest/v1/rpc/send_gift", body).then(function(r){
        var d = Array.isArray(r.data) ? r.data[0] : r.data;
        if(r.ok && d && d.ok !== false){
          applyCoins(d);
          var sentN = (d.qty != null ? Math.max(0, Math.floor(Number(d.qty) || 0)) : qty);
          return {
            ok:true, coins:state.balance,
            credited:Number(d.credited != null ? d.credited : 0) || 0,
            cost:Number(d.cost != null ? d.cost : (d.amount != null ? d.amount : 0)) || 0,
            sent:sentN, qty:sentN, atomic:true,
            recipient_earnings:(d.recipient_earnings_coins != null ? Number(d.recipient_earnings_coins) : (d.recipient_earnings_balance != null ? Number(d.recipient_earnings_balance) : null))
          };
        }
        var m = errMsg(r);
        if(definitiveNoAtomic(r, m)) return oldLoop();
        return { ok:false, error:m, insufficient:/insufficient/i.test(m), recipientMissing:/recipient not found/i.test(m), sent:0, cost:0, credited:0 };
      }).catch(function(e){
        /* خطأ غامض: العملية تقدر تكون وصلات للخادم، بلا طياح للوحدات */
        return { ok:false, error:String((e && e.message) || e), sent:0, cost:0, credited:0, ambiguous:true };
      });
    }
    var _gp = atomicAttempt();
    _gp.then(function(r){ if(r && r.ok) refreshLedgerUi(); }).catch(function(){});
    return opTrack(_idem, _gp);
  }

  function casinoPlay(game, bet, choice, idempotencyKey){
    if(state.mode !== "server") return Promise.resolve(null);
    idempotencyKey = idempotencyKey || newOperationKey(); /* v3: كل عملية مالية كتصيفط مفتاح */
    var _cachedC = opCached(idempotencyKey);
    if(_cachedC) return _cachedC;
    var body = { p_game:String(game || ""), p_bet:Math.floor(Number(bet) || 0), p_choice:(choice == null ? null : String(choice)), p_idempotency_key:idempotencyKey };
    var _cp = authed("POST", "/rest/v1/rpc/casino_play", body).then(function(r){
      var d = Array.isArray(r.data) ? r.data[0] : r.data;
      if(!r.ok || !d){
        var m = errMsg(r);
        state.lastError = m;
        if(/insufficient/i.test(m)) return { insufficient:true, error:m };
        return { error:m }; /* Phase 1: فشل صريح، الألعاب كتوقف بلا لعب محلي */
      }
      var coinsVal = (d.coins != null ? d.coins : (d.balance != null ? d.balance : d.balance_after));
      if(coinsVal != null) setCache(coinsVal);
      var out = {
        ok:true, game:body.p_game, bet:body.p_bet,
        payout:(d.payout != null ? Math.round(Number(d.payout) || 0) : null),
        delta:(d.delta != null ? Math.round(Number(d.delta) || 0) : null),
        coins:(coinsVal != null ? Number(coinsVal) : state.balance)
      };
      ["sector","multiplier","symbols","win","r1","r2","tag"].forEach(function(k){
        if(d[k] != null) out[k] = d[k];
        else if(d.outcome && d.outcome[k] != null) out[k] = d.outcome[k];
      });
      return out;
    });
    _cp.then(function(r){ if(r && r.ok) refreshLedgerUi(); }).catch(function(){});
    return opTrack(idempotencyKey, _cp);
  }

  /* play_instant_game (v3): نفس نمط الكازينو - مفتاح لكل عملية،
     نفس المفتاح فإعادة محاولة نفس العملية. بلا مستدعي حالي فالواجهة. */
  function instantPlay(game, bet, idempotencyKey){
    if(state.mode !== "server") return Promise.resolve(null);
    var key = idempotencyKey || newOperationKey();
    var _cachedI = opCached(key);
    if(_cachedI) return _cachedI;
    var body = { p_game:String(game || ""), p_bet:Math.floor(Number(bet) || 0), p_idempotency_key:key };
    var _ip = authed("POST", "/rest/v1/rpc/play_instant_game", body).then(function(r){
      var d = Array.isArray(r.data) ? r.data[0] : r.data;
      if(!r.ok || !d) return { error:errMsg(r) };
      var coinsVal = (d.coins != null ? d.coins : d.balance);
      if(coinsVal != null) setCache(coinsVal);
      return { ok:true, r1:d.r1, r2:d.r2, win:d.win, coins:(coinsVal != null ? Number(coinsVal) : state.balance), idempotent_replay:!!d.idempotent_replay };
    });
    _ip.then(function(r){ if(r && r.ok) refreshLedgerUi(); }).catch(function(){});
    return opTrack(key, _ip);
  }

  /* ---------- سجل العمليات my_ledger (Phase 1) ---------- */
  var LEDGER_LABELS = {
    daily_reward:"مكافأة يومية", gift:"هدية", gift_out:"هدية خرجة", gift_in:"هدية داخلة",
    gift_send:"هدية خرجة", gift_receive:"هدية داخلة",
    casino:"كازينو", casino_dice:"كازينو · نرد", casino_wheel:"كازينو · عجلة الحظ",
    casino_slot:"كازينو · سلوت", casino_roulette:"كازينو · روليت",
    welcome:"هدية البداية", admin:"إشراف", refund:"استرجاع"
  };
  function escLedger(s){
    return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]; });
  }
  function myLedger(limit){
    if(state.mode !== "server") return Promise.resolve({ ok:false, error:"local" });
    var lim = Math.max(1, Math.min(50, Math.floor(Number(limit) || 20)));
    /* walletfix3: p_limit مسمى — توقيع الإنتاج my_ledger(p_limit int DEFAULT 30)
       والصيغة المصححة كتزيد balance_kind. خدام قبل/بعد تطبيق المسودة. */
    return rpc("my_ledger", { p_limit: lim }).then(function(r){
      if(!r.ok) return { ok:false, error:r.error || "ledger_failed" };
      var rows = Array.isArray(r.data) ? r.data.slice() : (r.data ? [r.data] : []);
      rows.sort(function(a, b){
        var ta = Date.parse((a && (a.created_at || a.at)) || 0) || 0;
        var tb = Date.parse((b && (b.created_at || b.at)) || 0) || 0;
        return tb - ta;
      });
      return { ok:true, rows:rows.slice(0, lim) };
    }).catch(function(e){ return { ok:false, error:String(e && e.message || e) }; });
  }
  function ledgerRowText(r){
    if(!r || typeof r !== "object") return "عملية";
    var amt = (r.delta != null ? Number(r.delta) : (r.amount != null ? Number(r.amount) : (r.coins_delta != null ? Number(r.coins_delta) : null)));
    var kind = r.kind || r.type || r.reason || r.game || "عملية";
    var label = LEDGER_LABELS[kind] || (String(kind).indexOf("casino_")===0 ? "كازينو" : (String(kind).indexOf("gift")===0 ? "هدية" : String(kind)));
    var ref = r.ref ? " · " + String(r.ref) : "";
    var when = "";
    var d = r.created_at || r.at || null;
    if(d){
      var dt = new Date(d);
      if(!isNaN(dt.getTime())){
        var pad = function(n){ return (n < 10 ? "0" : "") + n; };
        when = " · " + dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()) + " " + pad(dt.getHours()) + ":" + pad(dt.getMinutes());
      }
    }
    var balTxt = (r.balance_after != null) ? " · " + (r.balance_kind === "earnings" ? "رصيد الأرباح: " : "الرصيد: ") + Math.round(Number(r.balance_after) || 0) : "";
    var amtTxt = (amt == null || isNaN(amt)) ? "" : ((amt > 0 ? "+" : (amt < 0 ? "−" : "")) + Math.abs(Math.round(amt)) + " 🪙");
    return [amtTxt, label + ref, when ? when.slice(3) : "", balTxt].filter(Boolean).join(" ");
  }
  function paintLedger(){
    var box = null;
    try{ box = document.getElementById("walletLedger"); }catch(e){}
    if(!box) return;
    if(state.mode !== "server"){
      box.innerHTML = '<p class="hint">لا يظهر سجل العمليات إلا عند تفعيل محفظة الخادم. لا توجد عمليات خادمية في الوضع المحلي.</p>';
      return;
    }
    box.innerHTML = '<p class="hint">جارٍ تحميل آخر العمليات…</p>';
    myLedger(20).then(function(res){
      if(!res.ok){ box.innerHTML = '<p class="hint">تعذّر تحميل السجل الآن. أعد المحاولة بالزر.</p>'; return; }
      if(!res.rows.length){ box.innerHTML = '<p class="hint">لا توجد أي عملية بعد في هذا الحساب.</p>'; return; }
      var h = '<ul class="notesList" style="margin:4px 0 0">';
      res.rows.forEach(function(r){ h += "<li>" + escLedger(ledgerRowText(r)) + "</li>"; });
      h += "</ul>";
      box.innerHTML = h;
    });
  }
  function refreshLedgerUi(){
    try{ if(document.getElementById("walletLedger")) paintLedger(); }catch(e){}
  }

  /* ---------- حساب حقيقي بالبريد الإلكتروني وكلمة السر ---------- */
  function emailOf(){
    var s = storedSession();
    return (s && s.user && s.user.email) || null;
  }
  function isAnonymous(){
    var s = storedSession();
    if(s && s.user && s.user.email) return false;
    if(s && s.user && typeof s.user.is_anonymous === "boolean") return s.user.is_anonymous;
    return true;
  }
  function authDone(data, preferredName){
    var ns = sessionFrom(data);
    if(!ns) return { ok:false, error:"email_confirm_required" };
    saveSession(ns);
    if(cacheOwnerMismatch(state.userId)) clearDisplayCache();
    state.lastSyncOk = false;
    state.mode = "pending";
    return ensureProfile(preferredName).then(function(){
      return probeMine();
    }).then(function(){
      notify();
      return { ok:true, email:emailOf(), userId:state.userId };
    });
  }
  function signUpEmail(email, password, preferredName){
    email = String(email || "").trim().toLowerCase();
    return reqJSON("POST", "/auth/v1/signup", { email: email, password: String(password || "") }, null)
    .then(function(r){
      if(!r.ok){
        var m = errMsg(r);
        return { ok:false, error:m, status:r.status };
      }
      return authDone(r.data, preferredName);
    });
  }
  function signInEmail(email, password){
    email = String(email || "").trim().toLowerCase();
    return reqJSON("POST", "/auth/v1/token?grant_type=password", { email: email, password: String(password || "") }, null)
    .then(function(r){
      if(!r.ok){
        var m = errMsg(r);
        return { ok:false, error:m, status:r.status };
      }
      return authDone(r.data, null);
    });
  }
  function signOut(){
    var s = storedSession();
    var tok = s ? s.access_token : null;
    try{ localStorage.removeItem(LS_SESSION); }catch(e){}
    clearDisplayCache();
    state.lastSyncOk = false;
    state.userId = null; state.profile = null;
    state.mode = "pending"; notify();
    if(!tok) return Promise.resolve({ ok:true });
    return reqJSON("POST", "/auth/v1/logout", {}, tok).then(function(){ return { ok:true }; })
      .catch(function(){ return { ok:true }; });
  }
  function rpc(name, body){
    return authed("POST", "/rest/v1/rpc/" + name, body || {}).then(function(r){
      /* data كيبقى كيفما رجّعو PostgREST: كائن للـRPCs اللي كترجّع jsonb، ومصفوفة للّي كترجّع جداول */
      return { ok:r.ok, status:r.status, data:r.data, error:r.ok ? null : errMsg(r) };
    });
  }
  function ensureProfileNamed(preferred){
    return ensureProfile(preferred).then(function(){ return probeMine(); }).then(function(){ notify(); return state; });
  }

  var _dailyBusy = false;
  function claimDaily(){
    if(state.mode !== "server") return Promise.resolve({ ok:false, local:true });
    if(_dailyBusy) return Promise.resolve({ ok:false, error:"busy" });
    _dailyBusy = true;
    var _dp = authed("POST", "/rest/v1/rpc/claim_daily_reward", {}).then(function(r){
      var d = Array.isArray(r.data) ? r.data[0] : r.data;
      if(!r.ok || !d) return { ok:false, error:errMsg(r) };
      var awarded = Math.round(Number(d.awarded != null ? d.awarded : (d.reward || 0)) || 0);
      if(d.streak != null) state.streak = Math.max(0, Math.floor(Number(d.streak) || 0));
      var _ce = earningsOf(d); if(_ce != null) setEarnings(_ce);
      if(d.coins != null) setCache(d.coins); else notify();
      return {
        ok:true, awarded:awarded,
        already:!!(d.already_claimed_today || d.already),
        streak:state.streak,
        next_reward:(d.next_reward != null ? Number(d.next_reward) : nextRewardFor(state.streak)),
        coins:state.balance
      };
    });
    _dp.then(function(){ _dailyBusy = false; refreshLedgerUi(); }).catch(function(){ _dailyBusy = false; });
    return _dp;
  }

  /* ---------- الواجهة: باج الوضع + زر المكافأة اليومية ---------- */
  function modeText(){
    if(state.mode === "server") return "محفظة الخادم ✓";
    if(state.mode === "local") return "وضع محلي تجريبي";
    return "…";
  }
  function paintBadge(){
    try{
      var wv = document.getElementById("walletVal");
      if(wv && wv.parentNode){
        var b = document.getElementById("walletModeBadge");
        if(!b){
          b = document.createElement("span");
          b.id = "walletModeBadge";
          b.style.marginInlineStart = "6px";
          b.style.fontSize = "11px";
          b.style.opacity = "0.85";
          wv.parentNode.insertBefore(b, wv.nextSibling);
        }
        var t = modeText();
        if(b.textContent !== t) b.textContent = t;
      }
      var mc = document.getElementById("meCoins");
      if(mc && state.balance != null) mc.textContent = "🪙 " + state.balance + (state.mode === "server" ? " كوينز · محفظة الخادم" : " كوينز تجريبية محلية");
      else if(mc && state.mode === "pending") mc.textContent = "🪙 …";
      var wb = document.getElementById("walletBalances");
      if(wb){
        var spendTxt = (state.balance != null ? String(state.balance) : "…");
        var wt;
        if(state.mode === "server" && state.earnings != null) wt = "رصيد الشراء/اللعب: " + spendTxt + " 🪙 · أرباح الهدايا المستلمة: " + state.earnings + " 🪙 (منفصلة عن رصيد الشراء)";
        else if(state.mode === "server") wt = "رصيد الشراء/اللعب: " + spendTxt + " 🪙 · أرباح الهدايا: الخادم الحالي لا يُرجع فئة الأرباح بعد";
        else if(state.mode === "pending") wt = "رصيد الشراء/اللعب: …";
        else wt = "الوضع المحلي: لا يوجد رصيد أرباح منفصل";
        if(wb.textContent !== wt) wb.textContent = wt;
      }
      var wtgt = document.getElementById("walletTargets");
      if(wtgt){ var tt = state.mode === "server" ? "الأهداف اليومية والأسبوعية تُحسب من النشاط الحقيقي المسجل في الخادم، وتُفعَّل عند تطبيق SQL المحفظة في المعاينة." : "الأهداف اليومية والأسبوعية تُفعَّل مع محفظة الخادم بعد تطبيق SQL المحفظة."; if(wtgt.textContent !== tt) wtgt.textContent = tt; }
      var wwd = document.getElementById("walletWithdraw");
      if(wwd){ var tw = "سحب الأرباح غير مفعَّل في هذه المرحلة: الأرباح الافتراضية لا تتحول إلى نقود حقيقية، ولا يوجد أي تحويل مالي."; if(wwd.textContent !== tw) wwd.textContent = tw; }
      var mm = document.getElementById("meWalletMode");
      if(mm) mm.textContent = state.mode === "server"
        ? "الرصيد محمي بالخادم: تُسجَّل الهدايا والكازينو والمكافأة اليومية في السجل."
        : (state.mode === "local"
          ? "الوضع المحلي التجريبي: الرصيد في هذا المتصفح فقط. عند تفعيل SQL الخادم يصبح «محفظة الخادم»."
          : "كنتصلو بالمحفظة…");
    }catch(e){}
  }
  function updateDailyUi(){
    try{
      var st = document.getElementById("dailyStatus");
      if(!st) return;
      var t;
      if(state.mode === "server"){
        t = "سلسلة الأيام: " + state.streak + " · المكافأة الجاية: " + nextRewardFor(state.streak) + " 🪙 · مرة وحدة فالنهار بتوقيت المغرب.";
      }else if(state.mode === "local"){
        t = "المكافأة اليومية بالخادم غير مفعّلة بعد في هذه المعاينة — ستُفعَّل عند تطبيق SQL.";
      }else{ t = "…"; }
      if(st.textContent !== t) st.textContent = t;
      var btn = document.getElementById("dailyClaimBtn");
      if(btn) btn.disabled = state.mode !== "server";
    }catch(e){}
  }
  document.addEventListener("click", function(ev){
    var lb = ev.target && ev.target.closest ? ev.target.closest("#ledgerRefreshBtn") : null;
    if(lb){ paintLedger(); return; }
    var b = ev.target && ev.target.closest ? ev.target.closest("#dailyClaimBtn") : null;
    if(!b) return;
    claimDaily().then(function(res){
      var st = document.getElementById("dailyStatus");
      if(!st) return;
      if(res && res.ok){
        st.textContent = res.already
          ? "لقد أخذت مكافأة اليوم بالفعل ✓ · الرصيد الآن " + state.balance + " 🪙"
          : "أُضيف +" + res.awarded + " 🪙 · الرصيد الآن " + state.balance + " 🪙 · السلسلة: " + res.streak + " يوم";
      }else{
        st.textContent = "تعذّر أخذ المكافأة الآن: " + (res && res.error ? res.error : "لم يرد الخادم");
      }
      /* ما كنعيطوش لـupdateDailyUi هنا: غادي تكتب فوق رسالة النتيجة الخاصة */
    });
  });

  function init(){
    if(!sbUrl() || !sbKey()){ state.mode = "local"; notify(); return Promise.resolve(state); }
    var em0 = emailSession();
    state._emailUid = em0 ? em0.user.id : null;
    return ensureSession(false)
      .then(function(s){ state.userId = s.user.id; if(cacheOwnerMismatch(s.user.id)) clearDisplayCache(); return ensureProfile(); })
      .then(function(){ return probeMine(); })
      .then(function(){ notify(); refreshLedgerUi(); return state; })
      .catch(function(e){
        /* walletfix: فشل التهيئة ما كيقلبش صامتاً للوضع المحلي */
        state.lastError = String(e && e.message || e);
        state.lastSyncOk = false;
        notify();
        return state;
      });
  }

  var api = {
    ready: null,
    mode: function(){ return state.mode; },
    userId: function(){ var s = storedSession(); return state.userId || (s && s.user.id) || null; },
    balance: function(){ return state.mode === "pending" ? null : state.balance; },
    earnings: function(){ return state.mode === "server" ? state.earnings : null; },
    streak: function(){ return state.streak; },
    nextReward: function(){ return nextRewardFor(state.streak); },
    claimDaily: claimDaily,
    recordActivity: function(metric, amount, key){
      if(state.mode !== "server") return Promise.resolve({ ok:false, error:"local" });
      return rpc("record_activity", { p_metric: metric, p_amount: Math.max(1, Math.floor(Number(amount) || 1)), p_idempotency_key: key || newOperationKey() }).then(function(r){
        if(!r.ok) return { ok:false, error: errMsg(r) };
        return { ok:true };
      }).catch(function(e){ return { ok:false, error:String((e && e.message) || e) }; });
    },
    signUpEmail: signUpEmail,
    signInEmail: signInEmail,
    signOut: signOut,
    email: emailOf,
    isAnonymous: isAnonymous,
    rpc: rpc,
    ensureProfileNamed: ensureProfileNamed,
    sendGift: sendGift,
    casinoPlay: casinoPlay,
    instantPlay: instantPlay,
    myLedger: myLedger,
    refreshLedger: paintLedger,
    sync: syncFromServer,
    setCacheBalance: setCache,
    state: state
  };
  window.BahjawiServerWallet = api;
  if(window.__BH_NO_SERVER_WALLET__){
    state.mode = "local";
    api.ready = Promise.resolve(state);
  }else{
    api.ready = init();
    /* مزامنة دورية خفيفة: الرصيد المعروض خاصو يتبع الخادم إلا تبدل من بلاصة أخرى */
    setInterval(function(){
      try{
        if(state.mode === "server" && !document.hidden) syncFromServer().catch(function(){});
      }catch(e){}
    }, 60000);
    /* الدخول/الخروج بالإيميل كيوقع فـ auth.js بوحدو: كنراقبو تبديل الجلسة
       وكنعاودو التهيئة بنفس auth.uid الجديد (بلا ما نبدلو auth.js). */
    setInterval(function(){
      try{
        var em = emailSession();
        var uid = em ? em.user.id : null;
        if(uid !== (state._emailUid || null)){
          state._emailUid = uid;
          state.mode = "pending"; state.profile = null;
          state.lastSyncOk = false;
          clearDisplayCache();
          api.ready = init();
        }
      }catch(e){}
    }, 1500);
  }
  paintBadge();
  updateDailyUi();
})();
