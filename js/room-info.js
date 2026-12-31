/* RI1231: معلومات الغرفة للمشرف — مدخلها لمسة شريط الغرفة الفوق (.rwHost).
   الحفظ الحقيقي: الحالة st.roomInfo عند المضيف (snapshot كيتذاع لجميع الأعضاء،
   وكيتحفظ عند المضيف فالجهاز). المشرف غير المضيف كيصيفط طلب فيه إثبات خادمي
   مرة وحدة (admin_request_proof) والمضيف كيتحقق من الخادم قبل الحفظ.
   قائمة الحظر st.banned عند المضيف. بلا SQL وبلا مساس بالصوت. */
(function(){
"use strict";
if(window.BHRoomInfo) return;

var IMG = {
  atay:"assets/rooms/atay.jpg", dahk:"assets/rooms/dahk.jpg", gnawa:"assets/rooms/gnawa.jpg",
  sahra:"assets/rooms/sahra.jpg", saha:"assets/rooms/saha.jpg", quiz:"assets/rooms/quiz.jpg",
  palace:"assets/gifts/palace.webp", zellige:"assets/gifts/zellige.webp"
};
var COVERS = [["","الافتراضي"],["atay","أتاي ونقاش"],["dahk","ضحك وسوالف"],["gnawa","غناوة"],["sahra","سهرة"],["saha","حكايات"],["quiz","مسابقات"],["palace","القصر"],["zellige","الزليج"]];
var DECORS = [["","بدون زخرفة"],["palace","القصر"],["zellige","الزليج المغربي"],["atay","أتاي"],["sahra","السهرة"],["gnawa","غناوة"],["dahk","ضحك"]];
var DECORS_NEUTRAL = [["","بدون زخرفة"],["palace","القصر"],["zellige","الزليج"],["atay","جلسة وسوالف"],["sahra","ليلة تحت النجوم"],["gnawa","طرب"],["dahk","ضحك وسوالف"]];
var STYLES = [["chat","غرفة الدردشة"],["games","غرفة الألعاب"],["radio","غرفة موسيقى وراديو"]];
var COUNTRIES = [["MA","المغرب","🇲🇦"],["DZ","الجزائر","🇩🇿"],["TN","تونس","🇹🇳"],["LY","ليبيا","🇱🇾"],["MR","موريتانيا","🇲🇷"],["EG","مصر","🇪🇬"],["SD","السودان","🇸🇩"],["SA","السعودية","🇸🇦"],["AE","الإمارات","🇦🇪"],["QA","قطر","🇶🇦"],["KW","الكويت","🇰🇼"],["BH","البحرين","🇧🇭"],["OM","عُمان","🇴🇲"],["JO","الأردن","🇯🇴"],["LB","لبنان","🇱🇧"],["SY","سوريا","🇸🇾"],["IQ","العراق","🇮🇶"],["PS","فلسطين","🇵🇸"],["YE","اليمن","🇾🇪"],["KM","جزر القمر","🇰🇲"],["DJ","جيبوتي","🇩🇯"],["SO","الصومال","🇸🇴"]];

function E(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
function $(id){ return document.getElementById(id); }
function defaults(){ return { name:"", topic:"", announce:"", cover:"", decor:"", style:"chat", country:"MA", privateRoom:false }; }
function st(){ try{ return (typeof app!=="undefined"&&app)?app.st:null; }catch(e){ return null; } }
function riObj(){ var s=st(); return s?(s.roomInfo||null):null; }
function ri(){ var s=st(); if(!s) return defaults(); if(!s.roomInfo) s.roomInfo=defaults(); var d=defaults(),o=s.roomInfo; for(var k in d){ if(o[k]===undefined) o[k]=d[k]; } return o; }
function inList(list,v){ for(var i=0;i<list.length;i++){ if(list[i][0]===v) return list[i]; } return null; }
function styleLabel(id){ var x=inList(STYLES,id); return x?x[1]:"غرفة الدردشة"; }
function countryOf(id){ return inList(COUNTRIES,id)||COUNTRIES[0]; }
function coverImg(){ var r=riObj(),id=r&&r.cover; if(id&&IMG[id]) return IMG[id]; try{ if(typeof UX_ROOM_IMGS!=="undefined"&&app.code&&UX_ROOM_IMGS[app.code]) return UX_ROOM_IMGS[app.code]; }catch(e){} return ""; }
function readyTitle(){ try{ if(typeof READY_ROOMS!=="undefined"&&app.code){ for(var i=0;i<READY_ROOMS.length;i++){ if(READY_ROOMS[i].code===app.code) return READY_ROOMS[i].title; } } }catch(e){} return ""; }
function hostName(){ try{ var s=st(); if(s&&s.hostId&&typeof findPlayer==="function"){ var p=findPlayer(s.hostId); if(p&&p.name) return p.name; } }catch(e){} return ""; }
function title(){ var r=ri(); return r.name||readyTitle()||hostName()||(typeof app!=="undefined"&&app.nick)||"غرفتي"; }
function headTitle(){ return title()+(ri().privateRoom?" 🔒":""); }
function isSupervisor(){ try{ if(typeof app!=="undefined"&&app&&app.isHost) return true; if(window.BHAdmin&&BHAdmin.canModerateRoom&&BHAdmin.canModerateRoom()) return true; }catch(e){} return false; }
function banned(){ var s=st(); return (s&&s.banned)||{}; }
function myWallet(){ try{ if(typeof myAuthUid==="function") return myAuthUid()||null; }catch(e){} return null; }
function bannedSelf(){ var b=banned(),id=""; try{ id=app.peerId||""; }catch(e){} if(id&&b[id]) return true; var w=myWallet(); if(w){ for(var k in b){ if(b[k]&&b[k].wallet===w) return true; } } return false; }
function sanitize(p){ var o={}; if(!p||typeof p!=="object") return o;
  if(typeof p.name==="string") o.name=p.name.trim().slice(0,30);
  if(typeof p.topic==="string") o.topic=p.topic.trim().slice(0,60);
  if(typeof p.announce==="string") o.announce=p.announce.trim().slice(0,300);
  if(typeof p.cover==="string"&&inList(COVERS,p.cover)) o.cover=p.cover;
  if(typeof p.decor==="string"&&inList(DECORS,p.decor)) o.decor=p.decor;
  if(typeof p.style==="string"&&inList(STYLES,p.style)) o.style=p.style;
  if(typeof p.country==="string"&&inList(COUNTRIES,p.country)) o.country=p.country;
  if(typeof p.privateRoom==="boolean") o.privateRoom=p.privateRoom;
  return o; }
function toast(m){ try{ if(typeof showToast==="function") showToast(m); }catch(e){} }
function applyLocal(patch){ try{ if(typeof app==="undefined"||!app.isHost||!app.st) return false; var p=sanitize(patch),r=ri(); for(var k in p) r[k]=p[k]; app.st.roomInfo=r; if(!app.st.banned) app.st.banned={}; if(typeof broadcastState==="function") broadcastState(); try{ if(typeof lobbyAnnounce==="function") lobbyAnnounce(); }catch(e){} renderHeadBits(); renderPage(); return true; }catch(e){ return false; } }
function sendReq(patch,unbanId){ try{
  if(!window.BHAdmin||!BHAdmin.isModeratorRole||!BHAdmin.isModeratorRole(BHAdmin.myRole())){ toast("ليس لديك صلاحية المشرف"); return false; }
  var msg={ t:"roomInfoReq", from:app.peerId, patch:sanitize(patch||{}), wu:null, proof:null, proofActor:null };
  if(unbanId) msg.unban=String(unbanId).slice(0,64);
  var done=function(pr){ msg.proof=(pr&&pr.nonce)?pr.nonce:null; msg.proofActor=(pr&&pr.actor)?pr.actor:null; try{ msg.wu=BHAdmin.myAuthUid?BHAdmin.myAuthUid():myWallet(); }catch(e){} if(typeof send==="function") send(msg); toast("تصيفط الطلب، المضيف غادي يتحقق ويحفظ"); };
  if(BHAdmin.requestProof) BHAdmin.requestProof().then(done).catch(function(){ done(null); }); else done(null);
  return true; }catch(e){ return false; } }
function submitPatch(patch,unbanId){ if(typeof app!=="undefined"&&app.isHost){ if(unbanId){ var s=st(); if(s&&s.banned&&s.banned[unbanId]){ delete s.banned[unbanId]; if(typeof broadcastState==="function") broadcastState(); renderPage(); toast("تم فك الحظر"); return true; } toast("هاد المحظور ما بقاش"); return false; } return applyLocal(patch); } return sendReq(patch,unbanId); }
function hostOnReq(m){ try{ if(typeof app==="undefined"||!app.isHost||!app.st||!m) return; var from=m.from;
  var verify=(typeof adminVerifySenderRole==="function")?adminVerifySenderRole:null;
  if(!verify){ if(typeof send==="function") send({t:"toast",to:from,msg:"التحقق من المشرف غير متوفر"}); return; }
  var uid=null; try{ uid=(typeof adminSenderUid==="function")?adminSenderUid(m):m.wu; }catch(e){ uid=m.wu; }
  verify(uid,m.proof||null,m.proofActor||null).then(function(role){ if(!app.isHost||!app.st) return;
    if(!role){ if(typeof send==="function") send({t:"toast",to:from,msg:"ليس لديك صلاحية المشرف"}); return; }
    if(m.unban){ if(app.st.banned) delete app.st.banned[String(m.unban).slice(0,64)]; if(typeof broadcastState==="function") broadcastState(); try{ if(typeof lobbyAnnounce==="function") lobbyAnnounce(); }catch(e){} renderPage(); }
    else applyLocal(m.patch||{});
    if(typeof send==="function") send({t:"toast",to:from,msg:m.unban?"تم فك الحظر":"تم حفظ معلومات الغرفة"});
  }); }catch(e){} }

var _wasBanned=false,_prevChatDis=false,_prevSendDis=false;
function renderHeadBits(){ try{
  if(typeof app==="undefined"||!app.code) return;
  var r=ri();
  var nm=$("rwHostName"); if(nm) nm.textContent=headTitle();
  var av=$("rwHostAv"),ci=coverImg();
  if(av){ if(ci) av.innerHTML='<img class="riCoverImg" src="'+E(ci)+'" alt="">'; else if(av.querySelector("img")) av.textContent=(hostName()||app.nick||"ب").slice(0,1); }
  var tp=$("rwTopic");
  if(tp){ if(r.topic){ tp.textContent=r.topic; tp.hidden=false; } else if(isSupervisor()){ tp.textContent="انقر لإضافة موضوع الغرفة"; tp.hidden=false; } else { tp.textContent=""; tp.hidden=true; } }
  var bs=bannedSelf();
  var an=$("roomAnnounce"),bnr=$("roomBanner");
  if(!an&&bnr){ an=document.createElement("div"); an.id="roomAnnounce"; bnr.appendChild(an); }
  else if(an&&bnr&&an.parentNode!==bnr){ bnr.appendChild(an); }
  if(an){ if(bs){ an.hidden=false; an.className="riAnnounce riBanned"; an.textContent="تم حظرك من هذه الغرفة من طرف المشرف."; }
    else if(r.announce){ an.hidden=false; an.className="riAnnounce"; an.textContent="📢 "+r.announce; }
    else { an.hidden=true; an.textContent=""; } }
  var ci2=$("chatInput"),cs=$("chatSendBtn");
  if(bs&&!_wasBanned){ _prevChatDis=ci2?!!ci2.disabled:false; _prevSendDis=cs?!!cs.disabled:false; if(ci2)ci2.disabled=true; if(cs)cs.disabled=true; }
  else if(!bs&&_wasBanned){ if(ci2)ci2.disabled=_prevChatDis; if(cs)cs.disabled=_prevSendDis; }
  _wasBanned=bs;
  var vr=$("vRoom");
  if(vr){ var dg=r.decor&&IMG[r.decor]; if(dg){ vr.style.setProperty("--ri-decor",'url("'+dg+'")'); vr.classList.add("riHasDecor"); } else { vr.classList.remove("riHasDecor"); vr.style.removeProperty("--ri-decor"); } }
}catch(e){} }

function copyCode(){ var code=""; try{ code=app.code||""; }catch(e){} if(!code) return;
  var done=function(){ toast("تنسخ كود الغرفة"); };
  var fallback=function(){ try{ var ta=document.createElement("textarea"); ta.value=code; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); done(); }catch(e){ toast(code); } };
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done,function(){ fallback(); }); else fallback(); }

var riEdit=null, riViewMode="main";
function fmtDate(at){ try{ var d=new Date(at); if(isNaN(d.getTime())) return ""; var p=function(n){ return (n<10?"0":"")+n; }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()); }catch(e){ return ""; } }
function galHtml(list,cur,attr){ var h='<div class="riGal">';
  list.forEach(function(x){ var id=x[0],lb=x[1],img=IMG[id],on=(id===cur)?' on':"";
    h+='<button type="button" class="riThumb'+on+'" data-'+attr+'="'+E(id)+'">';
    h+= img?('<img src="'+E(img)+'" alt="" loading="lazy">'):('<span class="ph">🎙️</span>');
    h+='<small>'+E(lb)+'</small></button>'; });
  return h+"</div>"; }
function editorHtml(key){ var r=ri();
  if(key==="cover") return '<div class="riEdit">'+galHtml(COVERS,r.cover,"ri-cover")+'</div>';
  if(key==="decor"){ var _nonMA=(r.country&&r.country!=="MA"); var _dl=_nonMA?DECORS_NEUTRAL:DECORS; var _dh=_nonMA?'<p class="hint" style="margin:0 0 8px">خلفية غرفتك كما تختارها أنت — لا تُفرض عليها زخرفة بلدٍ آخر.</p>':'<p class="hint" style="margin:0 0 8px">خلفية الغرفة تتغير لجميع الأعضاء الآن.</p>'; return '<div class="riEdit">'+_dh+galHtml(_dl,r.decor,"ri-decor")+'</div>'; }
  if(key==="name") return '<div class="riEdit"><input type="text" id="riNameIn" maxlength="30" value="'+E(r.name)+'" placeholder="اسم الغرفة" autocomplete="off"><div class="riBtns"><button type="button" class="btn sm primary" data-ri-save="name">حفظ</button></div></div>';
  if(key==="topic") return '<div class="riEdit"><input type="text" id="riTopicIn" maxlength="60" value="'+E(r.topic)+'" placeholder="موضوع الغرفة" autocomplete="off"><div class="riBtns"><button type="button" class="btn sm primary" data-ri-save="topic">حفظ</button></div></div>';
  if(key==="announce") return '<div class="riEdit"><textarea id="riAnnIn" maxlength="300" rows="3" placeholder="إعلان الغرفة…">'+E(r.announce)+'</textarea><div class="riBtns"><button type="button" class="btn sm primary" data-ri-save="announce">حفظ</button><button type="button" class="btn sm ghost" data-ri-clear="announce">مسح الإعلان</button></div></div>';
  if(key==="style") return '<div class="riEdit"><div class="riChips">'+STYLES.map(function(x){ return '<button type="button" class="riChip'+(x[0]===r.style?" on":"")+'" data-ri-style="'+E(x[0])+'">'+E(x[1])+'</button>'; }).join("")+'</div></div>';
  if(key==="country") return '<div class="riEdit"><div class="riChips">'+COUNTRIES.map(function(x){ return '<button type="button" class="riChip'+(x[0]===r.country?" on":"")+'" data-ri-country="'+E(x[0])+'">'+E(x[2])+" "+E(x[1])+'</button>'; }).join("")+'</div></div>';
  if(key==="rid") return '<div class="riEdit"><div class="riBtns" style="margin-top:0"><button type="button" class="btn sm primary" data-ri-copy>نسخ الكود</button><button type="button" class="btn sm ghost" data-ri-share>شارك الغرفة</button></div><p class="hint" style="margin:8px 0 0">الدخول بهاد الكود — حتى الغرفة الخاصة كتدخل بالكود.</p></div>';
  return ""; }
function rowHtml(key,label,valHtml,sup){ var arr=sup?'<span class="riArr">‹</span>':"";
  if(sup) return '<button type="button" class="riRow" data-ri-row="'+E(key)+'"><span>'+E(label)+'</span><span class="riVal">'+valHtml+arr+'</span></button>';
  return '<div class="riRow riRowStatic"><span>'+E(label)+'</span><span class="riVal">'+valHtml+'</span></div>'; }
function withEditor(key,row){ return (riEdit===key)?row+editorHtml(key):row; }

function renderPage(){ try{
  var view=$("roomInfoView"),body=$("riBody"); if(!view||!body||view.hidden) return;
  var r=ri(),sup=isSupervisor(),ban=banned();
  if(riViewMode==="ban"){ var ids=Object.keys(ban),h='<button type="button" class="btn ghost sm" data-ri-banback style="margin-bottom:10px">‹ رجوع لمعلومات الغرفة</button><h3 style="margin:0 0 10px">قائمة الحظر</h3>';
    if(!ids.length) h+='<p class="hint">لا يوجد محظورون في هذه الغرفة.</p>';
    ids.forEach(function(id){ var b=ban[id]||{}; h+='<div class="riBanRow"><span><b>'+E(b.name||"عضو سابق")+'</b><small style="display:block;color:var(--muted)">'+E(fmtDate(b.at))+'</small></span>'+(sup?'<button type="button" class="btn sm ghost" data-ri-unban="'+E(id)+'">فك الحظر</button>':"")+'</div>'; });
    h+='<p class="hint">الحظر كيمنع هاد الهوية من الرجوع والمراسلة فهاد الغرفة. الحظر المرتبط بالحساب نهائياً يحتاج تفعيل خادمي منفصل.</p>';
    body.innerHTML=h; return; }
  var ci=coverImg();
  var thumb=ci?'<img class="riThumbImg" src="'+E(ci)+'" alt="">':'<span>🎙️</span>';
  var ctry=countryOf(r.country);
  var banN=Object.keys(ban).length;
  var privVal=sup?'<span class="switch" data-ri-priv role="switch" aria-checked="'+(r.privateRoom?"true":"false")+'" tabindex="0"><span class="tg" aria-hidden="true"></span></span>':(r.privateRoom?"خاصة 🔒":"عامة");
  var h='';
  h+=withEditor("cover",rowHtml("cover","غطاء الغرفة",thumb,sup));
  h+=withEditor("rid",rowHtml("rid","معرف الغرفة",'<span dir="ltr">'+E(app.code||"")+'</span>',true));
  if(sup||r.name) h+=withEditor("name",rowHtml("name","اسم الغرفة",E(r.name||title()),sup));
  if(sup||r.announce) h+=withEditor("announce",rowHtml("announce","إعلان الغرفة",E(r.announce?r.announce.slice(0,26)+(r.announce.length>26?"…":""):"لا يوجد إعلان"),sup));
  h+=withEditor("style",rowHtml("style","نمط الغرفة",E(styleLabel(r.style)),sup));
  if(sup||r.topic) h+=withEditor("topic",rowHtml("topic","موضوع الغرفة",E(r.topic||"بدون موضوع"),sup));
  h+=withEditor("decor",rowHtml("decor","زخرفة الغرفة — خلفية الغرفة",(r.decor?'<img class="riThumbImg" src="'+E(IMG[r.decor]||"")+'" alt="">':"الافتراضية"),sup));
  if(sup) h+='<div class="riRow riRowStatic"><span>غرفة خاصة</span><span class="riVal">'+privVal+'</span></div><p class="hint" style="margin:-2px 2px 10px">الغرفة الخاصة ما كتبانش فالقائمة، والدخول ليها بالكود فقط.</p>';
  else h+=rowHtml("priv","غرفة خاصة",privVal,false);
  h+=withEditor("country",rowHtml("country","دولة الغرفة",E(ctry[2])+" "+E(r.country==="MA"&&!riObj().country?"المغرب":ctry[1]),sup));
  if(sup) h+=rowHtml("ban","قائمة الحظر",banN?String(banN)+" محظور":"فارغة",true);
  h+='<p class="hint" style="margin-top:10px">'+(sup?"كل تعديل كيتحفظ فحالة الغرفة وكيوصل لجميع الأعضاء فالحين، وكيبقى محفوظ عند المضيف.":"تعديل معلومات الغرفة للمشرف فقط.")+'</p>';
  body.innerHTML=h;
}catch(e){} }

function openInfo(){ try{ if(typeof app==="undefined"||!app.code) return; riViewMode="main"; renderHeadBits();
  var vr=$("vRoom"),view=$("roomInfoView");
  if(vr) vr.classList.add("roomInfoOpen"); if(view) view.hidden=false;
  renderPage(); try{ window.scrollTo(0,0); }catch(e){} }catch(e){} }
function closeInfo(){ try{ var vr=$("vRoom"),view=$("roomInfoView");
  if(vr) vr.classList.remove("roomInfoOpen"); if(view) view.hidden=true; riEdit=null; riViewMode="main"; }catch(e){} }

function onBodyClick(e){ try{
  var t=e.target;
  var closest=function(sel){ return (t.closest)?t.closest(sel):null; };
  var bb=closest("[data-ri-banback]"); if(bb){ riViewMode="main"; renderPage(); return; }
  var ub=closest("[data-ri-unban]"); if(ub){ submitPatch(null,ub.getAttribute("data-ri-unban")); return; }
  var priv=closest("[data-ri-priv]"); if(priv){ submitPatch({ privateRoom:!ri().privateRoom }); return; }
  var cov=closest("[data-ri-cover]"); if(cov){ riEdit=null; submitPatch({ cover:cov.getAttribute("data-ri-cover")||"" }); return; }
  var dec=closest("[data-ri-decor]"); if(dec){ riEdit=null; submitPatch({ decor:dec.getAttribute("data-ri-decor")||"" }); return; }
  var sty=closest("[data-ri-style]"); if(sty){ riEdit=null; submitPatch({ style:sty.getAttribute("data-ri-style")||"chat" }); return; }
  var cty=closest("[data-ri-country]"); if(cty){ riEdit=null; submitPatch({ country:cty.getAttribute("data-ri-country")||"MA" }); return; }
  if(closest("[data-ri-copy]")){ copyCode(); return; }
  if(closest("[data-ri-share]")){ var sb=$("shareBtn"); if(sb) sb.click(); else copyCode(); return; }
  var clr=closest("[data-ri-clear]"); if(clr){ riEdit=null; submitPatch({ announce:"" }); return; }
  var sav=closest("[data-ri-save]");
  if(sav){ var k=sav.getAttribute("data-ri-save"),patch={};
    if(k==="name") patch.name=($("riNameIn")||{}).value||"";
    if(k==="topic") patch.topic=($("riTopicIn")||{}).value||"";
    if(k==="announce") patch.announce=($("riAnnIn")||{}).value||"";
    riEdit=null; submitPatch(patch); return; }
  var row=closest("[data-ri-row]");
  if(row){ var key=row.getAttribute("data-ri-row");
    if(key==="ban"){ riViewMode="ban"; renderPage(); return; }
    riEdit=(riEdit===key)?null:key; renderPage(); return; }
}catch(e){} }

function init(){ try{
  var h=$("rwHost");
  if(h&&!h._riBound){ h._riBound=true;
    h.addEventListener("click",function(e){ if(e.target.closest&&e.target.closest("#copyBtn")) return; openInfo(); });
    h.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); openInfo(); } }); }
  var back=$("riBack");
  if(back&&!back._riBound){ back._riBound=true; back.addEventListener("click",closeInfo); }
  var body=$("riBody");
  if(body&&!body._riBound){ body._riBound=true; body.addEventListener("click",onBodyClick); }
}catch(e){} }
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();

var _lastSig="";
setInterval(function(){ try{
  if(typeof app==="undefined"||!app.code) return;
  var sig=JSON.stringify([riObj(),banned(),isSupervisor(),bannedSelf()]);
  renderHeadBits();
  if(sig!==_lastSig){ _lastSig=sig; var v=$("roomInfoView"); if(v&&!v.hidden) renderPage(); }
}catch(e){} },900);

window.BHRoomInfo={ defaults:defaults, ri:ri, title:title, headTitle:headTitle, coverImg:coverImg,
  isSupervisor:isSupervisor, bannedSelf:bannedSelf, submitPatch:submitPatch, applyLocal:applyLocal,
  hostOnReq:hostOnReq, openInfo:openInfo, closeInfo:closeInfo, renderHeadBits:renderHeadBits,
  renderPage:renderPage, sanitize:sanitize, styleLabel:styleLabel, countries:COUNTRIES, countryOf:countryOf };
})();
