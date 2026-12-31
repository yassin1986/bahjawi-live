/* =========================================================
   admin.js — إعدادات إدارة الموقع (معاينة خاصة، ليس منشورة)
   ---------------------------------------------------------
   صدق مهم: هذا اللوحة الآن LOCAL DEMO على هذا الجهاز.
   الأدوار كتتحفظ فـ localStorage (bj_admin_demo_v1) لكي ياسين
   يجرب الشكل والصلاحيات، ليس حماية حقيقية: أي واحد يستطيع
   يغيّر localStorage فالمتصفح الخاص به. الحماية الحقيقية كتجي
   من الخادم: جدول admin_members + RLS + دوال (SQL جاهز فـ
   database/admin-members-v1.sql) خاص ياسين يلصقو راسو فـ
   Supabase SQL Editor، وتسجيل دخول موحد (نفس auth.uid الخاص بـ
   المحفظة الخادمية). حتى يتحققو هؤلاء لا يوجد أي ادعاء حماية.
   صلاحيات المعاينة:
     owner   المالك: يغيّر الأدوار، يزيد/يزيل أعضاء، إشراف غرف.
     general مشرف عام: إشراف غرف (أزل لاعب / فرّغ مقعد)، دون أدوار.
     room    مشرف غرفة: إشراف غرف، دون تبديل أدوار.
     member  عضو: كياعرض رتبتو وحدها، ما عندو حتى زر إشراف.
   إشراف الغرفة كيمشي عبر المضيف (hostRemovePlayer / hostSeatClear
   فـ engine.js) حيت حالة الغرفة كلها عند المضيف فهذا المعمارية.
   ---------------------------------------------------------
   PHASE 1 (معاينة، دون نشر): الرتبة الذي كتفتح أفعال الغرفة فالواجهة
   ما يبقىتش تجي من هذا اللوحة المحلية. BHAdmin.myRole() يرجع غير
   الرتبة الموثقة من الخادم بـ RPC admin_my_role (نفس جلسة المحفظة)،
   وmember إلا ما توثقاتش (fail-closed). تبديل الهوية هنا كيغيّر
   غير عرض اللوحة المحلي، ما كيمنح حتى صلاحية فالغرف.
   ========================================================= */

(function(){
"use strict";

var LS_ADMIN = "bj_admin_demo_v1";

var ADMIN_ROLES = {
  owner:   { label:"المالك",     rank:4 },
  general: { label:"مشرف عام",   rank:3 },
  room:    { label:"مشرف غرفة",  rank:2 },
  member:  { label:"عضو عادي",   rank:1 }
};
var ROLE_KEYS = ["owner","general","room","member"];

function adminRoleValid(r){ return !!(r && ADMIN_ROLES[r]); }
function adminIsModeratorRole(r){ return r === "owner" || r === "general" || r === "room"; }

function adminSeed(){
  return {
    meId: "demo-yassine",
    members: [
      { id:"demo-yassine", name:"ياسين (أنت)",        role:"owner"   },
      { id:"demo-med",     name:"مشرف عام تجريبي",    role:"general" },
      { id:"demo-salma",   name:"مشرفة غرفة تجريبية", role:"room"    },
      { id:"demo-omar",    name:"عضو تجريبي",         role:"member"  }
    ],
    log: []
  };
}

var adminStore = null;
function adminFind(id, s){
  s = s || adminStore;
  if(!s) return null;
  for(var i=0;i<s.members.length;i++){ if(s.members[i].id === id) return s.members[i]; }
  return null;
}
function adminLoad(){
  if(adminStore) return adminStore;
  var o = null;
  try{ o = JSON.parse(localStorage.getItem(LS_ADMIN) || "null"); }catch(e){}
  if(!o || !o.members || !o.members.length){ o = adminSeed(); }
  o.members = o.members.filter(function(m){ return m && m.id && m.name && adminRoleValid(m.role); });
  if(!o.members.length) o = adminSeed();
  if(!adminFind(o.meId, o)) o.meId = o.members[0].id;
  if(!o.log) o.log = [];
  adminStore = o;
  return o;
}
function adminSave(){ try{ localStorage.setItem(LS_ADMIN, JSON.stringify(adminStore)); }catch(e){} }
function adminLog(text){
  var s = adminLoad();
  s.log.unshift({ text:String(text).slice(0,140), at:Date.now() });
  s.log = s.log.slice(0,8);
  adminSave();
}
function adminOwnerCount(s){
  var n = 0;
  (s || adminLoad()).members.forEach(function(m){ if(m.role === "owner") n++; });
  return n;
}
function adminMyMember(){ var s = adminLoad(); return adminFind(s.meId, s); }
function adminMyRole(){ var m = adminMyMember(); return m ? m.role : "member"; }

/* الرتبة الموثقة من الخادم (Phase 1): admin_my_role كيرجع رتبة
   صاحب الجلسة الحالي من admin_members. دون جلسة خادم ولا رد صالح،
   كنيبقون member (fail-closed) حتى يأعد المحفظة التحقق. */
var adminServerRoleState = { role:"member", verified:false, uid:null, promise:null };
function adminServerRole(){ return adminServerRoleState.verified ? adminServerRoleState.role : "member"; }
function adminRefreshServerRole(){
  try{
    var W = window.BahjawiServerWallet;
    if(!W || typeof W.rpc !== "function" || W.mode() !== "server"){
      adminServerRoleState = { role:"member", verified:false, uid:null, promise:null };
      return Promise.resolve("member");
    }
    var uid = (typeof W.userId === "function") ? W.userId() : null;
    if(adminServerRoleState.uid === uid && adminServerRoleState.promise) return adminServerRoleState.promise;
    if(adminServerRoleState.uid === uid && adminServerRoleState.verified) return Promise.resolve(adminServerRoleState.role);
    var st = { role:"member", verified:false, uid:uid, promise:null };
    var pr = W.rpc("admin_my_role", {}).then(function(r){
      var role = (r && r.ok) ? (Array.isArray(r.data) ? r.data[0] : r.data) : null;
      if(adminRoleValid(role)){ st.role = role; st.verified = true; }
      if(adminServerRoleState.uid === uid) adminServerRoleState = st;
      try{ if(typeof paint === "function") paint(); }catch(e){}
      try{ adminRender(); }catch(e){}
      return adminServerRole();
    }).catch(function(){
      if(adminServerRoleState.uid === uid) adminServerRoleState = st;
      return "member";
    });
    st.promise = pr;
    adminServerRoleState = st;
    return pr;
  }catch(e){ return Promise.resolve("member"); }
}

function adminCanModerateRoom(){
  try{ if(typeof app !== "undefined" && app && app.isHost) return true; }catch(e){}
  return adminIsModeratorRole(adminServerRole());
}
function adminMyWalletUid(){
  try{ if(window.BahjawiServerWallet && BahjawiServerWallet.userId) return BahjawiServerWallet.userId() || null; }catch(e){}
  return null;
}
/* v3: نفس UID الجلسة الحقيقية (auth.uid) - هو اللي كيتقارن في الخادم
   مع الفاعل الخاص بـ الـproof. ما كنجيبوهش من أي ادعاء الخاص بـ الغرفة. */
function adminMyAuthUid(){ return adminMyWalletUid(); }

/* v3: إثبات إشراف من الخادم، مرة وحدة، مربوط بـauth.uid ديال المرسل.
   الخادم ما كيعطيه غير للمشرفين الحقيقيين بجلسّتهم. المضيف كيستهلكو
   فأول تحقق، فالnonce المسروق/المنسوخ ما كينفعش مرة أخرى. */
function adminRequestProof(){
  try{
    var W = window.BahjawiServerWallet;
    if(!W || typeof W.rpc !== "function" || W.mode() !== "server") return Promise.resolve(null);
    return W.rpc("admin_request_proof", {}).then(function(r){
      if(!r || !r.ok) return null;
      var d = Array.isArray(r.data) ? r.data[0] : r.data;
      return (d && d.nonce) ? d : null;
    }).catch(function(){ return null; });
  }catch(e){ return Promise.resolve(null); }
}

/* طلب إشراف كيمشي للمضيف: هو اللي كينفذ (بلا ما الغشاش يفرض راسو مباشرة في المعاينة) */
function adminRequestRemovePlayer(id){
  if(!id) return false;
  try{
    if(typeof app !== "undefined" && app && app.isHost && typeof hostRemovePlayer === "function"){
      return !!hostRemovePlayer(id);
    }
    if(!adminIsModeratorRole(adminServerRole())) return false;
    adminRequestProof().then(function(pr){
      if(typeof send !== "function") return;
      send({ t:"adminRemove", from:app.peerId, target:id, wu:adminMyAuthUid(), proof:(pr && pr.nonce) || null, proofActor:(pr && pr.actor) || null });
    });
    return true;
  }catch(e){}
  return false;
}
function adminRequestClearSeat(i){
  try{
    if(typeof app !== "undefined" && app && app.isHost && typeof hostSeatClear === "function"){
      hostSeatClear(i); return true;
    }
    if(!adminIsModeratorRole(adminServerRole())) return false;
    adminRequestProof().then(function(pr){
      if(typeof send !== "function") return;
      send({ t:"adminSeatClear", from:app.peerId, idx:i, wu:adminMyAuthUid(), proof:(pr && pr.nonce) || null, proofActor:(pr && pr.actor) || null });
    });
    return true;
  }catch(e){}
  return false;
}

function adminRequestMoveSeat(fromIdx,toIdx,targetId){
  var fi=Number(fromIdx), ti=Number(toIdx);
  if(!(fi>=0&&ti>=0&&targetId)) return false;
  try{
    if(typeof app!=="undefined" && app && app.isHost && typeof hostMoveSeat==="function"){ return !!hostMoveSeat(fi,ti); }
    if(!adminIsModeratorRole(adminServerRole())) return false;
    adminRequestProof().then(function(pr){
      if(typeof send!=="function") return;
      send({ t:"adminSeatMove", from:app.peerId, fromIdx:fi, toIdx:ti, target:targetId, wu:adminMyAuthUid(), proof:(pr && pr.nonce) || null, proofActor:(pr && pr.actor) || null });
    });
    return true;
  }catch(e){}
  return false;
}

function escA(s){
  if(typeof esc === "function") return esc(s);
  return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; });
}
function adminRoleOptions(sel){
  return ROLE_KEYS.map(function(r){
    return '<option value="' + r + '"' + (r === sel ? " selected" : "") + '>' + escA(ADMIN_ROLES[r].label) + '</option>';
  }).join("");
}
function adminTick(b){ return b ? '<span class="adminYes">✓</span>' : '<span class="adminNo">—</span>'; }

function adminRender(){
  var box = (typeof document !== "undefined") ? document.getElementById("adminCard") : null;
  if(!box) return;
  var s = adminLoad();
  var me = adminMyMember();
  var myRole = me ? me.role : "member";
  var isOwner = myRole === "owner";
  var canMod = adminIsModeratorRole(myRole);

  var h = "";
  h += '<div class="adminHead"><span class="label">🛡️ إدارة الموقع</span>' +
       '<span class="adminBadge">معاينة محلية</span></div>';
  h += '<div class="adminWarn">⚠️ <b>وضع محلي تجريبي</b> — الأدوار هنا محفوظة في هذا المتصفح فقط، وليست محمية من الخادم بعد. حتى تُفعَّل حماية الخادم، هذه اللوحة للتجربة فقط.</div>';

  /* أنا دابا — مبدّل تجريبي باش ياسين يجرب كل صلاحية */
  h += '<div class="adminRow">';
  h += '<label class="adminLb" for="adminPersonaSel">أنا الآن (للتجربة)</label>';
  h += '<select id="adminPersonaSel" class="adminSel">';
  s.members.forEach(function(m){
    h += '<option value="' + escA(m.id) + '"' + (m.id === s.meId ? " selected" : "") + '>' + escA(m.name) + ' — ' + escA(ADMIN_ROLES[m.role].label) + '</option>';
  });
  h += '</select></div>';
  h += '<p class="hint" style="margin:4px 0 0">هذا التبديل يغيّر العرض المحلي في هذه اللوحة فقط، ولا يمنح أي صلاحية في الغرفة. صلاحية الغرفة تأتي من الرتبة الموثقة من الخادم.</p>';
  var srvRole = adminServerRole();
  h += '<div class="adminMeLine">رتبتي التجريبية هنا: <b>' + escA(ADMIN_ROLES[myRole].label) + '</b>' +
       ' · الرتبة الموثقة من الخادم الآن: <b>' + escA(ADMIN_ROLES[srvRole].label) + '</b>' +
       (adminServerRoleState.verified ? '' : ' (ما توثقاتش بعد من الخادم)') +
       (adminIsModeratorRole(srvRole) ? ' · أفعال الإشراف في الغرفة مفتوحة لك في الواجهة، والمضيف يتحقق في الخادم قبل التنفيذ' : ' · ليس لديك أي فعل إشراف في الغرفة من هذا الحساب') + '</div>';

  /* اللائحة */
  h += '<div class="gap"></div><span class="label">أعضاء الإدارة (تجريبيين)</span>';
  if(!isOwner) h += '<p class="hint" style="margin:4px 0 0">غير المالك يستطيع يغيّر الأدوار ويزيد/يزيل أعضاء.</p>';
  s.members.forEach(function(m){
    var selfRow = m.id === s.meId;
    h += '<div class="adminMemberRow' + (selfRow ? " me" : "") + '">' +
         '<span class="adminMemberAv" aria-hidden="true">' + escA((m.name || "?").trim().charAt(0)) + '</span>' +
         '<span class="adminMemberName">' + escA(m.name) + (selfRow ? ' <em>(أنت تجريبياً)</em>' : "") + '</span>' +
         '<select class="adminSel adminRoleSel" data-admin-role="' + escA(m.id) + '"' + (isOwner ? "" : " disabled") + ' aria-label="رتبة ' + escA(m.name) + '">' + adminRoleOptions(m.role) + '</select>' +
         '<button class="btn ghost sm" type="button" data-admin-del="' + escA(m.id) + '"' + (isOwner && !selfRow ? "" : " disabled") + '>أزل</button>' +
         '</div>';
  });

  /* زيادة عضو تجريبي */
  h += '<div class="adminAddRow">';
  h += '<input type="text" id="adminNewName" maxlength="24" placeholder="اسم عضو تجريبي جديد" autocomplete="off"' + (isOwner ? "" : " disabled") + '>';
  h += '<select id="adminNewRole" class="adminSel" aria-label="رتبة العضو الجديد"' + (isOwner ? "" : " disabled") + '>' + adminRoleOptions("member") + '</select>';
  h += '<button class="btn sm" type="button" id="adminAddBtn"' + (isOwner ? "" : " disabled") + '>أضف عضو</button>';
  h += '</div>';
  h += '<p class="hint" style="margin:4px 0 0">في النسخة الحية، يأتي العضو الحقيقي بحسابه (auth user id من Supabase)، وليس باسم مدخل يدوياً — هذه فقط لتجربة اللوحة.</p>';

  /* مصفوفة الصلاحيات — غير اللي خدام فعلاً في المعاينة */
  h += '<div class="gap"></div><span class="label">ما تستطيع كل رتبة (في المعاينة)</span>';
  h += '<table class="adminMatrix"><thead><tr><th>الصلاحية</th><th>المالك</th><th>مشرف عام</th><th>مشرف غرفة</th><th>عضو</th></tr></thead><tbody>';
  h += '<tr><td>تبديل الأدوار + زيادة/حذف أعضاء</td><td>' + adminTick(true) + '</td><td>' + adminTick(false) + '</td><td>' + adminTick(false) + '</td><td>' + adminTick(false) + '</td></tr>';
  h += '<tr><td>أزل لاعب من الغرفة (عبر المضيف)</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td><td>' + adminTick(false) + '</td></tr>';
  h += '<tr><td>فرّغ مقعد ميك (عبر المضيف)</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td><td>' + adminTick(false) + '</td></tr>';
  h += '<tr><td>ياعرض رتبتو فاللوحة</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td><td>' + adminTick(true) + '</td></tr>';
  h += '</tbody></table>';
  h += '<p class="hint" style="margin:6px 0 0">ما زال ما يعمل فهذا المعاينة: إسكات/منع الكلام من الخادم، بداية الألعاب للمشرف، قفل الغرف، وتغيير العملات. هؤلاء للمرحلة الخادمية الجاية، ما كندّعيهمش الآن.</p>';

  /* السجل المحلي */
  if(s.log && s.log.length){
    h += '<div class="gap"></div><span class="label">آخر التبديلات (محلي)</span><ul class="adminLog">';
    s.log.slice(0,5).forEach(function(e){ h += '<li>' + escA(e.text) + '</li>'; });
    h += '</ul>';
  }

  h += '<div class="gap"></div><button class="btn ghost sm" type="button" id="adminResetBtn">أعد الأمثلة التجريبية</button>';
  h += '<p class="hint" style="margin:6px 0 0">الأساس الخاص بـ هذا المعاينة: إصلاح المقعد الميت (ghostseat2) فوق الحي 8cb6506، دون نشر. الحي باقي دون تغيير حتى تقول «انشر».</p>';

  box.innerHTML = h;

  var persona = box.querySelector("#adminPersonaSel");
  if(persona) persona.addEventListener("change", function(){
    var s2 = adminLoad();
    if(!adminFind(persona.value, s2)) return;
    s2.meId = persona.value;
    adminSave();
    adminLog("تبديلت الهوية التجريبية لـ" + adminFind(persona.value, s2).name);
    adminRender();
    try{ if(typeof paint === "function") paint(); }catch(e){}
    try{ if(typeof showToast === "function") showToast("وليت تجريبياً: " + ADMIN_ROLES[adminMyRole()].label); }catch(e){}
  });

  Array.prototype.forEach.call(box.querySelectorAll("[data-admin-role]"), function(sel){
    sel.addEventListener("change", function(){
      var s2 = adminLoad();
      if(adminMyRole() !== "owner"){ adminRender(); return; }
      var m = adminFind(sel.getAttribute("data-admin-role"), s2);
      if(!m) return;
      var nr = sel.value;
      if(!adminRoleValid(nr)){ adminRender(); return; }
      if(m.role === "owner" && nr !== "owner" && adminOwnerCount(s2) <= 1){
        adminRender();
        try{ if(typeof showToast === "function") showToast("ما يستطيعش يأُزيل آخر مالك"); }catch(e){}
        return;
      }
      var old = ADMIN_ROLES[m.role].label;
      m.role = nr;
      adminSave();
      adminLog(m.name + ": " + old + " ← " + ADMIN_ROLES[nr].label);
      adminRender();
      try{ if(typeof paint === "function") paint(); }catch(e){}
    });
  });

  Array.prototype.forEach.call(box.querySelectorAll("[data-admin-del]"), function(b){
    b.addEventListener("click", function(){
      var s2 = adminLoad();
      if(adminMyRole() !== "owner") return;
      var id = b.getAttribute("data-admin-del");
      var m = adminFind(id, s2);
      if(!m || id === s2.meId) return;
      if(m.role === "owner" && adminOwnerCount(s2) <= 1){
        try{ if(typeof showToast === "function") showToast("ما يستطيعش يأُزيل آخر مالك"); }catch(e){}
        return;
      }
      s2.members = s2.members.filter(function(x){ return x.id !== id; });
      adminSave();
      adminLog("أُزيل العضو التجريبي: " + m.name);
      adminRender();
    });
  });

  var addBtn = box.querySelector("#adminAddBtn");
  if(addBtn) addBtn.addEventListener("click", function(){
    var s2 = adminLoad();
    if(adminMyRole() !== "owner") return;
    var inp = box.querySelector("#adminNewName");
    var rsel = box.querySelector("#adminNewRole");
    var nm = inp ? String(inp.value || "").trim().slice(0,24) : "";
    if(!nm){ try{ if(typeof showToast === "function") showToast("اكتب اسم العضو التجريبي"); }catch(e){} return; }
    var nr = rsel && adminRoleValid(rsel.value) ? rsel.value : "member";
    var nid = "demo-" + Date.now().toString(36) + Math.floor(Math.random()*999);
    s2.members.push({ id:nid, name:nm, role:nr });
    adminSave();
    adminLog("تزاد عضو تجريبي: " + nm + " (" + ADMIN_ROLES[nr].label + ")");
    adminRender();
  });

  var resetBtn = box.querySelector("#adminResetBtn");
  if(resetBtn) resetBtn.addEventListener("click", function(){
    adminStore = adminSeed();
    adminSave();
    adminRender();
    try{ if(typeof paint === "function") paint(); }catch(e){}
  });
}

/* الواجهة اللي كيستعملها engine.js للصلاحيات والأزرار */
window.BHAdmin = {
  roles: ADMIN_ROLES,
  isModeratorRole: adminIsModeratorRole,
  roleValid: adminRoleValid,
  myRole: adminServerRole,
  myRoleVerified: function(){ return !!adminServerRoleState.verified; },
  refreshServerRole: adminRefreshServerRole,
  demoRole: adminMyRole,
  myMember: adminMyMember,
  canModerateRoom: adminCanModerateRoom,
  roleLabel: function(r){ return adminRoleValid(r) ? ADMIN_ROLES[r].label : ADMIN_ROLES.member.label; },
  requestRemovePlayer: adminRequestRemovePlayer,
  requestProof: adminRequestProof,
  myAuthUid: adminMyAuthUid,
  requestClearSeat: adminRequestClearSeat,
  requestMoveSeat: adminRequestMoveSeat,
  render: adminRender,
  _load: adminLoad
};

/* رسم أولي إلا كانت اللوحة موجودة (renderMeTab كيعاود يرسم ملي كتتحل «أنا») */
try{ adminRender(); }catch(e){}
try{ adminRefreshServerRole(); }catch(e){}
})();
