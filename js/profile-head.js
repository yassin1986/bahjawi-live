"use strict";
/* =========================================================
   profile-head.js · تعديل الاسم + رفع الصورة الشخصية فالراس (معاينة فقط)
   الاسم كيتحفظ بنفس مسار nickSave الحقيقي (bjmp.nick + paint).
   الصورة: مصغّرة ومحلية فهاد الجهاز فقط (bjmp.avatarLocal) حتى يفعّل
   ياسين رفع الخادم بموافقة منفصلة — بلا ادعاء حفظ فالخادم.
   صورة Google كتبقى البديل ملي ما كاينة حتى صورة محلية (cp.js).
   ========================================================= */
(function(){
  var LS_AV = "bjmp.avatarLocal";
  var started = false;
  function $(id){ return document.getElementById(id); }
  function toast(msg){ try{ if(typeof window.showToast === "function") window.showToast(msg); }catch(e){} }
  function localAv(){ try{ return localStorage.getItem(LS_AV) || ""; }catch(e){ return ""; } }
  function note(show, txt){
    var n = $("meAvatarNote"); if(!n) return;
    if(typeof txt === "string" && txt){ var t = $("meAvatarNoteTx"); if(t) t.textContent = txt; }
    n.hidden = !show;
  }
  function applyLocal(){
    var v = localAv();
    if(!v || !/^data:image\//i.test(v)){ if(!v) note(false); return false; }
    var img = $("meAvatarImg"), av = $("meAv");
    if(img){ if(img.getAttribute("src") !== v) img.src = v; img.hidden = false; }
    if(av) av.style.display = "none";
    note(true, "الصورة محلية فهاد الجهاز (معاينة) — رفع الخادم يحتاج تفعيل منفصل.");
    return true;
  }
  function currentNick(){
    var i2 = $("nickInput2");
    if(i2 && i2.value && i2.value.trim()) return i2.value.trim();
    try{ if(window.app && app.nick) return String(app.nick); }catch(e){}
    var n = $("meName"), t = n ? n.textContent.trim() : "";
    return (t && t !== "ضيف بهجاوي") ? t : "";
  }
  function openEdit(){
    var row = $("meHeadNickRow"), inp = $("meHeadNickInput");
    if(!row || !inp) return;
    inp.value = currentNick();
    row.hidden = false;
    setTimeout(function(){ try{ inp.focus(); inp.select(); }catch(e){} }, 60);
  }
  function closeEdit(){ var row = $("meHeadNickRow"); if(row) row.hidden = true; }
  function saveEdit(){
    var inp = $("meHeadNickInput"); if(!inp) return;
    var v = inp.value.trim().slice(0, 16);
    if(!v){ inp.placeholder = "اكتب الاسم أولاً"; try{ inp.focus(); }catch(e){} return; }
    var i2 = $("nickInput2");
    if(i2){ i2.value = v; try{ i2.dispatchEvent(new Event("input", { bubbles: true })); }catch(e){} }
    var sv = $("nickSave");
    if(sv){ sv.click(); }
    else { try{ localStorage.setItem("bjmp.nick", v); }catch(e){} toast("حُفظ الاسم"); }
    var nm = $("meName"); if(nm) nm.textContent = v;
    closeEdit();
  }
  function shrink(file, cb){
    var rd = new FileReader();
    rd.onload = function(){
      var raw = String(rd.result || "");
      var im = new Image();
      im.onload = function(){
        try{
          var s = Math.min(im.width, im.height), dim = Math.min(s, 256);
          if(!(dim > 0)) throw new Error("bad image");
          var c = document.createElement("canvas"); c.width = dim; c.height = dim;
          c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, dim, dim);
          cb(c.toDataURL("image/jpeg", 0.85));
        }catch(e){ cb(raw); }
      };
      im.onerror = function(){ cb(raw); };
      im.src = raw;
    };
    rd.onerror = function(){ note(true, "ما قدرناش نقراو هاد الصورة — جرب صورة أخرى."); };
    rd.readAsDataURL(file);
  }
  function init(){
    if(started) return; started = true;
    var btn = $("meNickEditBtn"), sv = $("meHeadNickSave"), cn = $("meHeadNickCancel"), inp = $("meHeadNickInput");
    var avb = $("meAvatarBtn"), file = $("meAvatarFile"), rm = $("meAvatarRemove");
    if(btn) btn.addEventListener("click", openEdit);
    if(sv) sv.addEventListener("click", saveEdit);
    if(cn) cn.addEventListener("click", closeEdit);
    if(inp) inp.addEventListener("keydown", function(ev){
      if(ev.key === "Enter"){ ev.preventDefault(); saveEdit(); }
      if(ev.key === "Escape") closeEdit();
    });
    if(avb && file) avb.addEventListener("click", function(){ file.click(); });
    if(file) file.addEventListener("change", function(){
      var f = file.files && file.files[0]; file.value = "";
      if(!f) return;
      if(String(f.type || "").indexOf("image/") !== 0){ note(true, "اختار صورة صحيحة (JPG أو PNG)."); return; }
      if(f.size > 8 * 1024 * 1024){ note(true, "الصورة كبيرة بزاف — اختار صورة أقل من 8MB."); return; }
      shrink(f, function(url){
        if(!url) return;
        var saved = true;
        try{ localStorage.setItem(LS_AV, url); }catch(e){ saved = false; }
        if(saved){ applyLocal(); }
        else{
          var img = $("meAvatarImg"), av = $("meAv");
          if(img){ img.src = url; img.hidden = false; }
          if(av) av.style.display = "none";
          note(true, "الصورة بانت دابا فهاد الجلسة، وما قدرناش نحفظوها فالمعاينة.");
        }
        toast("تحدّثت الصورة فهاد الجهاز");
      });
    });
    if(rm) rm.addEventListener("click", function(){
      try{ localStorage.removeItem(LS_AV); }catch(e){}
      var img = $("meAvatarImg");
      if(img){ img.hidden = true; img.removeAttribute("src"); }
      note(false);
      toast("تحيّدت الصورة المحلية");
    });
    applyLocal();
    setInterval(applyLocal, 1600);
  }
  window.BahjawiProfileHead = { status: function(){ return localAv() ? "local-preview" : "google-or-initial"; }, applyLocal: applyLocal };
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  setTimeout(init, 1200);
})();
