"use strict";
/* BAHJAWI PHASE 2 - social platform on server (Supabase RPCs).
   Real email accounts, persistent friends, private messages, notifications,
   leaderboards, levels/achievements, coin ledger, reports/support, admin queue.
   If the SQL (database/phase2-social-v1.sql) is not pasted yet, the UI says so
   plainly and shows no invented data. Design unchanged (.card/.btn/.hint). */
(function(){
  var S = { on:false, checked:false, me:null, friends:[], pendingIn:[], pendingOut:[],
    notifs:[], ledger:[], board:[], boardKind:"coins", dmUser:null, dmName:"",
    dmMsgs:[], convs:[], reports:[], lastSolo:"", soloAt:0 };
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s==null?"":s).split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;"); }
  function W(){ try{ return window.BahjawiServerWallet || null; }catch(e){ return null; } }
  function toast(m){ try{ if(typeof showToast==="function") showToast(m); }catch(e){} }
  function rpc(name, body){
    var w = W();
    if(!w || w.mode() !== "server") return Promise.resolve({ ok:false, local:true });
    return w.rpc(name, body || {}).catch(function(e){ return { ok:false, error:String(e && e.message || e) }; });
  }
  function asArray(d){ if(Array.isArray(d)) return d; if(d && Array.isArray(d.items)) return d.items; return []; }
  function levelFromXp(xp){ var x = Math.max(0, Math.floor(Number(xp)||0)); return Math.min(50, 1 + Math.floor(Math.sqrt(x/100))); }
  var ACH_LABELS = {
    first_daily:["أول مكافأة يومية","استلم أول مكافأة دخول"],
    streak_7:["سلسلة 7 أيام","كمّل 7 أيام متتالية"],
    gift_sender_10:["صديق الهدايا","صيفط 10 هدايا"],
    gift_receiver_10:["نجم الهدايا","استلم 10 هدايا"],
    games_25:["اللاعب","لعب 25 جولة كازينو"],
    rich_1000:["غني بالكوينز","وصل لرصيد 1000 كوينز"],
    rich_5000:["ملك الكوينز","وصل لرصيد 5000 كوينز"],
    level_5:["المستوى 5","وصل للمستوى 5"],
    level_10:["المستوى 10","وصل للمستوى 10"],
    friends_5:["اجتماعي","عندو 5 أصدقاء"],
    solo_8:["بطل الألعاب الفردية","سجّل نتيجة فالألعاب الفردية الثمانية"]
  };

  var SKELETON =
  '<div class="card" id="bh2StatusCard"><span class="label">🧩 المرحلة الثانية — الخادم</span>' +
  '<p class="hint" id="bh2Status" style="margin:8px 0 0">كنتحققو من الخادم…</p></div>' +

  '<div class="card" id="bh2AccountCard"><span class="label">👤 حسابي الحقيقي</span>' +
  '<p class="hint" id="bh2AuthStatus" style="margin:8px 0">…</p>' +
  '<div class="joinRow" style="margin-top:8px"><input type="email" id="bh2Email" autocomplete="email" placeholder="البريد الإلكتروني" style="flex:1"></div>' +
  '<div class="joinRow" style="margin-top:8px"><input type="password" id="bh2Pass" autocomplete="current-password" placeholder="كلمة السر" style="flex:1"></div>' +
  '<div class="joinRow" style="margin-top:8px"><input type="text" id="bh2NamePref" maxlength="24" placeholder="سمية المستخدم (للحساب الجديد)" style="flex:1"></div>' +
  '<div class="gap"></div><div class="row" style="display:flex;gap:8px;flex-wrap:wrap">' +
  '<button class="btn" type="button" id="bh2SignUp">إنشاء حساب</button>' +
  '<button class="btn ghost" type="button" id="bh2SignIn">تسجيل الدخول</button>' +
  '<button class="btn ghost" type="button" id="bh2SignOut" hidden>تسجيل الخروج</button></div>' +
  '<p class="hint" style="margin:8px 0 0">بلا حساب كتبقى ضيف فهاد الجهاز بوحدو. بالحساب كيبقاو الكوينز والأصدقاء والرسائل ديالك محفوظة فالخادم منين ما دخلتي. كلمة السر ما كتتسجلش فالمتصفح عندنا، كتمشي نيشان لـSupabase.</p></div>' +

  '<div class="card" id="bh2MeCard"><span class="label">🏆 المستوى والإنجازات والنشاط</span>' +
  '<div id="bh2MeBody" style="margin-top:8px"><p class="hint">…</p></div></div>' +

  '<div class="card" id="bh2BoardCard"><span class="label">📊 المتصدرون</span>' +
  '<div class="row" style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap">' +
  '<button class="btn sm ghost" type="button" data-bh2-board="coins">الكوينز</button>' +
  '<button class="btn sm ghost" type="button" data-bh2-board="level">المستوى</button>' +
  '<button class="btn sm ghost" type="button" data-bh2-board="activity">النشاط</button></div>' +
  '<div id="bh2BoardList"><p class="hint">…</p></div>' +
  '<p class="hint" style="margin:6px 0 0">ترتيب حقيقي من الخادم، على حسابات مسجلة بلا حظر.</p></div>' +

  '<div class="card" id="bh2FriendsCard"><span class="label">👥 أصدقائي الدائمون</span>' +
  '<div class="joinRow" style="margin-top:8px"><input type="text" id="bh2SearchQ" maxlength="40" placeholder="قلّب على مستخدم بالسمية" style="flex:1">' +
  '<button class="btn sm" type="button" id="bh2SearchBtn">قلّب</button></div>' +
  '<div id="bh2SearchRes" style="margin-top:6px"></div>' +
  '<div id="bh2PendingIn" style="margin-top:8px"></div>' +
  '<div id="bh2PendingOut" style="margin-top:4px"></div>' +
  '<div id="bh2FriendsList" style="margin-top:8px"><p class="hint">…</p></div></div>' +

  '<div class="card" id="bh2DmCard"><span class="label">✉️ الرسائل الخاصة</span>' +
  '<div id="bh2ConvList" style="margin-top:8px"><p class="hint">…</p></div>' +
  '<div id="bh2DmBox" hidden><p class="label" id="bh2DmTitle" style="margin-top:10px"></p>' +
  '<div id="bh2DmThread" class="bh2Thread"></div>' +
  '<div class="joinRow" style="margin-top:8px"><input type="text" id="bh2DmInput" maxlength="1000" placeholder="كتب رسالتك…" style="flex:1">' +
  '<button class="btn sm" type="button" id="bh2DmSend">صيفط</button></div></div></div>' +

  '<div class="card" id="bh2NotifCard"><span class="label">🔔 إشعاراتي</span>' +
  '<div id="bh2NotifList" style="margin-top:8px"><p class="hint">…</p></div>' +
  '<div class="gap"></div><button class="btn ghost sm" type="button" id="bh2NotifRead">علّم الكل مقري</button></div>' +

  '<div class="card" id="bh2LedgerCard"><span class="label">🧾 سجل الكوينز</span>' +
  '<div id="bh2LedgerList" style="margin-top:8px"><p class="hint">…</p></div>' +
  '<p class="hint" style="margin:6px 0 0">كل زيادة وخصم كيتسجل فالخادم. ما كاين حتى تعديل مباشر على الرصيد من المتصفح.</p></div>' +

  '<div class="card" id="bh2ReportCard"><span class="label">🛟 التبليغ والدعم</span>' +
  '<p class="hint" style="margin:8px 0">التبليغ كيوصل لفريق الإدارة فالخادم:</p>' +
  '<p class="hint" id="bh2RepTargetName" style="margin:4px 0">ما مختار حتى مستخدم — من لائحة الأصدقاء ولا النتائج اضغط «بلّغ».</p>' +
  '<input type="hidden" id="bh2RepTarget">' +
  '<select id="bh2RepReason" style="width:100%;margin-top:8px">' +
  '<option value="abuse">إساءة أو كلام خايب</option><option value="spam">سبام / إزعاج</option>' +
  '<option value="scam">احتيال</option><option value="cheating">غش فالكوينز ولا الألعاب</option>' +
  '<option value="other">شي حاجة أخرى</option></select>' +
  '<div class="joinRow" style="margin-top:8px"><input type="text" id="bh2RepDetails" maxlength="500" placeholder="تفاصيل (اختياري)" style="flex:1">' +
  '<button class="btn sm" type="button" id="bh2RepSend">صيفط التبليغ</button></div>' +
  '<p class="hint" id="bh2RepStatus" style="margin:6px 0"></p>' +
  '<div class="gap"></div><span class="label">رسالة للدعم</span>' +
  '<div class="joinRow" style="margin-top:8px"><input type="text" id="bh2SupSubject" maxlength="120" placeholder="الموضوع" style="flex:1"></div>' +
  '<div class="joinRow" style="margin-top:8px"><input type="text" id="bh2SupBody" maxlength="2000" placeholder="كتب المشكل ولا السؤال ديالك…" style="flex:1">' +
  '<button class="btn sm" type="button" id="bh2SupSend">صيفط</button></div>' +
  '<p class="hint" id="bh2SupStatus" style="margin:6px 0"></p></div>' +

  '<div class="card" id="bh2AdminCard" hidden><span class="label">🛡️ إدارة الخادم — طابور التبليغات</span>' +
  '<div id="bh2AdminBody" style="margin-top:8px"><p class="hint">…</p></div></div>';

  function build(){
    if($("bh2StatusCard")) return;
    var anchor = $("adminCard");
    var wrap = anchor && anchor.parentNode ? anchor.parentNode : (document.querySelector("#vMe .wrap") || document.body);
    var tmp = document.createElement("div");
    tmp.id = "bh2Wrap";
    tmp.innerHTML = SKELETON;
    if(anchor && anchor.parentNode) wrap.insertBefore(tmp, anchor.nextSibling);
    else wrap.appendChild(tmp);
  }

  function renderStatus(){
    var st = $("bh2Status"), au = $("bh2AuthStatus");
    var w = W();
    var email = w ? w.email() : null;
    if(au){
      au.textContent = email
        ? ("مسجل بالبريد: " + email + (S.me && S.me.username ? " · @" + S.me.username : ""))
        : "دابا ضيف. أنشئ حساب ولا سجل الدخول باش كيبقاو البيانات ديالك محفوظة فالخادم.";
      var so = $("bh2SignOut"); if(so) so.hidden = !email;
      var su = $("bh2SignUp"), si = $("bh2SignIn");
      if(su) su.disabled = !!email; if(si) si.disabled = !!email;
    }
    if(!st) return;
    if(!S.checked){ st.textContent = "كنتحققو من الخادم…"; return; }
    if(S.on){
      st.textContent = "الخادم مفعّل ✓ الحساب والأصدقاء والرسائل والمتصدرون كيجيو من Supabase مباشرة. التحديث كيتم تلقائيا كل شوية فهاد الصفحة.";
    }else{
      st.textContent = "الخادم ما مفعّلش بعد فهاد المعاينة: الـSQL ديال المرحلة الثانية ما تلصقش فالإنتاج. حتى كيلصقو ياسين فSupabase SQL Editor، هاد الأقسام كتبقى خاوية وما كنعرضوش أرقام وهمية. الكوينز كتشتغل بوضع محلي تجريبي كيفما كيبيّن الباج حدا المحفظة.";
    }
  }
  function offText(){ return '<p class="hint">الخادم ما مفعّلش بعد — هاد القسم غادي يعمر ملي يتفعّل الـSQL.</p>'; }
  function renderMe(){
    var b = $("bh2MeBody"); if(!b) return;
    if(!S.on || !S.me){ b.innerHTML = offText(); return; }
    var m = S.me, xp = Number(m.xp)||0, lvl = Number(m.level)||levelFromXp(xp);
    var ach = Array.isArray(m.achievements) ? m.achievements : [];
    var h = '<div class="walletRow"><span>⭐</span><span>المستوى</span><b style="margin-inline-start:auto">' + lvl + '</b></div>' +
      '<div class="walletRow"><span>✨</span><span>نقاط الخبرة XP</span><b style="margin-inline-start:auto">' + xp + '</b></div>' +
      '<div class="walletRow"><span>🎯</span><span>نقاط النشاط</span><b style="margin-inline-start:auto">' + (Number(m.activity_points)||0) + '</b></div>' +
      '<div class="walletRow"><span>👥</span><span>الأصدقاء</span><b style="margin-inline-start:auto">' + (Number(m.friends_count)||0) + '</b></div>';
    if(m.is_banned){ h += '<p class="hint" style="margin:8px 0 0;color:#ffb3b3">حسابك محظور من الإدارة' + (m.ban_reason ? (": " + esc(m.ban_reason)) : "") + (m.banned_until ? (" حتى " + esc(m.banned_until)) : " نهائيا") + '.</p>'; }
    h += '<p class="label" style="margin-top:10px">الإنجازات (' + ach.length + ')</p>';
    if(!ach.length) h += '<p class="hint" style="margin:6px 0 0">ما كاين حتى إنجاز بعد. أول مكافأة يومية غادي تعطيك أول إنجاز.</p>';
    ach.forEach(function(c){
      var L = ACH_LABELS[c] || [c, ""];
      h += '<div class="walletRow"><span>🏅</span><span>' + esc(L[0]) + '<small style="display:block;font-weight:600;color:var(--cream-50);font-size:11px">' + esc(L[1]) + '</small></span></div>';
    });
    b.innerHTML = h;
  }
  function renderBoard(){
    var b = $("bh2BoardList"); if(!b) return;
    if(!S.on){ b.innerHTML = offText(); return; }
    if(!S.board.length){ b.innerHTML = '<p class="hint">ما كاين حتى مستخدم مسجل بلا حظر بعد فالخادم. أول الحسابات غادي تبان هنا.</p>'; return; }
    var h = "";
    S.board.forEach(function(r, i){
      var val = S.boardKind === "coins" ? (Number(r.coins)||0) + " 🪙"
        : S.boardKind === "level" ? ("XP " + (Number(r.xp)||0))
        : (Number(r.activity_points)||0) + " نشاط";
      h += '<div class="walletRow"><span>' + (i+1) + '.</span><span>@' + esc(r.username || "?") + '</span><b style="margin-inline-start:auto">' + val + '</b></div>';
    });
    b.innerHTML = h;
  }
  function userBtns(u, kind){
    var name = esc(u.username || "?");
    var h = '<button class="btn sm ghost" type="button" data-bh2-act="dm" data-user="' + esc(u.user_id) + '" data-name="' + name + '">راسل</button>';
    if(kind === "search") h += ' <button class="btn sm" type="button" data-bh2-act="add" data-user="' + esc(u.user_id) + '">زيد صديق</button>';
    h += ' <button class="btn sm ghost" type="button" data-bh2-act="report" data-user="' + esc(u.user_id) + '" data-name="' + name + '">بلّغ</button>';
    return h;
  }
  function renderFriends(){
    var fl = $("bh2FriendsList"), pi = $("bh2PendingIn"), po = $("bh2PendingOut");
    if(!fl) return;
    if(!S.on){ fl.innerHTML = offText(); if(pi) pi.innerHTML = ""; if(po) po.innerHTML = ""; return; }
    if(pi){
      pi.innerHTML = S.pendingIn.length
        ? '<p class="label">طلبات صداقة واصلة (' + S.pendingIn.length + ')</p>' + S.pendingIn.map(function(u){
            return '<div class="walletRow"><span>@' + esc(u.username||"?") + '</span><span style="margin-inline-start:auto">' +
              '<button class="btn sm" type="button" data-bh2-act="accept" data-user="' + esc(u.user_id) + '">قبل</button> ' +
              '<button class="btn sm ghost" type="button" data-bh2-act="decline" data-user="' + esc(u.user_id) + '">رفض</button></span></div>';
          }).join("")
        : "";
    }
    if(po){
      po.innerHTML = S.pendingOut.length
        ? '<p class="hint" style="margin:6px 0 0">طلبات مصيفطة كتسنّى الجواب: ' + S.pendingOut.map(function(u){ return "@" + esc(u.username||"?"); }).join("، ") + '</p>'
        : "";
    }
    fl.innerHTML = S.friends.length
      ? S.friends.map(function(u){ return '<div class="walletRow"><span>👤</span><span>@' + esc(u.username||"?") + '</span><span style="margin-inline-start:auto">' + userBtns(u, "friend") + '</span></div>'; }).join("")
      : '<p class="hint">ما عندك حتى صديق دائم بعد. قلّب على مستخدم بالسمية لفوق وزيدو، ولا صيفطلو طلب صداقة.</p>';
  }
  function renderConvs(){
    var c = $("bh2ConvList"); if(!c) return;
    if(!S.on){ c.innerHTML = offText(); return; }
    c.innerHTML = S.convs.length
      ? S.convs.map(function(v){
          return '<div class="walletRow"><span>✉️</span><span>@' + esc(v.name||"?") + '<small style="display:block;font-weight:600;color:var(--cream-50);font-size:11px">' + esc(String(v.lastBody||"").slice(0,60)) + '</small></span>' +
            '<span style="margin-inline-start:auto"><button class="btn sm" type="button" data-bh2-act="dm" data-user="' + esc(v.user_id) + '" data-name="' + esc(v.name||"?") + '">افتح</button></span></div>';
        }).join("")
      : '<p class="hint">ما كاينة حتى رسالة خاصة بعد. راسل صديق من لائحة الأصدقاء.</p>';
  }
  function renderDm(){
    var box = $("bh2DmBox"), th = $("bh2DmThread"), ti = $("bh2DmTitle");
    if(!box || !th) return;
    if(!S.dmUser){ box.hidden = true; return; }
    box.hidden = false;
    if(ti) ti.textContent = "محادثة مع @" + S.dmName;
    var uid = S.me && S.me.id;
    th.innerHTML = S.dmMsgs.length
      ? S.dmMsgs.map(function(m){
          var mine = m.sender_id === uid;
          return '<div class="bh2Msg' + (mine ? " mine" : "") + '"><span>' + esc(m.body) + '</span><small>' + esc(String(m.created_at||"").slice(0,16).replace("T"," ")) + '</small></div>';
        }).join("")
      : '<p class="hint">ما كاينة حتى رسالة فهاد المحادثة بعد. قول سلام 👋</p>';
    th.scrollTop = th.scrollHeight;
  }
  function renderNotifs(){
    var n = $("bh2NotifList"); if(!n) return;
    if(!S.on){ n.innerHTML = offText(); return; }
    n.innerHTML = S.notifs.length
      ? S.notifs.slice(0, 30).map(function(x){
          return '<div class="walletRow"><span>' + (x.read_at ? "🔔" : "🆕") + '</span><span>' + esc(x.title||x.kind||"إشعار") +
            (x.body ? '<small style="display:block;font-weight:600;color:var(--cream-50);font-size:11px">' + esc(x.body) + '</small>' : "") + '</span></div>';
        }).join("")
      : '<p class="hint">ما كاين حتى إشعار دابا.</p>';
  }
  function renderLedger(){
    var l = $("bh2LedgerList"); if(!l) return;
    if(!S.on){ l.innerHTML = offText(); return; }
    l.innerHTML = S.ledger.length
      ? S.ledger.slice(0, 20).map(function(r){
          var d = Number(r.delta)||0;
          return '<div class="walletRow"><span>' + (d >= 0 ? "⬆️" : "⬇️") + '</span><span>' + esc(r.kind||"") + '<small style="display:block;font-weight:600;color:var(--cream-50);font-size:11px">' + esc(String(r.created_at||"").slice(0,16).replace("T"," ")) + '</small></span><b style="margin-inline-start:auto;color:' + (d>=0 ? "#ffe9a8" : "#ffb3b3") + '">' + (d>0?"+":"") + d + ' 🪙</b></div>';
        }).join("")
      : '<p class="hint">ما كاينة حتى عملية كوينز مسجلة بعد فالخادم.</p>';
  }
  function renderAdmin(){
    var card = $("bh2AdminCard"), b = $("bh2AdminBody");
    if(!card || !b) return;
    var role = S.me && S.me.admin_role;
    var isMod = S.on && (role === "owner" || role === "general" || role === "room");
    card.hidden = !isMod;
    if(!isMod) return;
    b.innerHTML = '<p class="hint" style="margin:0 0 8px">رتبتك فالخادم: ' + esc(role) + '. هاد الطابور كيجي من قاعدة البيانات مباشرة.</p>' +
      (S.reports.length
        ? S.reports.map(function(r){
            var who = r.target_user ? ("@" + esc(r.target_username || r.target_user)) : "بلا مستخدم مستهدف";
            return '<div class="walletRow"><span>🚩</span><span>' + who + ' · ' + esc(r.reason||"") +
              (r.details ? '<small style="display:block;font-weight:600;color:var(--cream-50);font-size:11px">' + esc(r.details) + '</small>' : "") +
              '<small style="display:block;font-weight:600;color:var(--cream-50);font-size:11px">الحالة: ' + esc(r.status||"open") + ' · ' + esc(String(r.created_at||"").slice(0,16).replace("T"," ")) + '</small></span>' +
              '<span style="margin-inline-start:auto;white-space:nowrap">' +
              (r.target_user ? '<button class="btn sm ghost" type="button" data-bh2-act="ban30" data-user="' + esc(r.target_user) + '">حظر 30 يوم</button> ' : "") +
              (r.target_user ? '<button class="btn sm ghost" type="button" data-bh2-act="banperm" data-user="' + esc(r.target_user) + '">حظر دائم</button> ' : "") +
              (r.target_user ? '<button class="btn sm ghost" type="button" data-bh2-act="unban" data-user="' + esc(r.target_user) + '">فك الحظر</button> ' : "") +
              '<button class="btn sm" type="button" data-bh2-act="resolve" data-rep="' + esc(r.id) + '">حلّيتها</button></span></div>';
          }).join("")
        : '<p class="hint">ما كاين حتى تبليغ مفتوح دابا.</p>');
  }
  function renderAll(){ renderStatus(); renderMe(); renderBoard(); renderFriends(); renderConvs(); renderDm(); renderNotifs(); renderLedger(); renderAdmin(); }

  function loadBoard(){
    return rpc("leaderboard", { p_kind: S.boardKind, p_limit: 20 }).then(function(r){
      if(r.ok) S.board = asArray(r.data);
      renderBoard();
    });
  }
  function loadDmThread(){
    if(!S.on || !S.dmUser) return Promise.resolve();
    return rpc("dm_list", { p_user: S.dmUser }).then(function(r){
      if(r.ok) S.dmMsgs = asArray(r.data);
      renderDm();
    });
  }
  function refreshAll(light){
    if(!S.on){ renderAll(); return Promise.resolve(); }
    var ps = [
      rpc("phase2_me", {}).then(function(r){ if(r.ok && r.data && !Array.isArray(r.data)) S.me = r.data; }),
      rpc("friends_list", {}).then(function(r){
        if(r.ok && r.data){
          S.friends = asArray(r.data.friends); S.pendingIn = asArray(r.data.pending_in); S.pendingOut = asArray(r.data.pending_out);
        }
      }),
      rpc("notifications_list", {}).then(function(r){ if(r.ok) S.notifs = asArray(r.data); }),
      rpc("my_ledger", { p_limit: 30 }).then(function(r){ if(r.ok) S.ledger = asArray(r.data); }),
      rpc("dm_list", { p_user: null }).then(function(r){
        if(r.ok){
          var msgs = asArray(r.data), seen = {}, out = [];
          msgs.forEach(function(m){
            var other = (S.me && m.sender_id === S.me.id) ? m.recipient_id : m.sender_id;
            var oname = (S.me && m.sender_id === S.me.id) ? m.recipient_username : m.sender_username;
            if(other && !seen[other]){ seen[other] = 1; out.push({ user_id: other, name: oname || "?", lastBody: m.body }); }
          });
          S.convs = out;
        }
      })
    ];
    if(!light){
      ps.push(loadBoard());
      var roleP = rpc("phase2_me", {});
      ps.push(roleP);
    }
    return Promise.all(ps).then(function(){
      renderAll();
      if(S.on && S.me && (S.me.admin_role === "owner" || S.me.admin_role === "general" || S.me.admin_role === "room")){
        return rpc("admin_queue", {}).then(function(r){
          if(r.ok) S.reports = asArray(r.data);
          renderAdmin();
        });
      }
    }).then(function(){ renderAll(); });
  }
  function probe(){
    build();
    var w = W();
    if(!w){ S.checked = true; renderAll(); return Promise.resolve(); }
    var ready = w.ready && typeof w.ready.then === "function" ? w.ready : Promise.resolve();
    return ready.then(function(){
      if(w.mode() !== "server"){ S.on = false; S.checked = true; renderAll(); return; }
      return rpc("phase2_me", {}).then(function(r){
        if(r.ok && r.data && !Array.isArray(r.data)){ S.on = true; S.me = r.data; }
        else S.on = false;
        S.checked = true;
        renderAll();
        if(S.on){
          rpc("phase2_touch", {});
          return refreshAll(false);
        }
      });
    }).catch(function(){ S.checked = true; renderAll(); });
  }
  function openDm(user, name){
    S.dmUser = user; S.dmName = name || "?";
    renderDm();
    loadDmThread().then(function(){ rpc("dm_mark_read", { p_user: user }); });
    var card = $("bh2DmCard");
    if(card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function pickReport(user, name){
    var t = $("bh2RepTarget"), n = $("bh2RepTargetName");
    if(t) t.value = user || "";
    if(n) n.textContent = user ? ("المستهدف: @" + name) : "ما مختار حتى مستخدم — من لائحة الأصدقاء ولا النتائج اضغط «بلّغ».";
    var card = $("bh2ReportCard");
    if(card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest("[data-bh2-act],[data-bh2-board],#bh2SignUp,#bh2SignIn,#bh2SignOut,#bh2SearchBtn,#bh2DmSend,#bh2NotifRead,#bh2RepSend,#bh2SupSend") : null;
    if(!t) return;
    var w = W();
    if(t.id === "bh2SignUp" || t.id === "bh2SignIn"){
      if(!w){ toast("المحفظة ما محمّلاش بعد"); return; }
      var email = ($("bh2Email") || {}).value || "";
      var pass = ($("bh2Pass") || {}).value || "";
      if(!email || !pass){ toast("كتب البريد وكلمة السر"); return; }
      t.disabled = true;
      var done = function(res){
        t.disabled = false;
        var pf = $("bh2Pass"); if(pf) pf.value = "";
        if(res && res.ok){
          toast("تسجلتي ✓ مرحبا بيك فبهجاوي");
          probe();
        }else if(res && res.error === "email_confirm_required"){
          toast("Supabase طالب تأكيد البريد: شوف صندوق البريد ديالك وعاود سجل الدخول من بعد.");
        }else{
          toast("ما قدرتش نكمل: " + (res && res.error ? String(res.error).slice(0, 140) : "خطأ فالاتصال"));
        }
      };
      if(t.id === "bh2SignUp"){
        var pref = (($("bh2NamePref") || {}).value || "").trim();
        if(!pref){ var nick = ($("nickInput2") || {}).value || ""; pref = nick.trim(); }
        if(!pref) pref = email.split("@")[0];
        w.signUpEmail(email, pass, pref).then(done, function(e){ done({ ok:false, error:String(e && e.message || e) }); });
      }else{
        w.signInEmail(email, pass).then(done, function(e){ done({ ok:false, error:String(e && e.message || e) }); });
      }
      return;
    }
    if(t.id === "bh2SignOut"){
      if(w) w.signOut().then(function(){ try{ location.reload(); }catch(e){} });
      return;
    }
    if(t.id === "bh2SearchBtn"){
      var q = (($("bh2SearchQ") || {}).value || "").trim();
      var box = $("bh2SearchRes");
      if(!S.on){ toast("الخادم ما مفعّلش بعد"); return; }
      if(!q){ toast("كتب سمية المستخدم"); return; }
      rpc("user_search", { p_q: q }).then(function(r){
        if(!box) return;
        if(!r.ok){ box.innerHTML = '<p class="hint">القلب ما خدمش: ' + esc(r.error || "الخادم ما جاوبش") + '</p>'; return; }
        var arr = asArray(r.data);
        box.innerHTML = arr.length
          ? arr.map(function(u){ return '<div class="walletRow"><span>🔎</span><span>@' + esc(u.username||"?") + '</span><span style="margin-inline-start:auto">' + userBtns(u, "search") + '</span></div>'; }).join("")
          : '<p class="hint">ما لقينا حتى مستخدم بهاد السمية.</p>';
      });
      return;
    }
    if(t.dataset.bh2Board){
      S.boardKind = t.dataset.bh2Board;
      loadBoard();
      return;
    }
    if(t.id === "bh2DmSend"){
      var inp = $("bh2DmInput");
      var body = inp ? inp.value.trim() : "";
      if(!S.on || !S.dmUser || !body) return;
      rpc("dm_send", { p_to: S.dmUser, p_body: body }).then(function(r){
        if(r.ok){ inp.value = ""; loadDmThread(); }
        else toast("ما تصيفطاتش الرسالة: " + (r.error || "الخادم"));
      });
      return;
    }
    if(t.id === "bh2NotifRead"){
      rpc("notifications_mark_read", {}).then(function(){ refreshAll(true); });
      return;
    }
    if(t.id === "bh2RepSend"){
      var target = ($("bh2RepTarget") || {}).value || null;
      var reason = ($("bh2RepReason") || {}).value || "other";
      var details = ($("bh2RepDetails") || {}).value || "";
      var stt = $("bh2RepStatus");
      rpc("report_create", { p_target: target || null, p_room: (window.app && app.code) || null, p_reason: reason, p_details: details }).then(function(r){
        if(stt) stt.textContent = r.ok ? "تصيفط التبليغ للإدارة ✓ شكرا." : ("ما تصيفطش: " + (r.error || "الخادم ما جاوبش"));
      });
      return;
    }
    if(t.id === "bh2SupSend"){
      var subj = ($("bh2SupSubject") || {}).value || "";
      var bod = ($("bh2SupBody") || {}).value || "";
      var sst = $("bh2SupStatus");
      rpc("support_create", { p_subject: subj, p_body: bod, p_email: (w && w.email()) || null }).then(function(r){
        if(sst) sst.textContent = r.ok ? "تصيفطات الرسالة للدعم ✓ غادي نجاوبوك فالإشعارات ملي يكون الرد." : ("ما تصيفطاتش: " + (r.error || "الخادم ما جاوبش"));
        if(r.ok){ var a = $("bh2SupSubject"), b2 = $("bh2SupBody"); if(a) a.value = ""; if(b2) b2.value = ""; }
      });
      return;
    }
    var act = t.dataset.bh2Act, user = t.dataset.user;
    if(act === "dm"){ openDm(user, t.dataset.name || "?"); return; }
    if(act === "report"){ pickReport(user, t.dataset.name || "?"); return; }
    if(act === "add"){
      rpc("friend_request", { p_user: user }).then(function(r){
        toast(r.ok ? "تصيفط طلب الصداقة ✓" : ("ما تصيفطش: " + (r.error || "")));
        if(r.ok) refreshAll(true);
      }); return;
    }
    if(act === "accept" || act === "decline"){
      rpc("friend_respond", { p_user: user, p_accept: act === "accept" }).then(function(r){
        toast(r.ok ? (act === "accept" ? "ولّا صديق ديالك ✓" : "ترفض الطلب") : ("ما خدمش: " + (r.error || "")));
        if(r.ok) refreshAll(true);
      }); return;
    }
    if(act === "resolve"){
      rpc("admin_resolve_report", { p_id: Number(t.dataset.rep) }).then(function(r){
        toast(r.ok ? "تعلمت محلولة ✓" : ("ما خدمش: " + (r.error || "")));
        if(r.ok) refreshAll(true);
      }); return;
    }
    if(act === "ban30" || act === "banperm" || act === "unban"){
      var body = act === "unban" ? { p_user: user }
        : { p_user: user, p_reason: "قرار إدارة من طابور التبليغات", p_hours: act === "ban30" ? 720 : null };
      var fn = act === "unban" ? "admin_unban_user" : "admin_ban_user";
      rpc(fn, body).then(function(r){
        toast(r.ok ? (act === "unban" ? "تفك الحظر ✓" : "تطبّق الحظر ✓") : ("ما خدمش: " + (r.error || "")));
        if(r.ok) refreshAll(true);
      }); return;
    }
  });

  document.addEventListener("keydown", function(ev){
    if(ev.target && ev.target.id === "bh2DmInput" && ev.key === "Enter"){
      var b = $("bh2DmSend"); if(b) b.click();
    }
    if(ev.target && ev.target.id === "bh2SearchQ" && ev.key === "Enter"){
      var s = $("bh2SearchBtn"); if(s) s.click();
    }
  });

  function recordSolo(game, score, level){
    var key = String(game) + ":" + Math.floor(Number(score)||0) + ":" + Math.floor(Number(level)||1);
    var nowt = Date.now();
    if(key === S.lastSolo && nowt - S.soloAt < 8000) return;
    S.lastSolo = key; S.soloAt = nowt;
    if(!S.on) return;
    rpc("record_solo", { p_game: String(game||""), p_score: Math.floor(Number(score)||0), p_level: Math.floor(Number(level)||1) })
      .then(function(r){ if(r.ok) renderMe(); });
  }

  var booted = false;
  function boot(){
    if(booted) return; booted = true;
    build(); renderStatus();
    probe();
    setInterval(function(){
      if(!S.on) return;
      refreshAll(true);
      if(S.dmUser) loadDmThread();
    }, 25000);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.BHPhase2 = {
    state: S,
    probe: probe,
    refresh: function(){ return refreshAll(false); },
    recordSolo: recordSolo,
    isOn: function(){ return S.on; }
  };
})();
