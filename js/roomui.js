/* roomui.js — صور شخصية + خلفيات غرف (معاينة مستقلة T887)
   الحفظ فالمعاينة: صورة المستخدم فlocalStorage ديال هاد الجهاز،
   وكتتبدل فالغرفة الحية عبر hello/seatReq/chat. الحفظ الدائم عند
   كلشي كيحتاج Migration منفصل (database/room-ui-avatar-background-v1.sql
   — ملف فالمشروع فقط، ما تطبقش على الإنتاج). */
(function(){
  "use strict";
  function $(id){ return document.getElementById(id); }
  function toast(m){ if(typeof showToast === "function") showToast(m); }
  function esc2(s){ return typeof esc === "function" ? esc(s) : String(s == null ? "" : s); }

  /* ========= الصورة الشخصية ========= */
  function refreshAvatarUI(){
    if(typeof app === "undefined") return;
    var prev = $("myAvatarPrev");
    if(prev && typeof bhAvatarHTML === "function") prev.innerHTML = bhAvatarHTML(app.nick || "ب", app.avatar, "myAvIn");
    var ma = $("meAv");
    if(ma && ma.innerHTML && ma.textContent === (app.nick || "ب").trim().charAt(0)) { /* social.js كيحدّثو فpaint */ }
    Array.prototype.forEach.call(document.querySelectorAll("#avaPresets .avaPreset"), function(b){
      b.classList.toggle("on", app.avatar === "preset:" + b.getAttribute("data-av"));
    });
    Array.prototype.forEach.call(document.querySelectorAll("#avaPresetsRoom .avaPresetRoom"), function(b){
      b.classList.toggle("on", app.avatar === "preset:" + b.getAttribute("data-av"));
    });
  }
  function saveAvatar(v){
    if(typeof app === "undefined") return;
    app.avatar = (typeof bhAvatarOk === "function") ? bhAvatarOk(v) : "";
    try{
      if(app.avatar) store(LS_AVATAR, app.avatar);
      else localStorage.removeItem(LS_AVATAR);
    }catch(e){}
    refreshAvatarUI();
    /* حدّث سجلات اللاعب والمقعد ديالي فالحالة المحلية، وإلا المضيف كيبث الأفاتار القديم
       وrenderVoice كيرسم من السجل القديم (الصورة الجديدة كانت كتبان فالهيدر بوحدو) */
    try{
      if(app.st){
        (app.st.players || []).forEach(function(pp){ if(pp.id === app.peerId) pp.avatar = app.avatar || null; });
        (app.st.seats || []).forEach(function(rr){ if(rr && rr.id === app.peerId) rr.avatar = app.avatar || null; });
        if(app.isHost && typeof broadcastState === "function") broadcastState();
      }
    }catch(e){}
    try{ if(app.code && typeof hello === "function") hello(); }catch(e){}
    try{ renderChat._sig = null; renderChat(); }catch(e){}
    try{ renderVoice._g = null; renderVoice(); }catch(e){}
    try{ if(typeof paint === "function") paint(); }catch(e){}
  }
  function imageToDataURL(file, opt){
    return new Promise(function(res, rej){
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function(){
        try{
          var maxW = opt.maxW || 900, q = opt.q || 0.72;
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var cw = w, ch = h, sx = 0, sy = 0;
          if(opt.square){ var m = Math.min(w, h); cw = ch = m; sx = (w - m) / 2; sy = (h - m) / 2; }
          var scale = Math.min(1, maxW / cw);
          var tw = Math.max(8, Math.round(cw * scale)), th = Math.max(8, Math.round(ch * scale));
          var c = document.createElement("canvas"); c.width = tw; c.height = th;
          var ctx = c.getContext("2d");
          ctx.fillStyle = "#191008"; ctx.fillRect(0, 0, tw, th);
          ctx.drawImage(img, sx, sy, cw, ch, 0, 0, tw, th);
          URL.revokeObjectURL(url);
          res(c.toDataURL("image/jpeg", q));
        }catch(e){ URL.revokeObjectURL(url); rej(e); }
      };
      img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error("img")); };
      img.src = url;
    });
  }
  function initAvatar(){
    var box = $("avaPresets");
    if(box && typeof BH_AVATAR_PRESETS !== "undefined"){
      box.innerHTML = BH_AVATAR_PRESETS.map(function(id){
        return '<button type="button" class="avaPreset bhAvPreset bhAv-' + id + '" data-av="' + id + '" aria-label="' + id + '"><span aria-hidden="true">' + esc2((typeof app !== "undefined" && app.nick || "ب").trim().charAt(0).toUpperCase() || "ب") + '</span></button>';
      }).join("");
      box.addEventListener("click", function(ev){
        var b = ev.target.closest ? ev.target.closest("[data-av]") : null;
        if(!b) return;
        saveAvatar("preset:" + b.getAttribute("data-av"));
        toast("تسجلت صورتك");
      });
    }
    var file = $("avaFile");
    if(file) file.addEventListener("change", function(){
      var f = file.files && file.files[0]; file.value = "";
      if(!f) return;
      imageToDataURL(f, { square:true, maxW:192, q:0.78 }).then(function(d){
        if(d.length >= 90000) return imageToDataURL(f, { square:true, maxW:144, q:0.62 });
        return d;
      }).then(function(d){
        if(typeof bhAvatarOk === "function" && bhAvatarOk(d)){ saveAvatar(d); toast("تسجلت صورتك"); }
        else toast("الصورة كبيرة بزاف، جرّب وحدة أخرى");
      }).catch(function(){ toast("ما قدرناش نقراو الصورة"); });
    });
    var rm = $("avaRemove");
    if(rm) rm.addEventListener("click", function(){ saveAvatar(""); toast("تحيّدت صورتك"); });
    ["nickInput","nickInput2","renInput"].forEach(function(id){
      var el = $(id);
      if(el) el.addEventListener("input", function(){ refreshAvatarUI(); });
    });
    refreshAvatarUI();
  }

  /* ========= خلفيات الغرفة ========= */
  var BG_PRESETS = [
    { k:"default", label:"بهجاوي الأصلية", img:null },
    { k:"terrace", label:"تراس مراكش عند الغروب", img:"assets/rooms/terrace-sunset.jpg" },
    { k:"jemaa", label:"جامع الفنا", img:"assets/rooms/jemaa-night.jpg" },
    { k:"riad", label:"رياض مغربي تقليدي", img:"assets/rooms/riad.jpg" },
    { k:"lounge", label:"جلسة مغربية فاخرة", img:"assets/rooms/lounge-night.jpg" },
    { k:"night", label:"ليلة بنفسجية ذهبية", img:"assets/rooms/night-gold.jpg" },
    { k:"sahra", label:"صحراء مراكش", img:"assets/rooms/sahra.jpg" },
    { k:"atay", label:"أتاي مغربي", img:"assets/rooms/atay.jpg" },
    { k:"gnawa", label:"كناوة", img:"assets/rooms/gnawa.jpg" },
    { k:"saha", label:"سهرة وساحة", img:"assets/rooms/saha.jpg" },
    { k:"dahk", label:"ضحك", img:"assets/rooms/dahk.jpg" },
    { k:"quiz", label:"مسابقات", img:"assets/rooms/quiz.jpg" }
  ];
  var pendingBg = null;
  function bgImgOk(d){ return typeof d === "string" && d.indexOf("data:image/jpeg;base64,") === 0 && d.length < 600000; }
  function applyBg(bg){
    var room = $("vRoom"); if(!room) return;
    var panel = $("bgPanel");
    if(pendingBg && panel && !panel.hidden && bg !== pendingBg) bg = pendingBg;
    room.style.removeProperty("--room-bg-img");
    room.setAttribute("data-bg", "");
    if(!bg){
      /* خلفية جاهزة مخزنة على هاد الجهاز من اختيار سابق فهاد الغرفة */
      try{ var sp = localStorage.getItem("bjmp.roombg." + ((typeof app !== "undefined" && app.code) || "")); if(sp && sp.indexOf("preset:") === 0) bg = { k:sp.slice(7) }; else if(bgImgOk(sp)) bg = { k:"custom" }; }catch(e){}
    }
    if(!bg) return;
    var url = "";
    if(bg.custom && bgImgOk(bg.custom)) url = bg.custom;
    else if(bg.k === "custom"){
      try{ var s = localStorage.getItem("bjmp.roombg." + (app.code || "")); if(bgImgOk(s)) url = s; else if(s && s.indexOf("preset:") === 0){ var _pk = s.slice(7); for(var pi=0;pi<BG_PRESETS.length;pi++){ if(BG_PRESETS[pi].k === _pk && BG_PRESETS[pi].img){ url = BG_PRESETS[pi].img; break; } } } }catch(e){}
    }else{
      for(var i=0;i<BG_PRESETS.length;i++){ if(BG_PRESETS[i].k === bg.k && BG_PRESETS[i].img){ url = BG_PRESETS[i].img; break; } }
    }
    if(url){
      room.style.setProperty("--room-bg-img", 'url("' + url + '")');
      room.setAttribute("data-bg", bg.k || "custom");
    }
  }
  function onBgMsg(m){
    if(!m) return;
    if(m.k === "custom"){
      if(bgImgOk(m.img)){
        try{ localStorage.setItem("bjmp.roombg." + (app.code || ""), m.img); }catch(e){}
        applyBg({ k:"custom" });
      }
      return;
    }
    if(m.k){ try{ localStorage.setItem("bjmp.roombg." + (app.code || ""), "preset:" + m.k); }catch(e){} applyBg({ k:m.k }); }
  }
  function markBgPanel(){
    var cur = pendingBg && pendingBg.k ? pendingBg.k : "";
    Array.prototype.forEach.call(document.querySelectorAll("#bgPanel [data-bgk]"), function(b){
      b.classList.toggle("on", b.getAttribute("data-bgk") === cur);
    });
    var note = $("bgNote");
    if(note) note.textContent = (typeof app !== "undefined" && app.isHost)
      ? "اختار خلفية وشوف المعاينة، عاد اضغط «اعتماد الخلفية» باش تطبق على كلشي فالغرفة."
      : "غير صاحب الغرفة يقدر يبدّل الخلفية. تقدر غير تعاين هنا قبل ما يعتمدها هو.";
  }
  function buildBgPanel(){
    var box = $("bgPanel"); if(!box) return;
    var thumbs = BG_PRESETS.map(function(p){
      var bg = p.img ? "background-image:url('" + p.img + "')" : "";
      return '<button type="button" class="bgThumb" data-bgk="' + p.k + '" style="' + bg + '"><span>' + esc2(p.label) + '</span></button>';
    }).join("");
    box.innerHTML =
      '<div class="bgPanelCard card">' +
        '<div class="rowBetween"><span class="label">خلفية الغرفة</span><span class="bgTag">معاينة قبل الاعتماد</span><button class="btn sm ghost" type="button" id="bgClose" aria-label="سد">✕</button></div>' +
        '<p class="hint" id="bgNote" style="margin:6px 0 8px"></p>' +
        '<div class="bgGrid">' + thumbs + '</div>' +
        '<div class="row avaActions">' +
          '<label class="btn sm primary avaUpload" for="bgFile">📷 رفع صورة من الهاتف</label>' +
          '<button class="btn sm ghost" type="button" id="bgApply">اعتماد الخلفية</button>' +
          '<button class="btn sm ghost" type="button" id="bgCancel">إلغاء</button>' +
        '</div>' +
        '<input type="file" id="bgFile" accept="image/*" hidden>' +
        '<p class="hint" id="bgStatus">للدابا الخلفية الأصلية ديال بهجاوي.</p>' +
      '</div>';
    box.addEventListener("click", function(ev){
      var t = ev.target.closest ? ev.target.closest("[data-bgk]") : null;
      if(t){
        pendingBg = { k:t.getAttribute("data-bgk") };
        applyBg(pendingBg); markBgPanel();
        var st = $("bgStatus"); if(st) st.textContent = "معاينة: " + t.textContent.trim() + " — اضغط اعتماد باش تطبق.";
        return;
      }
      if(ev.target.closest && (ev.target.closest("#bgCancel") || ev.target.closest("#bgClose"))){
        pendingBg = null;
        applyBg((typeof app !== "undefined" && app.st && app.st.bg) || null);
        box.hidden = true; return;
      }
      if(ev.target.closest && ev.target.closest("#bgApply")){
        if(typeof app === "undefined" || !app.isHost){ toast("غير صاحب الغرفة يقدر يبدّل الخلفية"); return; }
        if(!pendingBg){ toast("اختار خلفية بعدا"); return; }
        if(!app.st){ toast("انتظر حتى توصل حالة الغرفة"); return; }
        if(pendingBg.custom){
          try{ localStorage.setItem("bjmp.roombg." + (app.code || ""), pendingBg.custom); }catch(e){}
          app.st.bg = { k:"custom" };
          if(typeof send === "function") send({ t:"roombg", from:app.peerId, k:"custom", img:pendingBg.custom });
        }else{
          try{ localStorage.setItem("bjmp.roombg." + (app.code || ""), "preset:" + pendingBg.k); }catch(e){}
          app.st.bg = { k:pendingBg.k };
          if(typeof send === "function") send({ t:"roombg", from:app.peerId, k:pendingBg.k });
        }
        if(typeof broadcastState === "function") broadcastState();
        applyBg(app.st.bg); pendingBg = null; box.hidden = true;
        toast("تطبقات الخلفية فالغرفة");
      }
    });
    var bf = $("bgFile");
    if(bf) bf.addEventListener("change", function(){
      var f = bf.files && bf.files[0]; bf.value = "";
      if(!f) return;
      imageToDataURL(f, { maxW:900, q:0.62 }).then(function(d){
        if(!bgImgOk(d)){ toast("الصورة كبيرة بزاف"); return; }
        pendingBg = { k:"custom", custom:d };
        applyBg(pendingBg); markBgPanel();
        var st = $("bgStatus"); if(st) st.textContent = "معاينة: صورتك — اضغط اعتماد باش تطبق على الغرفة.";
      }).catch(function(){ toast("ما قدرناش نقراو الصورة"); });
    });
    markBgPanel();
  }
  /* ========= الصورة الشخصية داخل الغرفة + أزرار سريعة ========= */
  /* معاينة الصورة قبل الحفظ داخل الغرفة (T895) */
  var pendingAvatar = null;
  function clearPendingMarks(){
    Array.prototype.forEach.call(document.querySelectorAll("#avaPresetsRoom .avaPresetRoom"), function(b){ b.classList.remove("pending"); });
  }
  function showAvatarPreview(v){
    var box = $("avaPreviewRoom"); if(!box) return;
    if(typeof bhAvatarHTML === "function") box.innerHTML = bhAvatarHTML((typeof app !== "undefined" && app.nick) || "ب", v, "avaPreviewIn");
    else box.textContent = "ب";
    var nt = $("avaPreviewNote");
    if(nt) nt.textContent = v ? "هادي المعاينة قبل الحفظ — اضغط «اعتماد الصورة» باش تسجلها" : "ما عندك حتى صورة دابا، اختار وحدة ولا رفع صورة";
  }
  function setPendingAvatar(v, btn){
    pendingAvatar = v; clearPendingMarks();
    if(btn) btn.classList.add("pending");
    showAvatarPreview(v);
  }
  function initAvatarRoom(){
    var box = $("avaPresetsRoom");
    if(box && typeof BH_AVATAR_PRESETS !== "undefined"){
      box.innerHTML = BH_AVATAR_PRESETS.map(function(id){
        return '<button type="button" class="avaPreset avaPresetRoom bhAvPreset bhAv-' + id + '" data-av="' + id + '" aria-label="' + id + '"><span aria-hidden="true">' + esc2((typeof app !== "undefined" && app.nick || "ب").trim().charAt(0).toUpperCase() || "ب") + '</span></button>';
      }).join("");
      box.addEventListener("click", function(ev){
        var b = ev.target.closest ? ev.target.closest("[data-av]") : null;
        if(!b) return;
        setPendingAvatar("preset:" + b.getAttribute("data-av"), b);
      });
    }
    var file = $("avaFileRoom");
    if(file) file.addEventListener("change", function(){
      var f = file.files && file.files[0]; file.value = "";
      if(!f) return;
      imageToDataURL(f, { square:true, maxW:192, q:0.78 }).then(function(d){
        if(d.length >= 90000) return imageToDataURL(f, { square:true, maxW:144, q:0.62 });
        return d;
      }).then(function(d){
        if(typeof bhAvatarOk === "function" && bhAvatarOk(d)){ setPendingAvatar(d, null); }
        else toast("الصورة كبيرة بزاف، جرّب وحدة أخرى");
      }).catch(function(){ toast("ما قدرناش نقراو الصورة"); });
    });
    var rm = $("avaRemoveRoom");
    if(rm) rm.addEventListener("click", function(){ saveAvatar(""); pendingAvatar = null; clearPendingMarks(); showAvatarPreview(""); toast("تحيّدت صورتك"); });
    var picBtn = $("myPicBtn"), picPanel = $("avaPanelRoom");
    if(picBtn && picPanel) picBtn.addEventListener("click", function(){
      picPanel.hidden = !picPanel.hidden;
      if(!picPanel.hidden){
        var bp = $("bgPanel"); if(bp) bp.hidden = true;
        pendingAvatar = null; clearPendingMarks();
        showAvatarPreview((typeof app !== "undefined" && app.avatar) || "");
      }
    });
    var avApply = $("avaApplyRoom");
    if(avApply) avApply.addEventListener("click", function(){
      if(!pendingAvatar){ toast("اختار صورة بعدا"); return; }
      saveAvatar(pendingAvatar); pendingAvatar = null; clearPendingMarks();
      var pp = $("avaPanelRoom"); if(pp) pp.hidden = true;
      toast("تسجلت صورتك");
    });
    var avCancel = $("avaCancelRoom");
    if(avCancel) avCancel.addEventListener("click", function(){
      pendingAvatar = null; clearPendingMarks();
      showAvatarPreview((typeof app !== "undefined" && app.avatar) || "");
      var pp3 = $("avaPanelRoom"); if(pp3) pp3.hidden = true;
    });
    var avClose = $("avaCloseRoom");
    if(avClose) avClose.addEventListener("click", function(){ var pp2 = $("avaPanelRoom"); if(pp2) pp2.hidden = true; });
    var bg2 = $("bgBtn2");
    if(bg2) bg2.addEventListener("click", function(){ var b1 = $("bgBtn"); if(b1) b1.click(); });
  }
  /* ========= تحكم المضيف فعدد المقاعد ========= */
  function initSeatCtl(){
    var minus = $("seatMinus"), plus = $("seatPlus"), range = $("seatRange"), nowEl = $("seatNow");
    function cur(){ return (window.BHSeatCount && BHSeatCount.get) ? BHSeatCount.get() : 20; }
    if(minus) minus.addEventListener("click", function(){ if(window.BHSeatCount) BHSeatCount.set(cur() - 1); });
    if(plus) plus.addEventListener("click", function(){ if(window.BHSeatCount) BHSeatCount.set(cur() + 1); });
    if(range){
      range.addEventListener("input", function(){ if(nowEl) nowEl.textContent = range.value; });
      range.addEventListener("change", function(){ if(window.BHSeatCount) BHSeatCount.set(Number(range.value)); });
    }
  }
  /* ========= شريط الهدايا المختصر (نفس الكتالوغ الحقيقي) ========= */
  var REF_GIFT_IDS = ["rose","tea","drum","star","crown","car"];
  function refreshGiftStrip(){
    var box = $("refGiftList"); if(!box) return;
    var cat = (typeof GIFT_CATALOG !== "undefined" && GIFT_CATALOG) ? GIFT_CATALOG : [];
    var picks = [];
    REF_GIFT_IDS.forEach(function(id){
      for(var i=0;i<cat.length;i++){ if(cat[i].id === id){ picks.push(cat[i]); break; } }
    });
    if(picks.length < 3) picks = cat.slice(0, 6);
    var h = picks.map(function(g){
      return '<button type="button" class="refGiftItem" data-refgift="' + esc2(g.id) + '" aria-label="' + esc2((typeof giftLabel === "function") ? giftLabel(g) : g.id) + '"><span aria-hidden="true">' + ((typeof bhGiftVisual === "function") ? bhGiftVisual(g) : g.ico) + '</span><b>' + g.cost + '</b></button>';
    }).join("");
    if(box.innerHTML !== h) box.innerHTML = h;
  }
  function initGiftStrip(){
    var box = $("refGiftList");
    if(box) box.addEventListener("click", function(ev){
      var b = ev.target.closest ? ev.target.closest("[data-refgift]") : null;
      if(!b) return;
      var id = b.getAttribute("data-refgift");
      if(typeof openGiftsWith === "function") openGiftsWith(id, null);
      else { var gb = $("giftOpen"); if(gb) gb.click(); }
    });
    var sp = $("refGiftOpen");
    if(sp) sp.addEventListener("click", function(){ var gb = $("giftOpen"); if(gb) gb.click(); });
  }
  function initBg(){
    var btn = $("bgBtn"), box = $("bgPanel");
    if(btn && box) btn.addEventListener("click", function(){
      if(!box.innerHTML) buildBgPanel(); else markBgPanel();
      box.hidden = !box.hidden;
      if(!box.hidden){ var ap = $("avaPanelRoom"); if(ap) ap.hidden = true; }
    });
  }
  function initSheets(){
    function closeBtn(box){
      if(!box || box.querySelector(".sheetCloseBtn")) return;
      var b = document.createElement("button");
      b.type = "button"; b.className = "sheetCloseBtn"; b.textContent = "✕";
      b.setAttribute("aria-label", "سد");
      b.addEventListener("click", function(){ box.classList.remove("sheetOpen"); });
      box.appendChild(b);
    }
    ["hostBox","tabBox","roomInfoCard","roundBox"].forEach(function(id){ closeBtn($(id)); });
    var rb = $("roundBox");
    if(rb && window.MutationObserver){
      var mo = new MutationObserver(function(){ closeBtn(rb); });
      mo.observe(rb, { childList:true });
    }
    var tray = $("rwPillRow");
    if(tray && !$("roomToolsBtn")){
      var tb = document.createElement("button");
      tb.type = "button"; tb.className = "chipBtn"; tb.id = "roomToolsBtn";
      tb.textContent = "🛠️ أدوات الغرفة";
      tb.addEventListener("click", function(){
        var target = (typeof app !== "undefined" && app.isHost) ? $("hostBox") : $("roundBox");
        if(target) target.classList.add("sheetOpen");
      });
      tray.appendChild(tb);
      var ib = document.createElement("button");
      ib.type = "button"; ib.className = "chipBtn"; ib.id = "roomInfoBtn";
      ib.textContent = "🏠 معلومات الغرفة";
      ib.addEventListener("click", function(){ var rc = $("roomInfoCard"); if(rc) rc.classList.toggle("sheetOpen"); });
      tray.appendChild(ib);
    }
  }
  function initResize(){
    var t = null;
    window.addEventListener("resize", function(){
      if(t) clearTimeout(t);
      t = setTimeout(function(){
        try{
          var vr = $("vRoom");
          if(vr && !vr.hidden && typeof renderVoice === "function"){ renderVoice._g = null; renderVoice(); }
        }catch(e){}
      }, 120);
    });
  }
  window.BHRoomUI = { applyBg:applyBg, onBgMsg:onBgMsg, saveAvatar:saveAvatar, refreshAvatarUI:refreshAvatarUI, refreshGiftStrip:refreshGiftStrip };
  initAvatar();
  initAvatarRoom();
  initSeatCtl();
  initGiftStrip();
  refreshGiftStrip();
  initBg();
  initSheets();
  initResize();
})();
