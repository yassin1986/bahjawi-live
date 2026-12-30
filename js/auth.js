"use strict";
/* =========================================================
   auth.js · تسجيل الدخول بالإيميل/كلمة السر + زر Google ومدخل فخم (anagoogle1230e، معاينة خاصة فقط)
   ---------------------------------------------------------
   • كيستعمل نفس مشروع Supabase الخاص بـ التطبيق (SB_URL / SB_KEY
     الذي موجودون فـ engine.js). المفتاح publishable عمومي،
     لا يوجد أي service_role هنا.
   • كلمة السر كتمشي نيشان من المتصفح الخاص بـ المستعمل لـ
     /auth/v1/token (grant_type=password). ما كتتحفظش، ما
     كتطبعش فالكونسول، وما كتتُرسلش لحتا مكان أخرى.
   • الجلسة (access_token + refresh_token) كتتحفظ فـ
     localStorage الخاص بـ هذا الجهاز، وتتجدد وحدها.
   • ما يغيرش الغرف ولا الشات ولا الرسائل الصوتية: غير كارت
     زايد فـ «حسابي».
   ========================================================= */
(function(){
  var S = window;

  var LS_SESSION = "bj_auth_session_v1";
  var LS_EMAIL   = "bj_auth_email_v1";
  var REFRESH_SKEW_MS = 60000;

  function $(id){ return document.getElementById(id); }
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }

  /* anagoogle1230e: مدخل فخم قبل بوابة الدخول. كيبقى 2.6 ثواني على الأقل (أو حتى يضغطو عليه)،
     ومن بعد كيتخبى بالتدريج. paint* كيعيطو ليه ملي تبان الحالة الحقيقية. */
  var splashStart = Date.now();
  var splashDone = false;
  function splashMinMs(){
    try{ if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 250; }catch(e){}
    return 2600;
  }
  function dismissSplash(instant){
    if(splashDone) return;
    splashDone = true;
    var el = document.getElementById("bhSplash");
    if(!el) return;
    var wait = instant ? 0 : Math.max(0, splashMinMs() - (Date.now() - splashStart));
    setTimeout(function(){
      el.classList.add("bhSplashOut");
      setTimeout(function(){ try{ el.remove(); }catch(e){ el.style.display = "none"; } }, 560);
    }, wait);
  }
  try{
    var splashEl0 = document.getElementById("bhSplash");
    if(splashEl0) splashEl0.addEventListener("click", function(){ dismissSplash(true); });
  }catch(e){}
  setTimeout(function(){ dismissSplash(false); }, 5000);

  function cfg(){
    var url = (typeof S.SB_URL === "string" && S.SB_URL) ? S.SB_URL : "";
    var key = (typeof S.SB_KEY === "string" && S.SB_KEY) ? S.SB_KEY : "";
    return { url: url.replace(/\/+$/, ""), key: key };
  }

  function readSession(){
    var raw = lsGet(LS_SESSION);
    if(!raw) return null;
    var o = null;
    try{ o = JSON.parse(raw); }catch(e){ return null; }
    if(!o || !o.access_token || !o.refresh_token) return null;
    return o;
  }
  function writeSession(o){
    if(!o){ lsDel(LS_SESSION); return; }
    lsSet(LS_SESSION, JSON.stringify(o));
  }

  /* ---------- نداء Supabase Auth ---------- */
  function authFetch(path, opts){
    var c = cfg();
    if(!c.url || !c.key) return Promise.reject({ message: "config_missing" });
    opts = opts || {};
    var headers = {
      "apikey": c.key,
      "Content-Type": "application/json"
    };
    if(opts.token) headers["Authorization"] = "Bearer " + opts.token;
    return fetch(c.url + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store"
    }).then(function(r){
      return r.text().then(function(txt){
        var data = null;
        try{ data = txt ? JSON.parse(txt) : null; }catch(e){ data = { raw: txt }; }
        if(!r.ok){
          var msg = (data && (data.msg || data.error_description || data.error || data.message)) || ("HTTP " + r.status);
          var err = new Error(msg);
          err.status = r.status;
          err.code = (data && (data.error_code || data.code)) || "";
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  /* anagoogle1230e: هوية العرض من التوكن نفسه (sub/email) ملي Google كيرجع غير بالتوكنات بلا user.
     غير للعرض الفوري فـ«أنا»؛ التحقق الحقيقي كيبقى بـ/auth/v1/user. */
  function jwtIdentity(token){
    try{
      var parts = String(token || "").split(".");
      if(!parts[1]) return {};
      var b = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      while(b.length % 4) b += "=";
      var bin = atob(b);
      var bytes = new Uint8Array(bin.length);
      for(var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var o = JSON.parse(new TextDecoder().decode(bytes));
      return { id: o.sub || "", email: o.email || "" };
    }catch(e){ return {}; }
  }

  function normalizeSession(d){
    if(!d || !d.access_token) return null;
    var ttl = (typeof d.expires_in === "number" ? d.expires_in : 3600) * 1000;
    var u = d.user || {};
    var ji = jwtIdentity(d.access_token);
    return {
      access_token: d.access_token,
      refresh_token: d.refresh_token || (readSession() || {}).refresh_token || "",
      token_type: d.token_type || "bearer",
      expires_at: Date.now() + ttl,
      user: { id: u.id || ji.id || "", email: u.email || ji.email || "", last_sign_in_at: u.last_sign_in_at || "", email_confirmed: !!(u.email_confirmed_at || (u.confirmed_at) || ji.email),
        avatar_url: (u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture)) || "",
        display_name: (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || "" }
    };
  }

  function signIn(email, password){
    return authFetch("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: email, password: password }
    }).then(function(d){
      var s = normalizeSession(d);
      if(!s) throw new Error("bad_response");
      writeSession(s);
      if(s.user && s.user.email) lsSet(LS_EMAIL, s.user.email);
      return s;
    });
  }

  /* تسجيل حساب جديد. إلا كان تأكيد الإيميل مفعّل، Supabase ما كيرجع حتى جلسة،
     غير المستخدم الجديد — فهذا الحالة أرجعو needsConfirmation وما كنحفظو جلسة. */
  function signUp(email, password){
    return authFetch("/auth/v1/signup", {
      method: "POST",
      body: { email: email, password: password }
    }).then(function(d){
      var sess = normalizeSession(d);
      if(sess){
        writeSession(sess);
        if(sess.user && sess.user.email) lsSet(LS_EMAIL, sess.user.email);
        return { needsConfirmation: false, session: sess, user: sess.user, uid: sess.user.id || "" };
      }
      var u = (d && d.id) ? d : (d && d.user) || null;
      if(u && (u.id || u.email)){
        if(u.email) lsSet(LS_EMAIL, u.email);
        return { needsConfirmation: true, session: null, user: u, uid: u.id || "" };
      }
      throw new Error("bad_response");
    });
  }

  /* comp1229j: password recovery via server link. Neutral reply. */
  function recover(email){
    var back = location.origin + location.pathname;
    return authFetch("/auth/v1/recover", { method: "POST", body: { email: email, redirect_to: back } }).then(function(){ return true; });
  }
  /* googlebtn1230d: دخول Google عبر Supabase OAuth الحقيقي (بلا أي جلسة وهمية).
     كنقيسو نقطة /auth/v1/authorize بـredirect manual: إلا كانت 302 (opaqueredirect)
     المزود مفعّل وكنبدلو الصفحة ليه؛ إلا كانت 400 كنقرو الخطأ وكنبينوه فالواجهة. */
  function signInWithGoogle(){
    var c = cfg();
    if(!c.url || !c.key) return Promise.reject(new Error("config_missing"));
    var back = location.origin + location.pathname;
    var authorize = c.url + "/auth/v1/authorize?provider=google&flow_type=implicit&redirect_to=" + encodeURIComponent(back);
    return fetch(authorize, { method: "GET", redirect: "manual", headers: { "apikey": c.key }, cache: "no-store" })
      .then(function(r){
        if(r.type === "opaqueredirect" || r.redirected){ location.href = authorize; return null; }
        return r.text().then(function(txt){
          var msg = "";
          try{ var d = JSON.parse(txt || "{}"); msg = d.error_description || d.error || d.msg || ""; }catch(e){}
          var err = new Error(msg || ("HTTP " + r.status));
          err.status = r.status;
          throw err;
        });
      });
  }
  function setNewPassword(accessToken, password){
    return authFetch("/auth/v1/user", { method: "PUT", token: accessToken, body: { password: password } });
  }
  var recoveryToken = "";
  (function(){
    try{
      var h = location.hash || "";
      if(h.indexOf("type=recovery") !== -1){
        var m = h.match(/access_token=([^&]+)/);
        if(m) recoveryToken = decodeURIComponent(m[1]);
        if(history && history.replaceState) history.replaceState(null, "", location.pathname + location.search);
      }
    }catch(e){}
  })();

  /* googlebtn1230d: رجوع OAuth من Google كيجيب الجلسة فالـhash (implicit) أو خطأ فالـhash/الـquery */
  var oauthErrorMsg = "";
  (function(){
    try{
      var h = location.hash || "", qs = location.search || "";
      var both = h + qs;
      function param(src, k){ var m = src.match(new RegExp("[#?&]" + k + "=([^&]+)")); return m ? decodeURIComponent(m[1]) : ""; }
      if(h.indexOf("access_token=") !== -1 && h.indexOf("type=recovery") === -1){
        var d = {
          access_token: param(h, "access_token"),
          refresh_token: param(h, "refresh_token"),
          expires_in: parseInt(param(h, "expires_in") || "3600", 10) || 3600,
          token_type: param(h, "token_type") || "bearer"
        };
        var s2 = normalizeSession(d);
        if(s2){
          writeSession(s2);
          if(s2.user && s2.user.email) lsSet(LS_EMAIL, s2.user.email);
          if(history && history.replaceState) history.replaceState(null, "", location.pathname + location.search);
        }
      } else if(both.indexOf("error") !== -1){
        var em = param(both, "error_description") || param(both, "error") || "";
        if(em) oauthErrorMsg = em;
        if(history && history.replaceState) history.replaceState(null, "", location.pathname);
      }
    }catch(e){}
  })();

  function refresh(){
    var s = readSession();
    if(!s || !s.refresh_token) return Promise.reject(new Error("no_session"));
    return authFetch("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: s.refresh_token }
    }).then(function(d){
      var n = normalizeSession(d);
      if(!n) throw new Error("bad_response");
      if(!n.user || !n.user.id){ n.user = s.user; }
      writeSession(n);
      return n;
    });
  }

  /* كيتأكد من التوكن عند الخادم (ماشي غير من لوكال ستوراج) */
  function verify(){
    var s = readSession();
    if(!s) return Promise.reject(new Error("no_session"));
    return authFetch("/auth/v1/user", { token: s.access_token }).then(function(u){
      if(u && u.id){
        s.user = { id: u.id, email: u.email || s.user.email, last_sign_in_at: u.last_sign_in_at || s.user.last_sign_in_at, email_confirmed: !!(u.email_confirmed_at || u.confirmed_at),
          avatar_url: (u.user_metadata && (u.user_metadata.avatar_url || u.user_metadata.picture)) || (s.user && s.user.avatar_url) || "",
          display_name: (u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || (s.user && s.user.display_name) || "" };
        writeSession(s);
      }
      return s;
    });
  }

  /* anagoogle1230e: التحقق مع محاولة ثانية عند الفشل العابر (ماشي 401) */
  function verifyRetry(){
    return verify().catch(function(e){
      if(e && e.status === 401) throw e;
      return new Promise(function(res){ setTimeout(res, 700); }).then(function(){ return verify(); });
    });
  }

  function signOut(){
    var s = readSession();
    var done = function(){ writeSession(null); };
    if(!s) { done(); return Promise.resolve(); }
    return authFetch("/auth/v1/logout", { method: "POST", token: s.access_token }).then(done, done);
  }

  function current(){ return readSession(); }

  /* ---------- الواجهة ---------- */
  var UI_ID = "bhAuthCard";
  var CSS_ID = "bhAuthCss";

  function css(){
    if($(CSS_ID)) return;
    var st = document.createElement("style");
    st.id = CSS_ID;
    st.textContent = [
      "#bhAuthCard .bhRow{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}",
      "#bhAuthCard input{flex:1 1 150px;min-width:0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:12px;color:inherit;padding:11px 12px;font-size:14px;direction:ltr;text-align:left}",
      "#bhAuthCard input:focus{outline:none;border-color:rgba(120,220,180,.55)}",
      "#bhAuthCard .bhPane{display:none}",
      "#bhAuthCard[data-state=signedin] .bhPaneIn{display:block}",
      "#bhAuthCard[data-state=signedout] .bhPaneOut{display:block}",
      "#bhAuthCard[data-state=loading] .bhPaneWait{display:block}",
      "#bhAuthCard[data-state=recover] .bhPaneRecover{display:block}",
      "#bhAuthCard .bhUid{display:block;direction:ltr;text-align:left;font-family:ui-monospace,Menlo,monospace;font-size:12px;word-break:break-all;background:rgba(0,0,0,.28);border-radius:10px;padding:8px 10px;margin-top:6px;user-select:all}",
      "#bhAuthCard .bhState{display:inline-flex;align-items:center;gap:6px;font-size:12px;opacity:.85}",
      "#bhAuthCard .bhDot{width:8px;height:8px;border-radius:50%;background:#e0575c;display:inline-block}",
      "#bhAuthCard .bhDot.ok{background:#3fbf7f}",
      "#bhAuthCard .bhErr{color:#ff9a9f;font-size:12.5px;margin-top:8px;min-height:1em}",
      "#bhAuthCard .bhHint{font-size:12px;opacity:.72;margin-top:8px;line-height:1.6}",
      "#bhAuthCard .bhMeta{font-size:12px;opacity:.75;margin-top:6px;line-height:1.7;word-break:break-word}",
      "#bhAuthCard .bhMiniBtn{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);color:inherit;border-radius:10px;padding:7px 10px;font-size:12px;cursor:pointer}",
      "#bhAuthCard{border:1px solid rgba(245,197,66,.45);background:linear-gradient(160deg,rgba(46,16,84,.55),rgba(23,16,31,.88));border-radius:18px;padding:16px}",
      "#bhAuthCard .bhBrand{font-size:20px;font-weight:900;color:#f5c542;text-align:center;margin:2px 0 4px}",
      "#bhAuthCard .bhSub{text-align:center;color:rgba(255,255,255,.75);font-size:12.5px;margin:0 0 8px}",
      "#bhAuthCard #bhSignIn{background:linear-gradient(90deg,#8b5cf6,#c9a227);border:0;color:#fff;font-weight:800}",
      "#bhAuthCard .bhMiniBtn:active{transform:scale(.98)}",
      "#bhAuthCard .bhGoogleBtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:48px;border-radius:999px;border:0;background:#ffffff;color:#222222;font-size:15px;font-weight:700;cursor:pointer;padding:10px 16px}",
      "#bhAuthCard .bhGoogleBtn svg{width:20px;height:20px;flex:0 0 auto}",
      "#bhAuthCard .bhGoogleBtn:active{transform:scale(.98)}",
      "#bhAuthCard .bhGoogleBtn:disabled{opacity:.6;cursor:wait}",
      "#bhAuthCard .bhOr{text-align:center;font-size:12px;opacity:.7;margin-top:10px}"
    ].join("\n");
    document.head.appendChild(st);
  }

  var busy = false;
  var authMode = "signin"; /* signin | signup */

  function submitLabel(){
    return authMode === "signup" ? "سجّل جديد" : "دخول";
  }

  function setAuthMode(mode){
    authMode = (mode === "signup") ? "signup" : "signin";
    var intro = $("bhAuthIntro");
    if(intro){
      intro.textContent = (authMode === "signup")
        ? "أنشئ حساباً جديداً بالبريد الإلكتروني وكلمة السر. إذا كان تأكيد البريد مفعّلاً، ستصلك رسالة تأكيد قبل أن تتمكن من الدخول. تُرسل كلمة السر مباشرة إلى الخادم، ولا تُحفظ هنا."
        : "أدخل البريد الإلكتروني وكلمة السر لحسابك. تُرسل كلمة السر مباشرة إلى الخادم، ولا تُحفظ هنا ولا تُطبع.";
    }
    var btn = $("bhSignIn");
    if(btn && !busy) btn.textContent = submitLabel();
    var tg = $("bhToggleAuth");
    if(tg) tg.textContent = (authMode === "signup") ? "لديك حساب؟ سجّل الدخول" : "ليس لديك حساب؟ سجّل حساباً جديداً";
    var pw = $("bhPass");
    if(pw) pw.setAttribute("autocomplete", authMode === "signup" ? "new-password" : "current-password");
    flash("", "bhErr");
  }

  function el(tag, cls, html){
    var d = document.createElement(tag);
    if(cls) d.className = cls;
    if(html != null) d.innerHTML = html;
    return d;
  }

  function build(){
    if($(UI_ID)) return $(UI_ID);
    var me = document.getElementById("vMe");
    if(!me) return null;
    var wrap = me.querySelector(".wrap");
    if(!wrap) return null;
    css();

    var card = el("div", "card");
    card.id = UI_ID;
    card.setAttribute("data-state", "loading");
    card.innerHTML =
      '<div class="bhBrand">بهجاوي لايف</div><p class="bhSub">غرف صوتية مغربية · دخول آمن بحسابك</p><span class="label" id="bhAuthLabel">🔐 الحساب · دخول / تسجيل جديد</span>' +
      '<div class="bhPane bhPaneWait"><p class="hint" style="margin:8px 0 0">جارٍ التحقق من جلستك…</p></div>' +
      '<div class="bhPane bhPaneOut">' +
        '<p class="hint" id="bhAuthIntro" style="margin:8px 0 0">أدخل البريد الإلكتروني وكلمة السر لحسابك. تُرسل كلمة السر مباشرة إلى الخادم، ولا تُحفظ هنا ولا تُطبع.</p>' +
        '<div class="bhRow"><button class="bhGoogleBtn" type="button" id="bhGoogle">' + '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/><path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/></svg>' + '<span>تسجيل الدخول عبر Google</span></button></div>' +
        '<div class="bhOr">أو بالبريد الإلكتروني وكلمة السر</div>' +
        '<div class="bhRow"><input id="bhEmail" type="email" inputmode="email" autocomplete="username" placeholder="email@example.com" spellcheck="false"></div>' +
        '<div class="bhRow"><input id="bhPass" type="password" autocomplete="current-password" placeholder="كلمة السر"></div>' +
        '<div class="bhRow"><button class="btn" type="button" id="bhSignIn">دخول</button></div>' +
        '<div class="bhRow"><button class="bhMiniBtn" type="button" id="bhForgot">نسيت كلمة السر؟ أرسل رابط الاستعادة</button></div>' +
        '<div class="bhRow"><button class="bhMiniBtn" type="button" id="bhToggleAuth">ليس لديك حساب؟ سجّل حساباً جديداً</button></div>' +
        '<div class="bhErr" id="bhErr"></div>' +
        '<p class="bhHint">إذا نسيت كلمة السر، أدخل بريدك ثم اضغط زر الاستعادة أعلاه، وستصلك رسالة فيها رابط لتعيين كلمة سر جديدة.</p>' +
      '</div>' +
      '<div class="bhPane bhPaneRecover">' +
        '<p class="hint" style="margin:8px 0 0">أدخل كلمة السر الجديدة لحسابك.</p>' +
        '<div class="bhRow"><input id="bhNewPass" type="password" autocomplete="new-password" placeholder="كلمة السر الجديدة"></div>' +
        '<div class="bhRow"><input id="bhNewPass2" type="password" autocomplete="new-password" placeholder="تأكيد كلمة السر الجديدة"></div>' +
        '<div class="bhRow"><button class="btn" type="button" id="bhSetNew">تعيين كلمة السر الجديدة</button></div>' +
        '<div class="bhRow"><button class="bhMiniBtn" type="button" id="bhCancelRecover">إلغاء</button></div>' +
        '<div class="bhErr" id="bhErr3"></div></div>' +
      '<div class="bhPane bhPaneIn">' +
        '<div class="bhState"><span class="bhDot ok"></span><span id="bhStateTxt">متصل</span></div>' +
        '<div class="bhMeta" id="bhMeta"></div>' +
        '<span class="label" style="margin-top:10px">معرّف حسابك</span>' +
        '<code class="bhUid" id="bhUid">…</code>' +
        '<div class="bhRow">' +
          '<button class="bhMiniBtn" type="button" id="bhCopyUid">نسخ الـuid</button>' +
          '<button class="bhMiniBtn" type="button" id="bhVerify">تحقق من الخادم</button>' +
          '<button class="bhMiniBtn" type="button" id="bhSignOut">خروج</button>' +
        '</div>' +
        '<div class="bhErr" id="bhErr2"></div>' +
        '<p class="bhHint">هذا المعرّف يميّز حسابك.</p>' +
      '</div>';

    /* logingate1230c: الكارت كيتبنى فالأول فخانة بوابة الدخول؛ ملي تنجح الجلسة كيرجع لـ«حسابي» */
    var slot = gateSlot() || document.getElementById("bhAuthSlot");
    if(slot) slot.appendChild(card);
    else wrap.insertBefore(card, wrap.firstChild);

    /* شي ملفات (features.js) كتزيد كارت فوقنا من بعد، كنرجعوه هو الأول */
    var anchor = slot || card;
    var keepTop = function(){
      var w = anchor.parentElement;
      if(!w) return;
      if(anchor.id === "bhGateSlot") return; /* بوابة الدخول: التاج يبقى فوق الخانة */
      if(w.firstElementChild !== anchor) w.insertBefore(anchor, w.firstElementChild);
    };
    keepTop();
    try{
      var mo = new MutationObserver(keepTop);
      mo.observe(wrap, { childList: true });
    }catch(e){}
    [400, 1200, 2500].forEach(function(ms){ setTimeout(keepTop, ms); });

    /* الأزرار */
    $("bhSignIn").addEventListener("click", doSignIn);
    $("bhToggleAuth").addEventListener("click", function(){ if(!busy) setAuthMode(authMode === "signup" ? "signin" : "signup"); });
    $("bhPass").addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); doSignIn(); } });
    $("bhEmail").addEventListener("keydown", function(e){ if(e.key === "Enter"){ e.preventDefault(); $("bhPass").focus(); } });
    $("bhSignOut").addEventListener("click", doSignOut);
    var bf2 = $("bhForgot"); if(bf2) bf2.addEventListener("click", doRecover);
    var bg2 = $("bhGoogle"); if(bg2) bg2.addEventListener("click", doGoogle);
    var bs2 = $("bhSetNew"); if(bs2) bs2.addEventListener("click", doSetNew);
    var bc2 = $("bhCancelRecover"); if(bc2) bc2.addEventListener("click", function(){ recoveryToken=""; paintSignedOut(""); });
    $("bhVerify").addEventListener("click", function(){ doVerify(true); });
    $("bhCopyUid").addEventListener("click", function(){
      var s = current();
      var v = (s && s.user && s.user.id) || "";
      if(!v) return;
      try{
        if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v);
        else { var t = el("textarea"); t.value = v; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
        flash("نُسخ المعرّف", "bhErr2");
      }catch(e){ flash("تعذّر علينا نسخه. اختره يدوياً.", "bhErr2"); }
    });

    var savedEmail = lsGet(LS_EMAIL);
    if(savedEmail) $("bhEmail").value = savedEmail;

    return card;
  }

  function flash(msg, id, isErr){
    var n = $(id || "bhErr");
    if(!n) return;
    n.textContent = msg || "";
    n.style.color = isErr ? "#ff9a9f" : "rgba(160,235,200,.95)";
  }

  function setState(st){
    var c = $(UI_ID);
    if(c) c.setAttribute("data-state", st);
  }

  /* logingate1230c: قبل الجلسة تبان صفحة الدخول بوحدها (بلا بهجاوي وبلا تبويبات)،
     وملي تنجح جلسة الحساب الحالية يبان بهجاوي والتبويبات ويرجع الكارت لـ«حسابي». */
  function gateSlot(){ return $("bhGateSlot"); }
  function setGate(locked){
    try{ document.documentElement.classList.toggle("bh-gated", !!locked); }catch(e){}
    var g = $("bhGate");
    if(g) g.setAttribute("aria-hidden", locked ? "false" : "true");
  }
  function placeCard(inGate){
    var c = $(UI_ID); if(!c) return;
    var target = inGate ? (gateSlot() || $("bhAuthSlot")) : ($("bhAuthSlot") || gateSlot());
    if(target && c.parentElement !== target) target.appendChild(c);
  }

  function setAuthLabel(txt){ var n = $("bhAuthLabel"); if(n) n.textContent = txt; }

  function paintSignedOut(msg){
    placeCard(true); setGate(true);
    setState("signedout");
    setAuthLabel("🔐 الحساب · دخول / تسجيل جديد");
    dismissSplash(false);
    var c = $(UI_ID);
    if(!c) return;
    if(msg) flash(msg, "bhErr", true);
    var s = readSession();
    if(!s && $("bhEmail") && lsGet(LS_EMAIL)) $("bhEmail").value = lsGet(LS_EMAIL);
  }

  function paintSignedIn(s){
    placeCard(false); setGate(false);
    setState("signedin");
    setAuthLabel("🔐 الحساب · متصل");
    dismissSplash(false);
    if(!s) return;
    if(s.user && s.user.email) lsSet(LS_EMAIL, s.user.email);
    var uid = (s.user && s.user.id) || "";
    if($("bhUid")) $("bhUid").textContent = uid || "(غير موجود)";
    var meta = [];
    if(s.user && s.user.email) meta.push("الإيميل: <b>" + escHtml(s.user.email) + "</b>");
    if(s.user && s.user.last_sign_in_at) meta.push("آخر دخول: " + escHtml(human(s.user.last_sign_in_at)));
    meta.push("الحساب مؤكد: " + (s.user && s.user.email_confirmed ? "نعم" : "لا / ما عرفناش"));
    meta.push("الجلسة صالحة حتى: " + escHtml(human(new Date(s.expires_at).toISOString())) + " (تتجدد تلقائياً)");
    if($("bhMeta")) $("bhMeta").innerHTML = meta.join("<br>");
    if($("bhStateTxt")) $("bhStateTxt").textContent = "متصل بهذا الحساب";
  }

  function escHtml(s){
    return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function human(iso){
    try{
      var d = new Date(iso);
      if(isNaN(d.getTime())) return String(iso);
      var p = function(n){ return (n < 10 ? "0" : "") + n; };
      return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
    }catch(e){ return String(iso); }
  }

  function errText(e){
    var code = (e && (e.code || "")) + "";
    if(code === "invalid_credentials" || /Invalid login credentials/i.test(e && e.message || "")) return "البريد الإلكتروني أو كلمة السر غير صحيحين.";
    if(/Email not confirmed/i.test(e && e.message || "")) return "لم يُؤكَّد هذا الحساب بالبريد بعد.";
    if(code === "user_already_exists" || /already.*registered|already been registered|User already/i.test(e && e.message || "")) return "هذا البريد مسجل من قبل. جرّب تسجيل الدخول.";
    if(/password.*weak|Password should be|at least 6 characters/i.test(e && e.message || "")) return "كلمة السر تحتاج تكون قوية (6 أحرف على الأقل).";
    if(code === "over_email_send_rate_limit" || /rate limit|too many/i.test(e && e.message || "")) return "محاولات كثيرة. انتظر قليلاً وأعد المحاولة.";
    if(/config_missing/.test(e && e.message || "")) return "لم تُحمَّل إعدادات المشروع. أعد تحميل الصفحة.";
    if(/not enabled|provider.*disabled|disabled.*provider|unsupported.*provider/i.test(e && e.message || "")) return "الدخول بـGoogle غير مفعّل بعد في إعدادات المشروع. يمكنك الدخول بالبريد الإلكتروني وكلمة السر الآن.";
    if(/Failed to fetch|NetworkError/i.test(e && e.message || "")) return "تعذّر الاتصال بالخادم. تحقق من الاتصال ثم أعد المحاولة.";
    return "تعذّر علينا الدخول: " + ((e && e.message) ? String(e.message).slice(0,120) : "خطأ غير معروف");
  }

  function doGoogle(){
    if(busy) return;
    busy = true;
    flash("", "bhErr");
    var btn = $("bhGoogle");
    if(btn){ btn.disabled = true; }
    signInWithGoogle().then(function(){
      /* إلا نجح الفحص غادي نتبدلو الصفحة لـSupabase/Google؛ ما كاينة حتى جلسة هنا */
    }).catch(function(e){
      busy = false;
      if(btn){ btn.disabled = false; }
      paintSignedOut(errText(e));
    });
  }

  function doSignIn(){
    if(busy) return;
    if(authMode === "signup"){ doSignUpFlow(); return; }
    var em = ($("bhEmail").value || "").trim().toLowerCase();
    var pw = $("bhPass").value || "";
    if(!em || em.indexOf("@") === -1){ flash("اكتب بريداً إلكترونياً صحيحاً.", "bhErr", true); return; }
    if(!pw){ flash("اكتب كلمة السر.", "bhErr", true); return; }
    busy = true;
    flash("", "bhErr");
    var btn = $("bhSignIn");
    if(btn){ btn.disabled = true; btn.textContent = "جارٍ الاتصال…"; }
    signIn(em, pw).then(function(s){
      /* من بعد الدخول كنمسحو كلمة السر من الخانة نيشان */
      try{ $("bhPass").value = ""; }catch(e){}
      paintSignedIn(s);
      doVerify(false);
      notify(s);
    }).catch(function(e){
      try{ $("bhPass").value = ""; }catch(_){}
      paintSignedOut(errText(e));
      notify(null);
    }).then(function(){
      busy = false;
      if(btn){ btn.disabled = false; btn.textContent = submitLabel(); }
    });
  }

  function doSignUpFlow(){
    var em = ($("bhEmail").value || "").trim().toLowerCase();
    var pw = $("bhPass").value || "";
    if(!em || em.indexOf("@") === -1){ flash("اكتب بريداً إلكترونياً صحيحاً.", "bhErr", true); return; }
    if(!pw){ flash("اكتب كلمة السر.", "bhErr", true); return; }
    if(pw.length < 6){ flash("كلمة السر تحتاج تكون 6 أحرف على الأقل.", "bhErr", true); return; }
    busy = true;
    flash("", "bhErr");
    var btn = $("bhSignIn");
    if(btn){ btn.disabled = true; btn.textContent = "جارٍ التسجيل…"; }
    signUp(em, pw).then(function(res){
      try{ $("bhPass").value = ""; }catch(e){}
      if(res && res.session){
        paintSignedIn(res.session);
        doVerify(false);
        notify(res.session);
      } else {
        /* ما كاينة جلسة: خاص تأكيد الإيميل أولا */
        setAuthMode("signin");
        paintSignedOut("");
        flash("أُنشئ الحساب. انظر إلى بريدك وأكّد الحساب، ثم سجّل الدخول.", "bhErr");
      }
    }).catch(function(e){
      try{ $("bhPass").value = ""; }catch(_){}
      paintSignedOut(errText(e));
      notify(null);
    }).then(function(){
      busy = false;
      if(btn){ btn.disabled = false; btn.textContent = submitLabel(); }
    });
  }

  function doVerify(loud){
    return verify().then(function(s){
      paintSignedIn(s);
      if(loud) flash("تحققنا من الخادم: الـuid مطابق.", "bhErr2");
      notify(s);
      return s;
    }).catch(function(e){
      if(e && e.status === 401){
        writeSession(null);
        paintSignedOut("انتهت الجلسة. أعد تسجيل الدخول.");
        notify(null);
      } else if(loud){
        flash("تعذّر التحقق الآن: " + errText(e), "bhErr2", true);
      }
      return null;
    });
  }

  function doSignOut(){
    if(busy) return;
    busy = true;
    signOut().then(function(){
      busy = false;
      try{ $("bhPass").value = ""; }catch(e){}
      paintSignedOut("");
      notify(null);
      flash("", "bhErr");
    });
  }

  function paintRecover(){
    placeCard(true); setGate(true);
    setState("recover");
    setAuthLabel("🔐 الحساب · استعادة كلمة السر");
    dismissSplash(false);
    setTimeout(function(){ var n = $("bhNewPass"); if(n) try{ n.focus(); }catch(e){} }, 60);
  }
  function doRecover(){
    if(busy) return;
    var em = $("bhEmail") ? $("bhEmail").value.trim() : "";
    if(!em || em.indexOf("@") === -1){ flash("أدخل بريداً إلكترونياً صحيحاً أولاً.", "bhErr", true); return; }
    busy = true;
    var btn = $("bhForgot"); if(btn){ btn.disabled = true; btn.textContent = "جارٍ الإرسال…"; }
    recover(em).then(function(){
      busy = false;
      if(btn){ btn.disabled = false; btn.textContent = "نسيت كلمة السر؟ أرسل رابط الاستعادة"; }
      flash("إذا كان هذا البريد مسجلاً، ستصلك رسالة فيها رابط لتعيين كلمة سر جديدة.", "bhErr");
    }).catch(function(e){
      busy = false;
      if(btn){ btn.disabled = false; btn.textContent = "نسيت كلمة السر؟ أرسل رابط الاستعادة"; }
      flash(errText(e), "bhErr", true);
    });
  }
  function doSetNew(){
    if(busy) return;
    var a = $("bhNewPass") ? $("bhNewPass").value : "";
    var b = $("bhNewPass2") ? $("bhNewPass2").value : "";
    if(a.length < 6){ flash("كلمة السر الجديدة تحتاج 6 أحرف على الأقل.", "bhErr3", true); return; }
    if(a !== b){ flash("كلمتا السر غير متطابقتين.", "bhErr3", true); return; }
    if(!recoveryToken){ flash("رابط الاستعادة غير صالح. اطلب رابطاً جديداً.", "bhErr3", true); return; }
    busy = true;
    var btn = $("bhSetNew"); if(btn){ btn.disabled = true; btn.textContent = "جارٍ التعيين…"; }
    setNewPassword(recoveryToken, a).then(function(){
      busy = false; recoveryToken = ""; writeSession(null);
      try{ $("bhNewPass").value=""; $("bhNewPass2").value=""; }catch(e){}
      paintSignedOut("تم تعيين كلمة السر الجديدة. سجّل الدخول الآن.");
      notify(null);
    }).catch(function(e){
      busy = false;
      if(btn){ btn.disabled = false; btn.textContent = "تعيين كلمة السر الجديدة"; }
      flash(errText(e), "bhErr3", true);
    });
  }

  function notify(s){
    try{
      S.dispatchEvent(new CustomEvent("bh-auth", { detail: { signedIn: !!(s && s.user && s.user.id), uid: (s && s.user && s.user.id) || "", email: (s && s.user && s.user.email) || "" } }));
    }catch(e){}
  }

  /* ---------- التشغيل ---------- */
  function boot(){
    var card = build();
    if(!card) return;
    if(recoveryToken){ paintRecover(); return; }
    var s = current();
    if(!s){ paintSignedOut(oauthErrorMsg ? errText({message: oauthErrorMsg}) : ""); return; }
    /* anagoogle1230e: جلسة Google القديمة (قبل هاد الإصلاح) كتتحفظ بلا user — نعمّرو الهوية من التوكن،
       ونتحققو من الخادم قبل ما نرسمو «أنا»، باش ما تبانش فورم الدخول لشخص داخل بالحساب. */
    if(!s.user || !s.user.id){
      var ji0 = jwtIdentity(s.access_token);
      var ou = s.user || {};
      s.user = { id: ou.id || ji0.id || "", email: ou.email || ji0.email || "", last_sign_in_at: ou.last_sign_in_at || "", email_confirmed: !!ou.email_confirmed };
      writeSession(s);
      if(s.user.email) lsSet(LS_EMAIL, s.user.email);
    }
    placeCard(true); setGate(true);
    setState("loading");
    var needUser = !(s.user && s.user.id);
    var p;
    if(needUser){
      p = verifyRetry().then(function(v){ return v || current(); }).catch(function(e){
        if(e && e.status === 401){ writeSession(null); return null; }
        return current();
      });
    } else if(s.expires_at && REFRESH_SKEW_MS > (s.expires_at - Date.now())){
      p = refresh().catch(function(){ return null; });
    } else {
      p = Promise.resolve(s);
    }
    p.then(function(sess){
      if(!sess){ writeSession(null); paintSignedOut(""); notify(null); return; }
      paintSignedIn(sess);
      notify(sess);
      if(!needUser) return doVerify(false);
      return sess;
    });
  }

  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  /* إلا كانت الصفحة كتبدل الـDOM، كنعاودو نتأكدو الكارت كاين */
  setInterval(function(){
    if(!$(UI_ID) && document.getElementById("vMe")){
      var c = build();
      if(c){ if(recoveryToken){ paintRecover(); } else { var s = current(); if(s) paintSignedIn(s); else paintSignedOut(""); } }
    }
  }, 2500);

  S.BHAuth = {
    current: current,
    uid: function(){ var s = current(); return (s && s.user && s.user.id) || ""; },
    email: function(){ var s = current(); return (s && s.user && s.user.email) || ""; },
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    verify: verify,
    refresh: refresh,
    recover: recover,
    signInWithGoogle: signInWithGoogle
  };
})();
