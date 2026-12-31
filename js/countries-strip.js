/* countries1231: شريط الدول العربية فوق لائحة الغرف (معاينة فقط).
   الضغط على علم كيوري غير غرف ديال ديك الدولة؛ «الكل» كيرجع اللائحة كيفما كانت.
   الغرفة بلا دولة معروفة كتحسب مغربية (أصل بهجاوي). دولة كل غرفة كتجي من
   إعدادات الغرفة (BHRoomInfo) وكتوصل فإعلان اللوبي، بلا SQL وبلا مساس بالصوت ولا المحفظة. */
(function(){
"use strict";
if(window.BHCountries) return;

var FALLBACK = [["MA","المغرب","🇲🇦"],["DZ","الجزائر","🇩🇿"],["TN","تونس","🇹🇳"],["LY","ليبيا","🇱🇾"],["EG","مصر","🇪🇬"],["SD","السودان","🇸🇩"],["SA","السعودية","🇸🇦"],["AE","الإمارات","🇦🇪"],["QA","قطر","🇶🇦"],["KW","الكويت","🇰🇼"],["BH","البحرين","🇧🇭"],["OM","عُمان","🇴🇲"],["IQ","العراق","🇮🇶"],["JO","الأردن","🇯🇴"],["LB","لبنان","🇱🇧"],["SY","سوريا","🇸🇾"],["PS","فلسطين","🇵🇸"],["YE","اليمن","🇾🇪"],["MR","موريتانيا","🇲🇷"],["SO","الصومال","🇸🇴"],["DJ","جيبوتي","🇩🇯"],["KM","جزر القمر","🇰🇲"]];
var COUNTRIES = (window.BHRoomInfo && window.BHRoomInfo.countries && window.BHRoomInfo.countries.length >= 8)
  ? window.BHRoomInfo.countries : FALLBACK;

function find(code){ for(var i=0;i<COUNTRIES.length;i++){ if(COUNTRIES[i][0]===code) return COUNTRIES[i]; } return null; }
function isArab(code){ return !!find(String(code||"").toUpperCase()); }
function normalize(code){ var c = String(code||"").toUpperCase(); return find(c) ? c : "MA"; }
function nameOf(code){ var x = find(normalize(code)); return x ? x[1] : "المغرب"; }
function flagOf(code){ var x = find(normalize(code)); return x ? x[2] : "🇲🇦"; }
function validFilter(code){
  var c = String(code||"").trim().toUpperCase();
  if(c==="ALL" || c==="") return "all";
  return find(c) ? c : null;
}
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

var sel = "all";
try{
  var q = new URLSearchParams(location.search).get("country");
  var fromQ = q ? validFilter(q) : null;
  var stored = null;
  try{ stored = validFilter(localStorage.getItem("bjmp.countryFilter") || ""); }catch(e){}
  sel = fromQ || stored || "all";
}catch(e){ sel = "all"; }

function counts(){
  var out = { all:0 };
  COUNTRIES.forEach(function(x){ out[x[0]] = 0; });
  try{
    if(typeof lobbyAlive === "function"){
      lobbyAlive().forEach(function(r){ var c = normalize(r && r.country); out[c]++; out.all++; });
    }
  }catch(e){}
  try{
    if(typeof app !== "undefined" && app && app.code){
      var mine = normalize(app.st && app.st.roomInfo && app.st.roomInfo.country);
      out[mine]++; out.all++;
    }
  }catch(e){}
  return out;
}

var lastSig = "";
function stripHtml(ct){
  var h = '<button type="button" class="bhCtryChip' + (sel==="all" ? " on" : "") + '" data-cc="all" aria-pressed="' + (sel==="all" ? "true" : "false") + '">' +
    '<span class="bhFlag" aria-hidden="true">🌍</span>' +
    '<span class="bhNm">الكل</span>' +
    '<span class="bhCt">' + ct.all + '</span></button>';
  COUNTRIES.forEach(function(x){
    var on = (sel === x[0]);
    h += '<button type="button" class="bhCtryChip' + (on ? " on" : "") + '" data-cc="' + esc(x[0]) + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="غرف ' + esc(x[1]) + '">' +
      '<span class="bhFlag" aria-hidden="true">' + esc(x[2]) + '</span>' +
      '<span class="bhNm">' + esc(x[1]) + '</span>' +
      '<span class="bhCt">' + (ct[x[0]] || 0) + '</span></button>';
  });
  return h;
}

function renderStrips(force){
  try{
    var ct = counts();
    var sig = sel + "|" + JSON.stringify(ct);
    if(!force && sig === lastSig) return;
    lastSig = sig;
    var h = null;
    ["countriesStripHome","countriesStripRooms"].forEach(function(id){
      var box = document.getElementById(id);
      if(!box) return;
      if(h === null) h = stripHtml(ct);
      if(force || box._bhSig !== sig){ box.innerHTML = h; box._bhSig = sig; }
    });
  }catch(e){}
}

function setFilter(code){
  var v = validFilter(code);
  if(!v) return false;
  sel = v;
  try{ localStorage.setItem("bjmp.countryFilter", v); }catch(e){}
  renderStrips(true);
  try{ if(typeof renderHomeRooms === "function") renderHomeRooms(); }catch(e){}
  try{ if(typeof renderRoomsTab === "function") renderRoomsTab(); }catch(e){}
  return true;
}

function init(){
  try{ /* uxSimpleInit كيعاود يرتب أقسام الرئيسية: نرجعو الشريط فوق بطاقات الغرف */
    var sh = document.getElementById("countriesStripHome"), hr = document.getElementById("homeRooms");
    if(sh && hr && hr.parentNode) hr.parentNode.insertBefore(sh, hr);
    var sr = document.getElementById("countriesStripRooms"), rl = document.getElementById("roomsList");
    if(sr && rl && rl.parentNode) rl.parentNode.insertBefore(sr, rl);
  }catch(e){}
  document.addEventListener("click", function(ev){
    var t = (ev.target && ev.target.closest) ? ev.target.closest("[data-cc]") : null;
    if(!t) return;
    setFilter(t.getAttribute("data-cc"));
  });
  renderStrips(true);
  try{ if(typeof renderHomeRooms === "function") renderHomeRooms(); }catch(e){}
  try{ if(typeof renderRoomsTab === "function") renderRoomsTab(); }catch(e){}
  setInterval(function(){ renderStrips(false); }, 3000);
}

window.BHCountries = {
  countries: COUNTRIES,
  filter: function(){ return sel; },
  setFilter: setFilter,
  normalize: normalize,
  isArab: isArab,
  nameOf: nameOf,
  flagOf: flagOf,
  counts: counts,
  refresh: function(){ renderStrips(true); }
};

if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
